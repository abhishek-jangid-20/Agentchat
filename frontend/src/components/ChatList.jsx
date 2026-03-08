import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useSocket } from '../context/SocketContext'
import useChatStore from '../store/useChatStore'
import { chatAPI } from '../api/api'
import CreateChatModal from './CreateChatModal'
import CreateGroupModal from './CreateGroupModal'

const formatTime = (dateStr) => {
    if (!dateStr) return ''
    const d = new Date(dateStr)
    const now = new Date()
    if (d.toDateString() === now.toDateString()) {
        return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
    const y = new Date(now)
    y.setDate(y.getDate() - 1)
    if (d.toDateString() === y.toDateString()) return 'Yesterday'
    return d.toLocaleDateString([], { day: '2-digit', month: 'short' })
}

const ChatAvatar = ({ chat }) => {
    const hasAgent = chat.participants?.some((p) => p.type === 'Agent')
    const initial = chat.name?.[0]?.toUpperCase() || '?'
    return (
        <div
            style={{
                width: 42,
                height: 42,
                borderRadius: '50%',
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: 13,
                color: hasAgent ? '#060606' : '#f4f4f4',
                background: hasAgent
                    ? 'linear-gradient(145deg, #f3f3f3, #bebebe)'
                    : 'linear-gradient(145deg, #323232, #151515)',
                border: `1px solid ${hasAgent ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.22)'}`,
                boxShadow: hasAgent ? '0 0 16px rgba(255,255,255,0.22)' : 'none',
            }}
        >
            {initial}
        </div>
    )
}

const ChatList = ({ onSelectChat }) => {
    const navigate = useNavigate()
    const { user, logout } = useAuth()
    const socket = useSocket()
    const { chats, activeChat, setActiveChat, prependChat, removeChat, unreadCounts, clearUnread } = useChatStore()
    const [query, setQuery] = useState('')
    const [showChatModal, setShowChatModal] = useState(false)
    const [showGroupModal, setShowGroupModal] = useState(false)

    const filtered = chats.filter((c) =>
        (c.name || '').toLowerCase().includes(query.toLowerCase())
    )

    const handleSelect = useCallback(async (chat) => {
        setActiveChat(chat)
        clearUnread(chat._id)
        if (socket) {
            if (activeChat) socket.emit('leaveChat', activeChat._id)
            socket.emit('joinChat', chat._id)
        }
        navigate(`/chat/${chat._id}`)
        onSelectChat?.(chat)
    }, [socket, activeChat, navigate, setActiveChat, clearUnread, onSelectChat])

    const handleDeleteChat = async (e, chat) => {
        e.stopPropagation()
        if (!window.confirm(`Delete "${chat.name || 'this chat'}"?`)) return
        try {
            await chatAPI.deleteChat(chat._id)
            removeChat(chat._id)
            if (activeChat?._id === chat._id) {
                const remaining = chats.filter((c) => c._id !== chat._id)
                if (remaining.length) {
                    handleSelect(remaining[0])
                } else {
                    setActiveChat(null)
                    navigate('/dashboard')
                }
            }
        } catch (err) {
            console.error('Delete chat failed:', err)
        }
    }

    return (
        <aside
            className="surface-glass"
            style={{
                width: 315,
                height: '100vh',
                display: 'flex',
                flexDirection: 'column',
                position: 'relative',
                flexShrink: 0,
                borderRight: '1px solid var(--border-hi)',
                borderRadius: 0,
            }}
        >
            <div
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: 190,
                    background: 'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, transparent 100%)',
                    pointerEvents: 'none',
                }}
            />

            <div
                style={{
                    padding: '16px 14px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderBottom: '1px solid var(--border)',
                    position: 'relative',
                    zIndex: 2,
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div
                        style={{
                            width: 33,
                            height: 33,
                            borderRadius: '50%',
                            background: 'linear-gradient(135deg, #f4f4f4, #bcbcbc)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 13,
                            fontWeight: 700,
                            color: '#050505',
                            boxShadow: '0 0 12px rgba(255,255,255,0.2)',
                        }}
                    >
                        {user?.name?.[0]?.toUpperCase()}
                    </div>
                    <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-1)', letterSpacing: '-0.01em' }}>
                        AgentChat
                    </span>
                </div>

                <div style={{ display: 'flex', gap: 4 }}>
                    <IconBtn onClick={() => setShowGroupModal(true)} title="New group chat">
                        <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: 16, height: 16 }}>
                            <path d="M4.5 6.375a4.125 4.125 0 118.25 0 4.125 4.125 0 01-8.25 0zM14.25 8.625a3.375 3.375 0 116.75 0 3.375 3.375 0 01-6.75 0zM1.5 19.125a7.125 7.125 0 0114.25 0v.003l-.001.119a.75.75 0 01-.363.63 13.067 13.067 0 01-6.761 1.873c-2.472 0-4.786-.684-6.76-1.873a.75.75 0 01-.364-.63l-.001-.122zM17.25 19.128l-.001.144a2.25 2.25 0 01-.233.96 10.088 10.088 0 005.06-1.01.75.75 0 00.42-.643 4.875 4.875 0 00-6.957-4.611 8.586 8.586 0 011.71 5.157v.003z" />
                        </svg>
                    </IconBtn>

                    <IconBtn onClick={() => setShowChatModal(true)} title="New chat">
                        <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: 16, height: 16 }}>
                            <path fillRule="evenodd" d="M12 3.75a.75.75 0 01.75.75v6.75h6.75a.75.75 0 010 1.5h-6.75v6.75a.75.75 0 01-1.5 0v-6.75H4.5a.75.75 0 010-1.5h6.75V4.5a.75.75 0 01.75-.75z" clipRule="evenodd" />
                        </svg>
                    </IconBtn>

                    <IconBtn onClick={logout} title="Logout" danger>
                        <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: 16, height: 16 }}>
                            <path fillRule="evenodd" d="M7.5 3.75A1.5 1.5 0 006 5.25v13.5a1.5 1.5 0 001.5 1.5h6a1.5 1.5 0 001.5-1.5V15a.75.75 0 011.5 0v3.75a3 3 0 01-3 3h-6a3 3 0 01-3-3V5.25a3 3 0 013-3h6a3 3 0 013 3V9A.75.75 0 0115 9V5.25a1.5 1.5 0 00-1.5-1.5h-6zm10.72 4.72a.75.75 0 011.06 0l3 3a.75.75 0 010 1.06l-3 3a.75.75 0 11-1.06-1.06l1.72-1.72H9a.75.75 0 010-1.5h10.94l-1.72-1.72a.75.75 0 010-1.06z" clipRule="evenodd" />
                        </svg>
                    </IconBtn>
                </div>
            </div>

            <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--border)' }}>
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        background: 'rgba(255,255,255,0.03)',
                        borderRadius: 10,
                        border: '1px solid var(--border)',
                        padding: '8px 12px',
                    }}
                >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} style={{ width: 14, height: 14, color: 'var(--text-3)', flexShrink: 0 }}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 15.803 7.5 7.5 0 0015.803 15.803z" />
                    </svg>
                    <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search chats..."
                        style={{
                            background: 'none',
                            border: 'none',
                            outline: 'none',
                            width: '100%',
                            fontSize: 13,
                            color: 'var(--text-1)',
                        }}
                    />
                </div>
            </div>

            <ul style={{ flex: 1, overflowY: 'auto', padding: '6px 0' }}>
                {filtered.length === 0 && (
                    <li style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--text-3)', fontSize: 13 }}>
                        {query ? 'No chats match your search' : 'No chats yet. Click + to start one.'}
                    </li>
                )}

                {filtered.map((chat, idx) => {
                    const isActive = activeChat?._id === chat._id
                    const unread = unreadCounts[chat._id] || 0
                    const preview = chat.lastMessage?.content || 'No messages yet'

                    return (
                        <li key={chat._id} style={{ animationDelay: `${idx * 30}ms` }} className="animate-fade-in">
                            <div
                                onClick={() => handleSelect(chat)}
                                style={{
                                    width: '100%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 10,
                                    padding: '10px 14px',
                                    textAlign: 'left',
                                    border: 'none',
                                    cursor: 'pointer',
                                    background: isActive ? 'rgba(255,255,255,0.11)' : 'transparent',
                                    borderLeft: isActive ? '3px solid rgba(255,255,255,0.9)' : '3px solid transparent',
                                    transition: 'background .15s, border-color .15s',
                                    position: 'relative',
                                }}
                                onMouseEnter={(e) => {
                                    if (!isActive) e.currentTarget.style.background = 'var(--bg-hover)'
                                }}
                                onMouseLeave={(e) => {
                                    if (!isActive) e.currentTarget.style.background = 'transparent'
                                }}
                            >
                                <ChatAvatar chat={chat} />
                                <div style={{ minWidth: 0, flex: 1 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                                        <span style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--text-1)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                            {chat.name || 'Untitled chat'}
                                        </span>
                                        <span style={{ fontSize: 11, color: 'var(--text-3)', flexShrink: 0 }}>
                                            {formatTime(chat.updatedAt || chat.createdAt)}
                                        </span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 }}>
                                        <span style={{ fontSize: 12, color: 'var(--text-3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                            {preview.slice(0, 42)}{preview.length > 42 && '...'}
                                        </span>
                                        {unread > 0 && (
                                            <span
                                                style={{
                                                    marginLeft: 6,
                                                    minWidth: 18,
                                                    height: 18,
                                                    borderRadius: 9,
                                                    background: '#efefef',
                                                    color: '#090909',
                                                    fontSize: 10,
                                                    fontWeight: 700,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    padding: '0 5px',
                                                    flexShrink: 0,
                                                }}
                                            >
                                                {unread > 99 ? '99+' : unread}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <button
                                    onClick={(e) => handleDeleteChat(e, chat)}
                                    title="Delete chat"
                                    style={{
                                        width: 24,
                                        height: 24,
                                        borderRadius: 6,
                                        border: 'none',
                                        background: 'transparent',
                                        color: 'var(--text-3)',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        flexShrink: 0,
                                    }}
                                    onMouseEnter={(e) => { e.currentTarget.style.color = '#ffffff' }}
                                    onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-3)' }}
                                >
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 14, height: 14 }}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                    </svg>
                                </button>
                            </div>
                        </li>
                    )
                })}
            </ul>

            <div
                style={{
                    padding: '10px 14px',
                    borderTop: '1px solid var(--border)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    background: 'rgba(0,0,0,0.25)',
                }}
            >
                <div
                    style={{
                        width: 32,
                        height: 32,
                        borderRadius: '50%',
                        flexShrink: 0,
                        background: 'linear-gradient(135deg, #f0f0f0, #adadad)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        fontSize: 12,
                        color: '#080808',
                    }}
                >
                    {user?.name?.[0]?.toUpperCase()}
                </div>
                <div style={{ minWidth: 0 }}>
                    <p style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-1)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {user?.name}
                    </p>
                    <p style={{ fontSize: 11, color: 'var(--text-3)' }}>Connected</p>
                </div>
                <div style={{ marginLeft: 'auto', width: 7, height: 7, borderRadius: '50%', background: '#ffffff', boxShadow: '0 0 8px rgba(255,255,255,0.9)' }} />
            </div>

            {showChatModal && (
                <CreateChatModal
                    onClose={() => setShowChatModal(false)}
                    onCreated={(chat) => { prependChat(chat); handleSelect(chat) }}
                />
            )}

            {showGroupModal && (
                <CreateGroupModal
                    onClose={() => setShowGroupModal(false)}
                    onCreated={(chat) => { prependChat(chat); handleSelect(chat) }}
                />
            )}
        </aside>
    )
}

const IconBtn = ({ children, onClick, disabled, title, danger }) => (
    <button
        onClick={onClick}
        disabled={disabled}
        title={title}
        style={{
            width: 30,
            height: 30,
            borderRadius: 8,
            border: 'none',
            cursor: 'pointer',
            background: 'transparent',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: danger ? 'var(--text-2)' : 'var(--text-3)',
            transition: 'background .15s, color .15s',
        }}
        onMouseEnter={(e) => {
            e.currentTarget.style.background = 'rgba(255,255,255,0.09)'
            e.currentTarget.style.color = '#ffffff'
        }}
        onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent'
            e.currentTarget.style.color = danger ? 'var(--text-2)' : 'var(--text-3)'
        }}
    >
        {children}
    </button>
)

export default ChatList
