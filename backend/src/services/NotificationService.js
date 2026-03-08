const Notification = require('../models/Notification');

const NotificationService = {
    async create({ userId, type, title, body = '', refType = null, refId = null, metadata = {} }) {
        return Notification.create({ userId, type, title, body, refType, refId, metadata });
    },

    async getForUser(userId, { page = 1, limit = 20, unreadOnly = false } = {}) {
        const filter = { userId };
        if (unreadOnly) filter.isRead = false;

        const skip = (page - 1) * limit;
        const total = await Notification.countDocuments(filter);
        const unreadCount = await Notification.countDocuments({ userId, isRead: false });

        const notifications = await Notification.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        return { notifications, total, unreadCount, page, pages: Math.ceil(total / limit) };
    },

    async markRead(notificationId, userId) {
        const notification = await Notification.findOne({ _id: notificationId, userId });
        if (!notification) {
            const err = new Error('Notification not found'); err.statusCode = 404; throw err;
        }
        await notification.markRead();
        return notification;
    },

    async markAllRead(userId) {
        await Notification.markAllRead(userId);
    },

    async deleteNotification(notificationId, userId) {
        const result = await Notification.findOneAndDelete({ _id: notificationId, userId });
        if (!result) {
            const err = new Error('Notification not found'); err.statusCode = 404; throw err;
        }
    },

    // Helper used by other services to broadcast notifications
    async notifyNewMessage({ recipientId, senderName, chatId, messagePreview }) {
        // recipientId is null when the caller uses socket to handle delivery —
        // skip DB creation in that case to avoid Mongoose validation errors
        if (!recipientId) return null;
        return NotificationService.create({
            userId: recipientId,
            type: 'new_message',
            title: `New message from ${senderName}`,
            body: messagePreview?.slice(0, 100) || '',
            refType: 'Chat',
            refId: chatId,
        });
    },
};

module.exports = NotificationService;
