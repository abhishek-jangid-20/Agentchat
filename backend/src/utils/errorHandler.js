/**
 * Global Express error handler middleware.
 * Must be registered last (after all routes).
 */
const errorHandler = (err, _req, res, _next) => {
    console.error('❌ Error:', err);

    // Mongoose validation error
    if (err.name === 'ValidationError') {
        const messages = Object.values(err.errors).map((e) => e.message);
        return res.status(400).json({ success: false, message: messages.join(', ') });
    }

    // Mongoose duplicate key
    if (err.code === 11000) {
        const keyValue = err.keyValue || {};
        // Compound index on { userId, name } for Agent model
        if ('userId' in keyValue && 'name' in keyValue) {
            return res.status(400).json({
                success: false,
                message: `You already have an agent named "${keyValue.name}". Please choose a different name.`,
            });
        }
        const field = Object.keys(keyValue)[0] || 'field';
        return res.status(400).json({
            success: false,
            message: `A record with this ${field} already exists.`,
        });
    }

    // Mongoose cast error (bad ObjectId)
    if (err.name === 'CastError') {
        return res.status(400).json({ success: false, message: 'Invalid ID format' });
    }

    // JWT errors
    if (err.name === 'JsonWebTokenError') {
        return res.status(401).json({ success: false, message: 'Invalid token' });
    }
    if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ success: false, message: 'Token expired' });
    }

    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
        success: false,
        message: err.message || 'Internal Server Error',
    });
};

module.exports = { errorHandler };
