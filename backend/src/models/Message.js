const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
    {
        chatId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Chat',
            required: [true, 'Message must belong to a chat'],
            index: true,
        },
        senderType: {
            type: String,
            enum: {
                values: ['User', 'Agent'],
                message: 'senderType must be "User" or "Agent"',
            },
            required: [true, 'senderType is required'],
        },
        senderId: {
            type: mongoose.Schema.Types.ObjectId,
            required: [true, 'senderId is required'],
            refPath: 'senderType',
        },
        content: {
            type: String,
            required: [true, 'Message content cannot be empty'],
            trim: true,
            maxlength: [10000, 'Message cannot exceed 10000 characters'],
        },
        role: {
            type: String,
            enum: ['user', 'assistant', 'system', 'tool'],
            default: 'user',
        },
        contentType: {
            type: String,
            enum: ['text', 'image', 'file', 'audio', 'code'],
            default: 'text',
        },
        attachments: {
            type: [
                {
                    url: { type: String, required: true },
                    name: { type: String, default: '' },
                    mimeType: { type: String, default: '' },
                    size: { type: Number, default: 0 },
                    _id: false,
                },
            ],
            default: [],
        },
        readBy: {
            type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
            default: [],
        },
        isEdited: {
            type: Boolean,
            default: false,
        },
        isDeleted: {
            type: Boolean,
            default: false,
        },
        deletedAt: {
            type: Date,
            default: null,
        },
        replyTo: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Message',
            default: null,
        },
        metadata: {
            type: mongoose.Schema.Types.Mixed,
            default: {},
        },
    },
    { timestamps: true }
);

// Compound index for paginated chat history retrieval
messageSchema.index({ chatId: 1, createdAt: 1 });

// Soft-delete helper
messageSchema.methods.softDelete = function () {
    this.isDeleted = true;
    this.deletedAt = new Date();
    this.content = '[This message was deleted]';
    return this.save();
};

// Mark as read by a user
messageSchema.methods.markReadBy = function (userId) {
    const alreadyRead = this.readBy.some((id) => id.toString() === userId.toString());
    if (!alreadyRead) {
        this.readBy.push(userId);
        return this.save();
    }
    return Promise.resolve(this);
};

// Filter out soft-deleted messages by default
messageSchema.pre(/^find/, function (next) {
    if (!this.getQuery().includeDeleted) {
        this.where({ isDeleted: false });
    }
    next();
});

module.exports = mongoose.model('Message', messageSchema);
