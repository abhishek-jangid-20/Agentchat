const mongoose = require('mongoose');

const participantSchema = new mongoose.Schema(
    {
        type: {
            type: String,
            enum: {
                values: ['User', 'Agent'],
                message: 'Participant type must be "User" or "Agent"',
            },
            required: [true, 'Participant type is required'],
        },
        id: {
            type: mongoose.Schema.Types.ObjectId,
            required: [true, 'Participant id is required'],
            refPath: 'participants.type',
        },
    },
    { _id: false }
);

const chatSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            trim: true,
            maxlength: [100, 'Chat name cannot exceed 100 characters'],
            default: '',
        },
        isGroup: {
            type: Boolean,
            default: false,
        },
        participants: {
            type: [participantSchema],
            validate: [
                {
                    validator: (arr) => arr.length >= 1,
                    message: 'A chat must have at least 1 participant',
                },
                {
                    validator: (arr) => arr.length <= 100,
                    message: 'A chat cannot have more than 100 participants',
                },
            ],
        },
        lastMessage: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Message',
            default: null,
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Chat must have a creator'],
        },
        avatar: {
            type: String,
            default: '',
        },
        description: {
            type: String,
            default: '',
            maxlength: [300, 'Description cannot exceed 300 characters'],
        },
        isArchived: {
            type: Boolean,
            default: false,
        },
        pinnedMessage: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Message',
            default: null,
        },
    },
    { timestamps: true }
);

// Index for fast participant lookups
chatSchema.index({ 'participants.id': 1, updatedAt: -1 });

// Set default name for non-group chats if not provided
chatSchema.pre('save', function (next) {
    if (!this.isGroup && !this.name) {
        this.name = 'Direct Message';
    }
    next();
});

module.exports = mongoose.model('Chat', chatSchema);
