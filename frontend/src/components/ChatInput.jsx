import { useState, useRef, useCallback, useEffect } from 'react'
import { useSocket } from '../context/SocketContext'
import { useAuth } from '../context/AuthContext'

const TYPING_DEBOUNCE_MS = 2000

const ChatInput = ({ chatId, onSend, disabled = false, replyTo, onClearReply, agents = [], isDirectChat = false }) => {
    const { user } = useAuth()
    const socket = useSocket()
    const [text, setText] = useState('')
    const [files, setFiles] = useState([])
    const [isTyping, setIsTyping] = useState(false)
    const [mentionQuery, setMentionQuery] = useState(null)
    const [mentionIdx, setMentionIdx] = useState(0)
    const [focused, setFocused] = useState(false)
    const typingTimer = useRef(null)
    const fileInputRef = useRef(null)
    const textareaRef = useRef(null)

    const suggestions = mentionQuery !== null
        ? agents.filter((a) => a.name?.toLowerCase().startsWith(mentionQuery.toLowerCase()))
        : []

    const emitTyping = useCallback(() => {
        if (!socket || !chatId) return
        if (!isTyping) {
            socket.emit('typing', { chatId, userId: user._id, name: user.name })
            setIsTyping(true)
        }
        clearTimeout(typingTimer.current)
        typingTimer.current = setTimeout(() => {
            socket.emit('stopTyping', { chatId, userId: user._id })
            setIsTyping(false)
        }, TYPING_DEBOUNCE_MS)
    }, [socket, chatId, user, isTyping])

    const detectMention = (value) => {
        if (isDirectChat) return
        const el = textareaRef.current
        if (!el) return
        const before = value.slice(0, el.selectionStart)
        const match = before.match(/@([\w-]*)$/)
        if (match) {
            setMentionQuery(match[1])
            setMentionIdx(0)
        } else {
            setMentionQuery(null)
        }
    }

    const insertMention = (name) => {
        const el = textareaRef.current
        if (!el) return
        const before = text.slice(0, el.selectionStart)
        const after = text.slice(el.selectionStart)
        const replaced = before.replace(/@[\w-]*$/, `@${name} `) + after
        setText(replaced)
        setMentionQuery(null)
        setTimeout(() => {
            el.focus()
            el.setSelectionRange(replaced.length - after.length, replaced.length - after.length)
        }, 0)
    }

    const handleChange = (e) => {
        setText(e.target.value)
        detectMention(e.target.value)
        emitTyping()
        const el = textareaRef.current
        if (el) {
            el.style.height = 'auto'
            el.style.height = `${Math.min(el.scrollHeight, 150)}px`
        }
    }

    const handleKeyDown = (e) => {
        if (mentionQuery !== null && suggestions.length > 0) {
            if (e.key === 'ArrowDown') {
                e.preventDefault()
                setMentionIdx((i) => (i + 1) % suggestions.length)
                return
            }
            if (e.key === 'ArrowUp') {
                e.preventDefault()
                setMentionIdx((i) => (i - 1 + suggestions.length) % suggestions.length)
                return
            }
            if (e.key === 'Enter' || e.key === 'Tab') {
                e.preventDefault()
                insertMention(suggestions[mentionIdx].name)
                return
            }
            if (e.key === 'Escape') {
                setMentionQuery(null)
                return
            }
        }
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSend()
        }
    }

    const handleSend = () => {
        const trimmed = text.trim()
        if (!trimmed && files.length === 0) return
        clearTimeout(typingTimer.current)
        if (socket && isTyping) {
            socket.emit('stopTyping', { chatId, userId: user._id })
            setIsTyping(false)
        }
        onSend({ content: trimmed, files, replyTo })
        setText('')
        setFiles([])
        setMentionQuery(null)
        onClearReply?.()
        if (textareaRef.current) textareaRef.current.style.height = 'auto'
    }

    const handleFileChange = (e) => {
        setFiles((prev) => [...prev, ...Array.from(e.target.files || [])].slice(0, 5))
        e.target.value = ''
    }

    useEffect(() => {
        const h = () => setMentionQuery(null)
        document.addEventListener('click', h)
        return () => document.removeEventListener('click', h)
    }, [])

    const hasContent = text.trim() || files.length > 0

    return (
        <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)', background: 'var(--bg-panel)', flexShrink: 0 }}>
            {replyTo && (
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        marginBottom: 8,
                        background: 'rgba(255,255,255,0.06)',
                        borderRadius: 10,
                        padding: '6px 10px',
                        border: '1px solid var(--border)',
                    }}
                    className="animate-fade-in"
                >
                    <div style={{ width: 2, height: 28, background: 'rgba(255,255,255,0.8)', borderRadius: 2, flexShrink: 0 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-2)', marginBottom: 1 }}>
                            Replying to {replyTo.senderName}
                        </p>
                        <p style={{ fontSize: 11, color: 'var(--text-3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {replyTo.content?.slice(0, 80)}
                        </p>
                    </div>
                    <button onClick={onClearReply} style={{ background: 'none', border: 'none', color: 'var(--text-3)', cursor: 'pointer', fontSize: 14, padding: 2 }}>
                        x
                    </button>
                </div>
            )}

            {files.length > 0 && (
                <div style={{ display: 'flex', gap: 8, marginBottom: 8, flexWrap: 'wrap' }} className="animate-fade-in">
                    {files.map((file, i) => (
                        <div key={i} style={{ position: 'relative' }}>
                            {file.type.startsWith('image/') ? (
                                <img
                                    src={URL.createObjectURL(file)}
                                    alt={file.name}
                                    style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border-hi)' }}
                                />
                            ) : (
                                <div
                                    style={{
                                        width: 56,
                                        height: 56,
                                        borderRadius: 8,
                                        border: '1px solid var(--border)',
                                        background: 'var(--bg-card)',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: 11,
                                        color: 'var(--text-2)',
                                    }}
                                >
                                    FILE
                                    <span
                                        style={{
                                            fontSize: 8,
                                            color: 'var(--text-3)',
                                            marginTop: 2,
                                            maxWidth: 50,
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                            whiteSpace: 'nowrap',
                                        }}
                                    >
                                        {file.name}
                                    </span>
                                </div>
                            )}
                            <button
                                onClick={() => setFiles((p) => p.filter((_, j) => j !== i))}
                                style={{
                                    position: 'absolute',
                                    top: -4,
                                    right: -4,
                                    width: 16,
                                    height: 16,
                                    borderRadius: '50%',
                                    background: '#e8e8e8',
                                    border: 'none',
                                    cursor: 'pointer',
                                    color: '#050505',
                                    fontSize: 9,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}
                            >
                                x
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {mentionQuery !== null && suggestions.length > 0 && (
                <div className="mention-popup animate-fade-up" style={{ borderRadius: 12, overflow: 'hidden', marginBottom: 8 }}>
                    <p style={{ fontSize: 10, color: 'var(--text-3)', padding: '6px 12px 4px', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>
                        Agents in this chat
                    </p>
                    {suggestions.map((agent, idx) => (
                        <button
                            key={agent._id || agent.name}
                            onMouseDown={(e) => {
                                e.preventDefault()
                                insertMention(agent.name)
                            }}
                            style={{
                                width: '100%',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 10,
                                padding: '8px 12px',
                                border: 'none',
                                cursor: 'pointer',
                                textAlign: 'left',
                                background: idx === mentionIdx ? 'rgba(255,255,255,0.12)' : 'transparent',
                                transition: 'background .1s',
                            }}
                            onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.1)' }}
                            onMouseLeave={(e) => { e.currentTarget.style.background = idx === mentionIdx ? 'rgba(255,255,255,0.12)' : 'transparent' }}
                        >
                            <div
                                style={{
                                    width: 28,
                                    height: 28,
                                    borderRadius: '50%',
                                    background: 'linear-gradient(145deg, #f2f2f2, #b8b8b8)',
                                    color: '#080808',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: 12,
                                    fontWeight: 700,
                                }}
                            >
                                {(agent.name?.[0] || 'A').toUpperCase()}
                            </div>
                            <div>
                                <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-1)' }}>@{agent.name}</p>
                                <p style={{ fontSize: 11, color: 'var(--text-3)' }}>{agent.model || agent.role}</p>
                            </div>
                        </button>
                    ))}
                </div>
            )}

            <div
                style={{
                    display: 'flex',
                    alignItems: 'flex-end',
                    gap: 8,
                    background: focused ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.04)',
                    border: `1px solid ${focused ? 'var(--border-hi)' : 'var(--border)'}`,
                    borderRadius: 14,
                    padding: '8px 10px',
                    transition: 'border-color .2s, background .2s',
                }}
            >
                <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={disabled}
                    title="Attach file"
                    style={{
                        width: 30,
                        height: 30,
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: 'var(--text-3)',
                        flexShrink: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: 6,
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--text-1)' }}
                    onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-3)' }}
                >
                    <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: 17, height: 17 }}>
                        <path fillRule="evenodd" d="M18.97 3.659a2.25 2.25 0 00-3.182 0l-10.94 10.94a3.75 3.75 0 105.304 5.303l7.693-7.693a.75.75 0 011.06 1.06l-7.693 7.693a5.25 5.25 0 11-7.424-7.424l10.939-10.94a3.75 3.75 0 115.303 5.304L9.097 18.835l-.008.008-.007.007-.002.002-.003.002A2.25 2.25 0 015.91 15.66l7.81-7.81a.75.75 0 011.061 1.06l-7.81 7.81a.75.75 0 001.054 1.068L18.97 6.84a2.25 2.25 0 000-3.182z" clipRule="evenodd" />
                    </svg>
                </button>
                <input ref={fileInputRef} type="file" multiple accept="image/*,application/pdf,.doc,.docx,.txt" onChange={handleFileChange} style={{ display: 'none' }} />

                <textarea
                    ref={textareaRef}
                    rows={1}
                    value={text}
                    onChange={handleChange}
                    onKeyDown={handleKeyDown}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    disabled={disabled}
                    placeholder={isDirectChat ? 'Type a message...' : 'Type a message... (@AgentName to mention)'}
                    style={{
                        flex: 1,
                        background: 'none',
                        border: 'none',
                        outline: 'none',
                        resize: 'none',
                        fontSize: 13.5,
                        color: 'var(--text-1)',
                        lineHeight: 1.5,
                        maxHeight: 150,
                    }}
                />

                <button
                    onClick={handleSend}
                    disabled={disabled || !hasContent}
                    style={{
                        width: 34,
                        height: 34,
                        borderRadius: 10,
                        border: 'none',
                        flexShrink: 0,
                        cursor: hasContent && !disabled ? 'pointer' : 'default',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: hasContent && !disabled ? '#f0f0f0' : 'rgba(255,255,255,0.08)',
                        boxShadow: hasContent && !disabled ? '0 4px 12px rgba(255,255,255,0.28)' : 'none',
                        transition: 'all .2s',
                    }}
                >
                    <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: 16, height: 16, color: hasContent && !disabled ? '#060606' : 'var(--text-3)' }}>
                        <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
                    </svg>
                </button>
            </div>
        </div>
    )
}

export default ChatInput
