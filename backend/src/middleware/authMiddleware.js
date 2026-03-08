const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { buildError } = require('../utils/responseBuilder');

/**
 * protect — verifies Bearer JWT and attaches req.user
 */
const protect = async (req, res, next) => {
    try {
        let token;
        if (req.headers.authorization?.startsWith('Bearer ')) {
            token = req.headers.authorization.split(' ')[1];
        }
        if (!token) {
            return res.status(401).json(buildError('Not authorized — no token provided'));
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).select('-password');
        if (!user) {
            return res.status(401).json(buildError('The user belonging to this token no longer exists'));
        }

        req.user = user;
        next();
    } catch (err) {
        if (err.name === 'JsonWebTokenError') {
            return res.status(401).json(buildError('Invalid token'));
        }
        if (err.name === 'TokenExpiredError') {
            return res.status(401).json(buildError('Token has expired — please log in again'));
        }
        next(err);
    }
};

/**
 * restrictTo — role-based access guard
 * Usage: router.delete('/:id', protect, restrictTo('admin'), handler)
 * @param  {...string} roles - Allowed roles (e.g. 'admin', 'user')
 */
const restrictTo = (...roles) => (req, res, next) => {
    if (!roles.includes(req.user.role)) {
        return res.status(403).json(
            buildError(`Access denied — required role: ${roles.join(' | ')}`)
        );
    }
    next();
};

/**
 * optionalAuth — attaches req.user if token present, but doesn't reject if absent.
 * Useful for public routes that optionally personalize when authenticated.
 */
const optionalAuth = async (req, _res, next) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (token) {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            req.user = await User.findById(decoded.id).select('-password');
        }
    } catch {
        // silently ignore — optional auth
    }
    next();
};

module.exports = { protect, restrictTo, optionalAuth };
