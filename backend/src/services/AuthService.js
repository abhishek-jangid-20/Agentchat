const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Session = require('../models/Session');

const signToken = (id) =>
    jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    });

const AuthService = {
    async register({ name, email, password }) {
        const existing = await User.findOne({ email });
        if (existing) {
            const err = new Error('Email already in use');
            err.statusCode = 400;
            throw err;
        }
        // Password hashing handled by User pre-save hook
        const user = await User.create({ name, email, password });
        const token = signToken(user._id);
        return { user, token };
    },

    async login({ email, password, userAgent = '', ipAddress = '' }) {
        const user = await User.findOne({ email }).select('+password');
        if (!user) {
            const err = new Error('Invalid email or password');
            err.statusCode = 401;
            throw err;
        }
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            const err = new Error('Invalid email or password');
            err.statusCode = 401;
            throw err;
        }

        user.isOnline = true;
        user.lastSeen = new Date();
        await user.save({ validateBeforeSave: false });

        const token = signToken(user._id);

        // Persist session for multi-device tracking
        await Session.createSession(user._id, { userAgent, ipAddress });

        return { user, token };
    },

    async logout(userId) {
        await User.findByIdAndUpdate(userId, {
            isOnline: false,
            lastSeen: new Date(),
        });
        await Session.revokeAll(userId);
    },

    async getProfile(userId) {
        const user = await User.findById(userId);
        if (!user) {
            const err = new Error('User not found');
            err.statusCode = 404;
            throw err;
        }
        return user;
    },

    async updateProfile(userId, updates) {
        const allowed = ['name', 'avatar'];
        const filtered = {};
        allowed.forEach((key) => {
            if (updates[key] !== undefined) filtered[key] = updates[key];
        });
        const user = await User.findByIdAndUpdate(userId, filtered, {
            new: true,
            runValidators: true,
        });
        return user;
    },

    async changePassword(userId, { currentPassword, newPassword }) {
        const user = await User.findById(userId).select('+password');
        if (!user) {
            const err = new Error('User not found');
            err.statusCode = 404;
            throw err;
        }
        const isMatch = await user.comparePassword(currentPassword);
        if (!isMatch) {
            const err = new Error('Current password is incorrect');
            err.statusCode = 400;
            throw err;
        }
        user.password = newPassword; // pre-save hook rehashes
        await user.save();
        await Session.revokeAll(userId);
        return { message: 'Password updated successfully' };
    },
};

module.exports = AuthService;
