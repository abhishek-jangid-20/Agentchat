import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

const axiosInstance = axios.create({
    baseURL: `${BASE_URL}/api`,
    headers: { 'Content-Type': 'application/json' },
})

axiosInstance.interceptors.request.use((config) => {
    const token = localStorage.getItem('token')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
})

axiosInstance.interceptors.response.use(
    (res) => res,
    (err) => {
        if (err.response?.status === 401) {
            localStorage.removeItem('token')
            window.location.href = '/login'
        }
        return Promise.reject(err)
    }
)

// ─── Auth ────────────────────────────────────────────────────────────────────
export const authAPI = {
    register: (data) => axiosInstance.post('/auth/register', data),
    login: (data) => axiosInstance.post('/auth/login', data),
    logout: () => axiosInstance.post('/auth/logout'),
    getMe: () => axiosInstance.get('/auth/me'),
    updateMe: (data) => axiosInstance.put('/auth/me', data),
    changePassword: (data) => axiosInstance.put('/auth/change-password', data),
}

// ─── Chats ───────────────────────────────────────────────────────────────────
export const chatAPI = {
    createChat: (data) => axiosInstance.post('/chats/create', data),
    getChats: () => axiosInstance.get('/chats'),
    getChatById: (id) => axiosInstance.get(`/chats/${id}`),
    deleteChat: (id) => axiosInstance.delete(`/chats/${id}`),
    archiveChat: (id) => axiosInstance.patch(`/chats/${id}/archive`),
    addParticipant: (data) => axiosInstance.post('/chats/add-participant', data),
    removeParticipant: (data) => axiosInstance.post('/chats/remove-participant', data),
}

// ─── Messages ────────────────────────────────────────────────────────────────
export const messageAPI = {
    getMessages: (chatId, params = {}) =>
        axiosInstance.get(`/messages/${chatId}`, { params }),
    sendMessage: (chatId, data) =>
        axiosInstance.post('/messages/send', { chatId, ...data }),
    uploadFiles: (files) => {
        const formData = new FormData()
        files.forEach((f) => formData.append('files', f))
        return axiosInstance.post('/messages/upload', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        })
    },
    editMessage: (messageId, content) =>
        axiosInstance.put(`/messages/${messageId}`, { content }),
    deleteMessage: (messageId) =>
        axiosInstance.delete(`/messages/${messageId}`),
    markRead: (chatId) =>
        axiosInstance.post(`/messages/${chatId}/read`),
}

// ─── Agents ──────────────────────────────────────────────────────────────────
export const agentAPI = {
    createAgent: (data) => axiosInstance.post('/agents/create', data),
    getAgents: () => axiosInstance.get('/agents/user'),
    getPublicAgents: () => axiosInstance.get('/agents/public'),
    getAgentById: (id) => axiosInstance.get(`/agents/${id}`),
    updateAgent: (id, data) => axiosInstance.put(`/agents/update/${id}`, data),
    deleteAgent: (id) => axiosInstance.delete(`/agents/${id}`),
    clearMemory: (id) => axiosInstance.delete(`/agents/${id}/memory`),
    appendMemory: (id, data) => axiosInstance.post(`/agents/${id}/memory`, data),
}

// ─── Notifications ───────────────────────────────────────────────────────────
export const notificationAPI = {
    getNotifications: (params = {}) =>
        axiosInstance.get('/notifications', { params }),
    markRead: (id) => axiosInstance.patch(`/notifications/${id}/read`),
    markAllRead: () => axiosInstance.patch('/notifications/read-all'),
    deleteNotification: (id) => axiosInstance.delete(`/notifications/${id}`),
}

export default axiosInstance
