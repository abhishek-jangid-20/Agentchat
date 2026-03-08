/**
 * Socket.io event handlers for AgentChat.
 */
const initSocket = (io) => {
    io.on('connection', (socket) => {
        console.log(`🔌 Socket connected: ${socket.id}`);

        // Join a specific chat room
        socket.on('joinChat', (chatId) => {
            socket.join(chatId);
        });

        // Leave a chat room
        socket.on('leaveChat', (chatId) => {
            socket.leave(chatId);
        });

        // Typing indicator — forward name so client can display it
        socket.on('typing', ({ chatId, userId, name }) => {
            socket.to(chatId).emit('userTyping', { chatId, userId, name });
        });

        socket.on('stopTyping', ({ chatId, userId }) => {
            socket.to(chatId).emit('userStopTyping', { chatId, userId });
        });

        // Online presence — user joins their own personal room
        socket.on('userOnline', (userId) => {
            socket.data.userId = userId;
            socket.join(userId);
            io.emit('onlineStatus', { userId, isOnline: true });
        });

        // Broadcast offline status on disconnect
        socket.on('disconnect', () => {
            if (socket.data.userId) {
                io.emit('onlineStatus', { userId: socket.data.userId, isOnline: false });
            }
            console.log(`🔌 Socket disconnected: ${socket.id}`);
        });
    });
};

module.exports = initSocket;
