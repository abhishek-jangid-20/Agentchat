import { useEffect, useRef, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import MessageBubble from './MessageBubble'
import ChatInput from './ChatInput'
import TypingIndicator from './TypingIndicator'
import CreateAgentModal from './CreateAgentModal'
import { useAuth } from '../context/AuthContext'
import { useSocket } from '../context/SocketContext'
import useChatStore from '../store/useChatStore'
import { messageAPI, chatAPI } from '../api/api'

const ChatWindow = () => {
    const { chatId } = useParams()
    const navigate = useNavigate()
    const { user } = useAuth()
    const socket = useSocket()
    const bottomRef = useRef(null)
    const [chatMeta, setChatMeta] = useState(null)
    const [loading, setLoading] = useState(true)
    const [sending, setSending] = useState(false)
    const [replyTo, setReplyTo] = useState(null)
    const [showAgentModal, setShowAgentModal] = useState(false)
    const [showAgentsPanel, setShowAgentsPanel] = useState(false)
    const [page, setPage] = useState(1)
    const [hasMore, setHasMore] = useState(false)
    const [loadingMore, setLoadingMore] = useState(false)

    const { messages, setMessages, appendMessage, typingUsers, clearUnread } = useChatStore()
    const chatMessages = messages[chatId] || []
    const typers = typingUsers[chatId] || {}

    useEffect(() => {
        if (!chatId) return
        setLoading(true)
        setPage(1)
        Promise.all([
            chatAPI.getChatById(chatId),
            messageAPI.getMessages(chatId, { page: 1, limit: 50 }),
        ])
            .then(([chatRes, msgRes]) => {
                setChatMeta(chatRes.data.data.chat)
                setMessages(chatId, msgRes.data.data.messages)
                setHasMore(msgRes.data.data.page < msgRes.data.data.pages)
                clearUnread(chatId)
            })
            .catch(() => navigate('/dashboard'))
            .finally(() => setLoading(false))
    }, [chatId])

    useEffect(() => {
        if (!socket || !chatId) return
        socket.emit('joinChat', chatId)
        return () => socket.emit('leaveChat', chatId)
    }, [socket, chatId])

    useEffect(() => {
        if (!loadingMore) bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [chatMessages.length])

    const loadMore = async () => {
        if (loadingMore || !hasMore) return
        setLoadingMore(true)
        try {
            const nextPage = page + 1
            const { data } = await messageAPI.getMessages(chatId, { page: nextPage, limit: 50 })
            setMessages(chatId, [...data.data.messages, ...chatMessages])
            setPage(nextPage)
            setHasMore(nextPage < data.data.pages)
        } finally {
            setLoadingMore(false)
        }
    }

    const handleSend = useCallback(async ({ content, files, replyTo: rt }) => {
        if (sending) return
        setSending(true)
        try {
            let attachments = []
            if (files && files.length > 0) {
                const { data: upRes } = await messageAPI.uploadFiles(files)
                attachments = upRes.data.attachments || []
            }
            const optimistic = {
                _id: `opt_${Date.now()}`,
                chatId,
                senderId: user,
                senderType: 'User',
                content,
                role: 'user',
                readBy: [],
                createdAt: new Date().toISOString(),
                replyTo: rt || null,
                attachments,
                _optimistic: true,
            }
            appendMessage(chatId, optimistic)
            await messageAPI.sendMessage(chatId, { content, replyTo: rt?._id, attachments })
            setReplyTo(null)
        } catch (err) {
            console.error('Send failed', err)
        } finally {
            setSending(false)
        }
    }, [chatId, user, sending, appendMessage])

    const handleReply = (msg) => setReplyTo({
        _id: msg._id,
        content: msg.content,
        senderName: msg.senderId?.name || 'User',
    })

    const isGrouped = (msg, prev) => {
        if (!prev) return false
        const sameSender =
            (msg.senderId?._id || msg.senderId) === (prev.senderId?._id || prev.senderId) &&
            msg.senderType === prev.senderType
        return sameSender && (new Date(msg.createdAt) - new Date(prev.createdAt) < 120_000)
    }

    const agentParticipants = chatMeta?.participants?.filter((p) => p.type === 'Agent') || []
    const agentsForMention = agentParticipants.map((p) => p.id || p)
    const isDirectChat = agentParticipants.length === 1
    const isGroupChat = chatMeta?.isGroup === true

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--bg-deep)', position: 'relative' }}>
            <header
                className="surface-glass"
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 18px',
                    flexShrink: 0,
                    borderRadius: 0,
                    borderBottom: '1px solid var(--border-hi)',
                }}
            >
                <button
                    onClick={() => setShowAgentsPanel((v) => !v)}
                    style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                >
                    <div
                        style={{
                            width: 38,
                            height: 38,
                            borderRadius: '50%',
                            flexShrink: 0,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 14,
                            fontWeight: 700,
                            color: agentParticipants.length > 0 ? '#080808' : '#f2f2f2',
                            background: agentParticipants.length > 0
                                ? 'linear-gradient(135deg, #f0f0f0, #b9b9b9)'
                                : 'linear-gradient(135deg, #333333, #191919)',
                            boxShadow: agentParticipants.length > 0 ? '0 0 16px rgba(255,255,255,0.2)' : 'none',
                            border: '1px solid rgba(255,255,255,0.2)',
                        }}
                    >
                        {(chatMeta?.name?.[0] || 'C').toUpperCase()}
                    </div>
                    <div style={{ textAlign: 'left' }}>
                        <p style={{ fontWeight: 700, fontSize: 14.5, color: 'var(--text-1)', letterSpacing: '-0.01em' }}>
                            {chatMeta?.name || 'Chat'}
                        </p>
                        <p style={{ fontSize: 11.5, color: 'var(--text-3)', marginTop: 1 }}>
                            {agentParticipants.length > 0
                                ? `${agentParticipants.length} agent${agentParticipants.length > 1 ? 's' : ''} · click to view`
                                : `${chatMeta?.participants?.length || 0} participants`}
                        </p>
                    </div>
                </button>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {isGroupChat && (
                        <button
                            onClick={() => setShowAgentModal(true)}
                            style={{
                                padding: '6px 12px',
                                borderRadius: 10,
                                border: '1px solid var(--border-hi)',
                                background: 'rgba(255,255,255,0.06)',
                                color: 'var(--text-1)',
                                fontSize: 12,
                                fontWeight: 600,
                                cursor: 'pointer',
                            }}
                        >
                            + Agent
                        </button>
                    )}
                    <button
                        onClick={() => setShowAgentsPanel((v) => !v)}
                        style={{
                            width: 32,
                            height: 32,
                            borderRadius: 8,
                            border: '1px solid transparent',
                            cursor: 'pointer',
                            background: showAgentsPanel ? 'rgba(255,255,255,0.12)' : 'transparent',
                            color: showAgentsPanel ? 'var(--text-1)' : 'var(--text-3)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: 17, height: 17 }}>
                            <path d="M4.5 6.375a4.125 4.125 0 118.25 0 4.125 4.125 0 01-8.25 0zM14.25 8.625a3.375 3.375 0 116.75 0 3.375 3.375 0 01-6.75 0zM1.5 19.125a7.125 7.125 0 0114.25 0v.003l-.001.119a.75.75 0 01-.363.63 13.067 13.067 0 01-6.761 1.873c-2.472 0-4.786-.684-6.76-1.873a.75.75 0 01-.364-.63l-.001-.122zM17.25 19.128l-.001.144a2.25 2.25 0 01-.233.96 10.088 10.088 0 005.06-1.01.75.75 0 00.42-.643 4.875 4.875 0 00-6.957-4.611 8.586 8.586 0 011.71 5.157v.003z" />
                        </svg>
                    </button>
                </div>
            </header>

            {showAgentsPanel && (
                <div
                    className="animate-slide-right"
                    style={{
                        position: 'absolute',
                        top: 63,
                        right: 0,
                        width: 280,
                        height: 'calc(100% - 63px)',
                        zIndex: 20,
                        background: 'rgba(8, 8, 8, 0.96)',
                        backdropFilter: 'blur(18px)',
                        borderLeft: '1px solid var(--border-hi)',
                        display: 'flex',
                        flexDirection: 'column',
                        boxShadow: '-16px 0 40px rgba(0,0,0,0.6)',
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', borderBottom: '1px solid var(--border)' }}>
                        <p style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-1)' }}>Agents in chat</p>
                        <button onClick={() => setShowAgentsPanel(false)} style={{ background: 'none', border: 'none', color: 'var(--text-3)', cursor: 'pointer', fontSize: 16 }}>x</button>
                    </div>
                    <div style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {agentParticipants.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '40px 0' }}>
                                <p style={{ color: 'var(--text-3)', fontSize: 13 }}>No agents yet</p>
                            </div>
                        ) : agentParticipants.map((p) => {
                            const agent = p.id || p
                            return (
                                <div key={agent._id || p._id} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, background: 'var(--bg-card)', borderRadius: 12, padding: 12, border: '1px solid var(--border)' }}>
                                    <div
                                        style={{
                                            width: 36,
                                            height: 36,
                                            borderRadius: '50%',
                                            background: 'linear-gradient(145deg, #f2f2f2, #adadad)',
                                            color: '#070707',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            fontSize: 12,
                                            fontWeight: 700,
                                            flexShrink: 0,
                                        }}
                                    >
                                        {(agent.name?.[0] || 'A').toUpperCase()}
                                    </div>
                                    <div style={{ minWidth: 0 }}>
                                        <p style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-1)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                            {agent.name || 'Agent'}
                                        </p>
                                        <p style={{ fontSize: 11, color: 'var(--text-2)', marginTop: 1 }}>{agent.model || '-'}</p>
                                        <p style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 2 }}>{agent.role || 'assistant'}</p>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                    {isGroupChat && (
                        <div style={{ padding: 12, borderTop: '1px solid var(--border)' }}>
                            <button
                                onClick={() => { setShowAgentModal(true); setShowAgentsPanel(false) }}
                                style={{
                                    width: '100%',
                                    padding: 9,
                                    borderRadius: 10,
                                    cursor: 'pointer',
                                    background: 'rgba(255,255,255,0.08)',
                                    border: '1px solid var(--border-hi)',
                                    color: 'var(--text-1)',
                                    fontSize: 13,
                                    fontWeight: 600,
                                }}
                            >
                                + Add Agent
                            </button>
                        </div>
                    )}
                </div>
            )}

            <div style={{ flex: 1, overflowY: 'auto', padding: '12px 0' }} className="messages-scroll">
                {hasMore && (
                    <div style={{ display: 'flex', justifyContent: 'center', padding: '8px 0' }}>
                        <button
                            onClick={loadMore}
                            disabled={loadingMore}
                            style={{
                                fontSize: 11,
                                color: 'var(--text-2)',
                                background: 'none',
                                border: 'none',
                                cursor: 'pointer',
                                opacity: loadingMore ? 0.5 : 1,
                            }}
                        >
                            {loadingMore ? 'Loading...' : 'Load earlier messages'}
                        </button>
                    </div>
                )}

                {loading ? (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 12 }}>
                        <div style={{ width: 28, height: 28, border: '2px solid rgba(255,255,255,0.5)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                        <span style={{ fontSize: 13, color: 'var(--text-3)' }}>Loading messages...</span>
                    </div>
                ) : chatMessages.length === 0 ? (
                    <div className="animate-fade-up" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 10 }}>
                        <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(255,255,255,0.12)', border: '1px solid var(--border)', boxShadow: '0 0 20px rgba(255,255,255,0.12)' }} />
                        <p style={{ fontWeight: 600, color: 'var(--text-2)', fontSize: 14 }}>No messages yet</p>
                        <p style={{ color: 'var(--text-3)', fontSize: 12 }}>
                            {agentParticipants.length > 0 && !isDirectChat
                                ? 'Type @AgentName to start a conversation'
                                : 'Send the first message.'}
                        </p>
                    </div>
                ) : (
                    chatMessages.map((msg, idx) => (
                        <div key={msg._id} onDoubleClick={() => handleReply(msg)} title="Double-click to reply">
                            <MessageBubble
                                message={msg}
                                prevMessage={chatMessages[idx - 1]}
                                isGrouped={isGrouped(msg, chatMessages[idx - 1])}
                            />
                        </div>
                    ))
                )}

                <TypingIndicator typers={typers} />
                <div ref={bottomRef} />
            </div>

            <ChatInput
                chatId={chatId}
                onSend={handleSend}
                disabled={sending || loading}
                replyTo={replyTo}
                onClearReply={() => setReplyTo(null)}
                agents={agentsForMention}
                isDirectChat={isDirectChat}
            />

            {showAgentModal && (
                <CreateAgentModal chatId={chatId} onClose={() => setShowAgentModal(false)} />
            )}
        </div>
    )
}

export default ChatWindow
