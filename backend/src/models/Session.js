const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },
        userAgent: { type: String, default: '' },
        ipAddress: { type: String, default: '' },
        isRevoked: { type: Boolean, default: false },
        expiresAt: {
            type: Date,
            default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        },
    },
    { timestamps: true }
);

// TTL index — MongoDB auto-deletes expired sessions
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

sessionSchema.statics.createSession = function (userId, { userAgent = '', ipAddress = '' } = {}) {
    return this.create({ userId, userAgent, ipAddress });
};

sessionSchema.statics.revokeAll = function (userId) {
    return this.deleteMany({ userId });
};

module.exports = mongoose.model('Session', sessionSchema);
