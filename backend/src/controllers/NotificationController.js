const NotificationService = require('../services/NotificationService');
const { buildSuccess } = require('../utils/responseBuilder');

// GET /api/notifications
const getNotifications = async (req, res, next) => {
    try {
        const { page = 1, limit = 20, unreadOnly } = req.query;
        const result = await NotificationService.getForUser(req.user._id, {
            page: Number(page),
            limit: Number(limit),
            unreadOnly: unreadOnly === 'true',
        });
        return res.json(buildSuccess(result));
    } catch (err) { next(err); }
};

// PATCH /api/notifications/:id/read
const markRead = async (req, res, next) => {
    try {
        const notification = await NotificationService.markRead(req.params.id, req.user._id);
        return res.json(buildSuccess({ notification }, 'Notification marked as read'));
    } catch (err) { next(err); }
};

// PATCH /api/notifications/read-all
const markAllRead = async (req, res, next) => {
    try {
        await NotificationService.markAllRead(req.user._id);
        return res.json(buildSuccess(null, 'All notifications marked as read'));
    } catch (err) { next(err); }
};

// DELETE /api/notifications/:id
const deleteNotification = async (req, res, next) => {
    try {
        await NotificationService.deleteNotification(req.params.id, req.user._id);
        return res.json(buildSuccess(null, 'Notification deleted'));
    } catch (err) { next(err); }
};

module.exports = { getNotifications, markRead, markAllRead, deleteNotification };
