const mongoose = require('mongoose');

const memoryEntrySchema = new mongoose.Schema(
    {
        message: {
            type: String,
            required: [true, 'Memory message is required'],
            trim: true,
        },
        type: {
            type: String,
            enum: ['user', 'assistant', 'system', 'tool'],
            required: [true, 'Memory type is required'],
        },
        timestamp: {
            type: Date,
            default: Date.now,
        },
    },
    { _id: false }
);

const agentSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Agent must belong to a user'],
            index: true,
        },
        name: {
            type: String,
            required: [true, 'Agent name is required'],
            trim: true,
            minlength: [1, 'Agent name cannot be empty'],
            maxlength: [100, 'Agent name cannot exceed 100 characters'],
        },
        role: {
            type: String,
            required: [true, 'Agent role is required'],
            trim: true,
            default: 'assistant',
            maxlength: [100, 'Role cannot exceed 100 characters'],
        },
        description: {
            type: String,
            default: '',
            maxlength: [500, 'Description cannot exceed 500 characters'],
        },
        systemPrompt: {
            type: String,
            required: [true, 'System prompt is required'],
            default: 'You are a helpful AI assistant.',
            maxlength: [4000, 'System prompt cannot exceed 4000 characters'],
        },
        model: {
            type: String,
            default: 'llama-3.3-70b-versatile',
            enum: {
                values: [
                    'llama-3.3-70b-versatile',
                    'llama-3.1-8b-instant',
                    'mixtral-8x7b-32768',
                    'gemma2-9b-it',
                ],
                message: '{VALUE} is not a supported model',
            },
        },
        memory: {
            type: [memoryEntrySchema],
            default: [],
            validate: {
                validator: (arr) => arr.length <= 500,
                message: 'Memory cannot exceed 500 entries',
            },
        },
        avatar: {
            type: String,
            default: '',
        },
        tags: {
            type: [{ type: String, trim: true, maxlength: 30 }],
            default: [],
        },
        isPublic: {
            type: Boolean,
            default: false,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        temperature: {
            type: Number,
            default: 0.7,
            min: [0, 'Temperature must be >= 0'],
            max: [2, 'Temperature must be <= 2'],
        },
        maxTokens: {
            type: Number,
            default: 2048,
            min: [1, 'maxTokens must be at least 1'],
            max: [128000, 'maxTokens cannot exceed 128000'],
        },
    },
    { timestamps: true }
);

// Compound index: user can't have two agents with the same name
agentSchema.index({ userId: 1, name: 1 }, { unique: true });

// Virtual: memory entry count
agentSchema.virtual('memoryCount').get(function () {
    return this.memory.length;
});

// Method: clear agent memory
agentSchema.methods.clearMemory = function () {
    this.memory = [];
    return this.save();
};

// Method: append to memory (auto-trims oldest if over limit)
agentSchema.methods.appendMemory = function (entry) {
    this.memory.push(entry);
    if (this.memory.length > 500) {
        this.memory.shift();
    }
    return this.save();
};

module.exports = mongoose.model('Agent', agentSchema);
