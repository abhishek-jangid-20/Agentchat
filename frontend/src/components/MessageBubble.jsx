import { memo } from 'react'
import { useAuth } from '../context/AuthContext'

const formatTime = (dateStr) =>
    dateStr ? new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''

const MessageBubble = memo(({ message, isGrouped }) => {
    const { user } = useAuth()

    const senderId = message.senderId?._id || message.senderId
    const senderName = message.senderId?.name || message.sender?.name || 'Unknown'
    const isAgent = message.senderType === 'Agent' || message.role === 'assistant'
    const isMine = !isAgent && senderId?.toString() === user?._id?.toString()

    const showMeta = !isMine && !isGrouped

    return (
        <div
            className={isMine ? 'msg-user' : 'msg-agent'}
            style={{
                display: 'flex',
                alignItems: 'flex-end',
                gap: 8,
                padding: '2px 16px',
                marginTop: isGrouped ? 2 : 10,
                flexDirection: isMine ? 'row-reverse' : 'row',
            }}
        >
            <div style={{ width: 28, flexShrink: 0 }}>
                {showMeta && (
                    <div
                        style={{
                            width: 28,
                            height: 28,
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 11,
                            fontWeight: 700,
                            color: isAgent ? '#080808' : '#efefef',
                            background: isAgent
                                ? 'linear-gradient(145deg, #f2f2f2, #bdbdbd)'
                                : 'linear-gradient(145deg, #3a3a3a, #171717)',
                            border: '1px solid rgba(255,255,255,0.24)',
                        }}
                    >
                        {senderName?.[0]?.toUpperCase()}
                    </div>
                )}
            </div>

            <div style={{ maxWidth: '68%', display: 'flex', flexDirection: 'column', alignItems: isMine ? 'flex-end' : 'flex-start' }}>
                {showMeta && (
                    <span style={{ fontSize: 11, fontWeight: 600, marginBottom: 3, color: 'var(--text-2)' }}>
                        {senderName}
                    </span>
                )}

                {message.replyTo && (
                    <div
                        style={{
                            borderLeft: '2px solid rgba(255,255,255,0.65)',
                            padding: '4px 8px',
                            marginBottom: 4,
                            background: 'rgba(255,255,255,0.05)',
                            borderRadius: '0 6px 6px 0',
                            fontSize: 11,
                            color: 'var(--text-3)',
                            maxWidth: '100%',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                        }}
                    >
                        {message.replyTo.content?.slice(0, 60) || 'Reply'}
                    </div>
                )}

                <div
                    style={{
                        padding: '9px 14px',
                        borderRadius: isMine ? '16px 4px 16px 16px' : '4px 16px 16px 16px',
                        fontSize: 13.5,
                        lineHeight: 1.5,
                        wordBreak: 'break-word',
                        whiteSpace: 'pre-wrap',
                        ...(isMine ? {
                            background: '#f0f0f0',
                            color: '#070707',
                            boxShadow: '0 6px 18px rgba(255,255,255,0.18)',
                        } : isAgent ? {
                            background: 'rgba(255,255,255,0.07)',
                            border: '1px solid rgba(255,255,255,0.22)',
                            color: '#f1f1f1',
                        } : {
                            background: 'var(--bg-card)',
                            border: '1px solid var(--border)',
                            color: 'var(--text-1)',
                        }),
                        opacity: message.isDeleted ? 0.5 : 1,
                        fontStyle: message.isDeleted ? 'italic' : 'normal',
                    }}
                >
                    {message.attachments?.map((att, i) =>
                        att.mimeType?.startsWith('image/') ? (
                            <img
                                key={i}
                                src={att.url}
                                alt={att.name || 'image'}
                                style={{ maxWidth: 240, borderRadius: 10, display: 'block', marginBottom: 6, cursor: 'pointer' }}
                                onClick={() => window.open(att.url, '_blank')}
                            />
                        ) : (
                            <a
                                key={i}
                                href={att.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 8,
                                    marginBottom: 6,
                                    background: 'rgba(255,255,255,0.08)',
                                    borderRadius: 8,
                                    padding: '6px 10px',
                                    fontSize: 12,
                                    color: 'inherit',
                                    textDecoration: 'none',
                                    border: '1px solid rgba(255,255,255,0.14)',
                                }}
                            >
                                Attachment: {att.name || 'File'}
                            </a>
                        )
                    )}

                    <span>{message.content}</span>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 4, justifyContent: isMine ? 'flex-end' : 'flex-start' }}>
                        {message.isEdited && <span style={{ fontSize: 10, opacity: 0.5 }}>edited</span>}
                        <span style={{ fontSize: 10, opacity: 0.52 }}>{formatTime(message.createdAt)}</span>
                        {isMine && (
                            <span style={{ fontSize: 10, color: message.readBy?.length > 0 ? '#111111' : 'rgba(0,0,0,0.5)' }}>
                                {message.readBy?.length > 0 ? 'read' : 'sent'}
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
})

MessageBubble.displayName = 'MessageBubble'
export default MessageBubble
