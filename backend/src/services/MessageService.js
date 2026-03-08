const Message = require('../models/Message');
const Chat = require('../models/Chat');

const MessageService = {
    async sendMessage({ chatId, senderId, senderType, content, contentType = 'text', replyTo = null, attachments = [] }) {
        // Verify chat exists
        const chat = await Chat.findById(chatId);
        if (!chat) {
            const err = new Error('Chat not found'); err.statusCode = 404; throw err;
        }

        // Verify sender is a participant
        const isMember = chat.participants.some(
            (p) => p.type === senderType && p.id.toString() === senderId.toString()
        );
        if (!isMember) {
            const err = new Error('You are not a participant of this chat');
            err.statusCode = 403;
            throw err;
        }

        const role = senderType === 'Agent' ? 'assistant' : 'user';

        const message = await Message.create({
            chatId,
            senderId,
            senderType,
            content,
            role,
            contentType,
            replyTo,
            attachments,
        });

        // Update chat's lastMessage
        await Chat.findByIdAndUpdate(chatId, { lastMessage: message._id });

        return MessageService.populateMessage(message._id);
    },

    async getMessages(chatId, userId, { page = 1, limit = 50 } = {}) {
        const chat = await Chat.findById(chatId);
        if (!chat) {
            const err = new Error('Chat not found'); err.statusCode = 404; throw err;
        }
        const isMember = chat.participants.some(
            (p) => p.type === 'User' && p.id.toString() === userId.toString()
        );
        if (!isMember) {
            const err = new Error('Access denied'); err.statusCode = 403; throw err;
        }

        const skip = (page - 1) * limit;
        const total = await Message.countDocuments({ chatId });

        const messages = await Message.find({ chatId })
            .populate('senderId', 'name avatar')
            .populate('replyTo', 'content senderType senderId')
            .sort({ createdAt: 1 })
            .skip(skip)
            .limit(limit);

        return { messages, total, page, pages: Math.ceil(total / limit) };
    },

    async editMessage(messageId, userId, content) {
        const message = await Message.findById(messageId);
        if (!message) {
            const err = new Error('Message not found'); err.statusCode = 404; throw err;
        }
        if (message.senderType !== 'User' || message.senderId.toString() !== userId.toString()) {
            const err = new Error('Not authorized to edit this message'); err.statusCode = 403; throw err;
        }
        message.content = content;
        message.isEdited = true;
        await message.save();
        return MessageService.populateMessage(messageId);
    },

    async deleteMessage(messageId, userId) {
        const message = await Message.findById(messageId);
        if (!message) {
            const err = new Error('Message not found'); err.statusCode = 404; throw err;
        }
        if (message.senderType !== 'User' || message.senderId.toString() !== userId.toString()) {
            const err = new Error('Not authorized to delete this message'); err.statusCode = 403; throw err;
        }
        await message.softDelete();
        return message;
    },

    async markAllRead(chatId, userId) {
        await Message.updateMany(
            { chatId, readBy: { $ne: userId }, senderType: 'User', senderId: { $ne: userId } },
            { $addToSet: { readBy: userId } }
        );
    },

    populateMessage(messageId) {
        return Message.findById(messageId)
            .populate('senderId', 'name avatar')
            .populate('replyTo', 'content senderType senderId');
    },
};

module.exports = MessageService;
