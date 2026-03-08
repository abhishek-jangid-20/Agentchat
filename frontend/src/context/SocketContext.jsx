import { createContext, useContext, useEffect, useRef } from 'react'
import { io } from 'socket.io-client'
import { useAuth } from './AuthContext'
import useChatStore from '../store/useChatStore'

const SocketContext = createContext(null)

export const SocketProvider = ({ children }) => {
    const { user, token } = useAuth()
    const socketRef = useRef(null)

    useEffect(() => {
        if (!user || !token) return

        const socket = io(import.meta.env.VITE_API_URL || 'http://localhost:5000', {
            transports: ['websocket'],
            auth: { token },
        })

        socketRef.current = socket

        socket.on('connect', () => {
            socket.emit('userOnline', user._id)
        })

        // ── newMessage ──────────────────────────────────────────────────────
        socket.on('newMessage', (message) => {
            // Always use store.getState() inside socket handlers to avoid stale closures
            const store = useChatStore.getState()
            const chatId = (message.chatId || message.chat)?.toString()
            const senderId = (message.senderId?._id || message.senderId)?.toString()

            if (senderId === user._id?.toString()) {
                // Own message — replace the optimistic placeholder
                store.replaceOptimistic(chatId, message)
            } else {
                store.appendMessage(chatId, message)
                store.incrementUnread(chatId)
            }
            store.updateChatLastMessage(chatId, message)
        })

        // ── agent_response ──────────────────────────────────────────────────
        socket.on('agent_response', (payload) => {
            const store = useChatStore.getState()
            // payload can be { message } or the message itself — handle both
            const message = payload?.message ?? payload
            const chatId = (message.chatId || message.chat)?.toString()
            if (!chatId) return
            store.appendMessage(chatId, message)
            store.updateChatLastMessage(chatId, message)
        })

        // ── agent_error ─────────────────────────────────────────────────────
        socket.on('agent_error', ({ chatId, agentName, error }) => {
            // Show a system-style error message
            const store = useChatStore.getState()
            const cid = chatId?.toString()
            if (!cid) return
            store.appendMessage(cid, {
                _id: `err_${Date.now()}`,
                chatId: cid,
                senderType: 'Agent',
                content: `⚠️ ${agentName}: ${error}`,
                role: 'assistant',
                createdAt: new Date().toISOString(),
                attachments: [],
                readBy: [],
                _systemError: true,
            })
        })

        // ── edit / delete ───────────────────────────────────────────────────
        socket.on('messageEdited', (message) => {
            const store = useChatStore.getState()
            const chatId = (message.chatId || message.chat)?.toString()
            store.updateMessage(chatId, message._id, message)
        })

        socket.on('messageDeleted', ({ messageId, chatId }) => {
            useChatStore.getState().removeMessage(chatId?.toString(), messageId)
        })

        // ── typing ──────────────────────────────────────────────────────────
        socket.on('userTyping', ({ chatId, userId, name }) => {
            useChatStore.getState().setTyping(chatId?.toString(), userId, { name })
        })

        socket.on('userStopTyping', ({ chatId, userId }) => {
            useChatStore.getState().clearTyping(chatId?.toString(), userId)
        })

        socket.on('disconnect', () => {
            console.log('[Socket] disconnected')
        })

        return () => {
            socket.disconnect()
            socketRef.current = null
        }
    }, [user, token])

    return (
        <SocketContext.Provider value={socketRef}>
            {children}
        </SocketContext.Provider>
    )
}

export const useSocket = () => useContext(SocketContext).current

export default SocketContext
