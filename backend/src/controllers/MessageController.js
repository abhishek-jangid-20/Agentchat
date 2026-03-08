const MessageService = require('../services/MessageService');
const NotificationService = require('../services/NotificationService');
const { handleIncomingMessage } = require('../services/agentOrchestrator');
const { buildSuccess } = require('../utils/responseBuilder');

// GET /api/messages/:chatId
const getMessages = async (req, res, next) => {
    try {
        const { page = 1, limit = 50 } = req.query;
        const result = await MessageService.getMessages(
            req.params.chatId,
            req.user._id,
            { page: Number(page), limit: Number(limit) }
        );
        // Mark messages read
        await MessageService.markAllRead(req.params.chatId, req.user._id);
        return res.json(buildSuccess(result));
    } catch (err) { next(err); }
};

// POST /api/messages/send
const sendMessage = async (req, res, next) => {
    try {
        const { chatId, content, contentType, replyTo, attachments } = req.body;

        const message = await MessageService.sendMessage({
            chatId,
            senderId: req.user._id,
            senderType: 'User',
            content,
            contentType,
            replyTo,
            attachments,
        });

        // Emit user message to room
        if (req.io) {
            req.io.to(chatId).emit('newMessage', message);
        }

        // Fire-and-forget: orchestrate agent replies (non-blocking)
        // Agents only reply if @mentioned — infinite-loop safe
        handleIncomingMessage(message, chatId, req.io).catch((err) => {
            console.error('[Orchestrator] Unhandled error:', err.message);
        });

        // Fire-and-forget notifications
        NotificationService.notifyNewMessage({
            recipientId: null,
            senderName: req.user.name,
            chatId,
            messagePreview: content,
        }).catch(() => { });

        return res.status(201).json(buildSuccess({ message }, 'Message sent'));
    } catch (err) { next(err); }
};


// PUT /api/messages/:messageId
const editMessage = async (req, res, next) => {
    try {
        const message = await MessageService.editMessage(
            req.params.messageId,
            req.user._id,
            req.body.content
        );
        if (req.io) {
            req.io.to(message.chatId.toString()).emit('messageEdited', message);
        }
        return res.json(buildSuccess({ message }, 'Message updated'));
    } catch (err) { next(err); }
};

// DELETE /api/messages/:messageId
const deleteMessage = async (req, res, next) => {
    try {
        const message = await MessageService.deleteMessage(
            req.params.messageId,
            req.user._id
        );
        if (req.io) {
            req.io.to(message.chatId.toString()).emit('messageDeleted', { messageId: message._id });
        }
        return res.json(buildSuccess(null, 'Message deleted'));
    } catch (err) { next(err); }
};

// POST /api/messages/:chatId/read
const markRead = async (req, res, next) => {
    try {
        await MessageService.markAllRead(req.params.chatId, req.user._id);
        return res.json(buildSuccess(null, 'Messages marked as read'));
    } catch (err) { next(err); }
};

module.exports = { getMessages, sendMessage, editMessage, deleteMessage, markRead };
