import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import ChatList from '../components/ChatList'
import ChatWindow from '../components/ChatWindow'
import { useAuth } from '../context/AuthContext'
import { chatAPI } from '../api/api'
import useChatStore from '../store/useChatStore'

const ChatDashboard = () => {
    const { user } = useAuth()
    const { chatId } = useParams()
    const { setChats } = useChatStore()

    useEffect(() => {
        if (!user) return
        chatAPI.getChats()
            .then(({ data }) => {
                const chats = data.data?.chats || []
                setChats(chats)
            })
            .catch(console.error)
    }, [user, setChats])

    return (
        <div className="flex min-h-screen overflow-hidden" style={{ background: 'var(--bg-void)' }}>
            <div
                className="orb"
                style={{
                    width: '560px',
                    height: '560px',
                    background: 'radial-gradient(circle, rgba(255,255,255,0.14) 0%, transparent 70%)',
                    top: '30%',
                    left: '24%',
                    animationDuration: '13s',
                }}
            />

            <ChatList />

            <main className="flex-1 flex flex-col min-w-0 relative">
                {chatId ? (
                    <ChatWindow />
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center gap-5 animate-fade-up select-none px-6 text-center">
                        <div
                            style={{
                                width: 80,
                                height: 80,
                                borderRadius: '50%',
                                background: 'radial-gradient(circle at 40% 40%, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.1) 65%, rgba(255,255,255,0) 100%)',
                                boxShadow: '0 0 32px rgba(255,255,255,0.22)',
                                border: '1px solid rgba(255,255,255,0.35)',
                            }}
                        />
                        <div>
                            <h2 style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-1)', letterSpacing: '-0.02em' }}>
                                AgentChat
                            </h2>
                            <p style={{ color: 'var(--text-3)', fontSize: 14, marginTop: 8 }}>
                                Select a chat or create a new one to get started.
                            </p>
                            <p style={{ color: 'var(--text-3)', fontSize: 12, marginTop: 10 }}>
                                In groups, use <span style={{ color: 'var(--text-2)', fontFamily: 'monospace' }}>@AgentName</span> to address an agent.
                            </p>
                        </div>
                    </div>
                )}
            </main>
        </div>
    )
}

export default ChatDashboard
