const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Notification must belong to a user'],
            index: true,
        },
        type: {
            type: String,
            enum: ['new_message', 'mention', 'agent_reply', 'system', 'info'],
            required: [true, 'Notification type is required'],
        },
        title: {
            type: String,
            required: [true, 'Title is required'],
            trim: true,
            maxlength: [100, 'Title cannot exceed 100 characters'],
        },
        body: {
            type: String,
            default: '',
            maxlength: [300, 'Body cannot exceed 300 characters'],
        },
        isRead: {
            type: Boolean,
            default: false,
        },
        readAt: {
            type: Date,
            default: null,
        },
        refType: {
            type: String,
            enum: ['Chat', 'Message', 'Agent', null],
            default: null,
        },
        refId: {
            type: mongoose.Schema.Types.ObjectId,
            default: null,
        },
        metadata: {
            type: mongoose.Schema.Types.Mixed,
            default: {},
        },
    },
    { timestamps: true }
);

notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, isRead: 1 });

notificationSchema.methods.markRead = function () {
    if (!this.isRead) {
        this.isRead = true;
        this.readAt = new Date();
        return this.save();
    }
    return Promise.resolve(this);
};

notificationSchema.statics.markAllRead = function (userId) {
    return this.updateMany(
        { userId, isRead: false },
        { $set: { isRead: true, readAt: new Date() } }
    );
};

module.exports = mongoose.model('Notification', notificationSchema);
