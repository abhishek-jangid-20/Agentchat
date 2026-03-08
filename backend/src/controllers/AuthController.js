const AuthService = require('../services/AuthService');
const { buildSuccess, buildError } = require('../utils/responseBuilder');

// POST /api/auth/register
const register = async (req, res, next) => {
    try {
        const { user, token } = await AuthService.register(req.body);
        return res.status(201).json(buildSuccess({ user, token }, 'Registration successful'));
    } catch (err) { next(err); }
};

// POST /api/auth/login
const login = async (req, res, next) => {
    try {
        const { user, token } = await AuthService.login({
            ...req.body,
            userAgent: req.headers['user-agent'] || '',
            ipAddress: req.ip || '',
        });
        return res.json(buildSuccess({ user, token }, 'Login successful'));
    } catch (err) { next(err); }
};

// POST /api/auth/logout
const logout = async (req, res, next) => {
    try {
        await AuthService.logout(req.user._id);
        return res.json(buildSuccess(null, 'Logged out successfully'));
    } catch (err) { next(err); }
};

// GET /api/auth/me
const getMe = async (req, res, next) => {
    try {
        const user = await AuthService.getProfile(req.user._id);
        return res.json(buildSuccess({ user }));
    } catch (err) { next(err); }
};

// PUT /api/auth/me
const updateMe = async (req, res, next) => {
    try {
        const user = await AuthService.updateProfile(req.user._id, req.body);
        return res.json(buildSuccess({ user }, 'Profile updated'));
    } catch (err) { next(err); }
};

// PUT /api/auth/change-password
const changePassword = async (req, res, next) => {
    try {
        const result = await AuthService.changePassword(req.user._id, req.body);
        return res.json(buildSuccess(null, result.message));
    } catch (err) { next(err); }
};

module.exports = { register, login, logout, getMe, updateMe, changePassword };
