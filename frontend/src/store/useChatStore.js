import { create } from 'zustand';

const useChatStore = create((set, get) => ({
    chats: [],
    activeChat: null,
    messages: {},       // { [chatId]: Message[] }
    typingUsers: {},    // { [chatId]: { [userId]: { name, agentName } } }
    unreadCounts: {},   // { [chatId]: number }

    setChats: (chats) => set({ chats }),

    prependChat: (chat) =>
        set((s) => ({ chats: [chat, ...s.chats.filter((c) => c._id !== chat._id)] })),

    removeChat: (chatId) =>
        set((s) => ({
            chats: s.chats.filter((c) => c._id !== chatId),
            activeChat: s.activeChat?._id === chatId ? null : s.activeChat,
        })),

    updateChatLastMessage: (chatId, message) =>
        set((s) => ({
            chats: s.chats.map((c) =>
                c._id === chatId ? { ...c, lastMessage: message, updatedAt: message.createdAt } : c
            ).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)),
        })),

    setActiveChat: (chat) => set({ activeChat: chat }),

    // Messages
    setMessages: (chatId, messages) =>
        set((s) => ({ messages: { ...s.messages, [chatId]: messages } })),

    appendMessage: (chatId, message) =>
        set((s) => ({
            messages: {
                ...s.messages,
                [chatId]: [...(s.messages[chatId] || []), message],
            },
        })),

    // Replace the first optimistic message with the real server message
    replaceOptimistic: (chatId, message) =>
        set((s) => {
            const existing = s.messages[chatId] || []
            const idx = existing.findIndex((m) => m._optimistic)
            if (idx === -1) return { messages: { ...s.messages, [chatId]: [...existing, message] } }
            const updated = [...existing]
            updated[idx] = message
            return { messages: { ...s.messages, [chatId]: updated } }
        }),

    updateMessage: (chatId, messageId, updates) =>
        set((s) => ({
            messages: {
                ...s.messages,
                [chatId]: (s.messages[chatId] || []).map((m) =>
                    m._id === messageId ? { ...m, ...updates } : m
                ),
            },
        })),

    removeMessage: (chatId, messageId) =>
        set((s) => ({
            messages: {
                ...s.messages,
                [chatId]: (s.messages[chatId] || []).filter((m) => m._id !== messageId),
            },
        })),

    // Typing
    setTyping: (chatId, userId, info) =>
        set((s) => ({
            typingUsers: {
                ...s.typingUsers,
                [chatId]: { ...(s.typingUsers[chatId] || {}), [userId]: info },
            },
        })),

    clearTyping: (chatId, userId) =>
        set((s) => {
            const chatTypers = { ...(s.typingUsers[chatId] || {}) };
            delete chatTypers[userId];
            return { typingUsers: { ...s.typingUsers, [chatId]: chatTypers } };
        }),

    // Unread
    incrementUnread: (chatId) =>
        set((s) => ({
            unreadCounts: { ...s.unreadCounts, [chatId]: (s.unreadCounts[chatId] || 0) + 1 },
        })),

    clearUnread: (chatId) =>
        set((s) => ({ unreadCounts: { ...s.unreadCounts, [chatId]: 0 } })),
}));

export default useChatStore;
