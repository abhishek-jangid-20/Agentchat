/**
 * Utility functions to build consistent API responses.
 */

const buildSuccess = (data = null, message = 'Success') => ({
    success: true,
    message,
    data,
});

const buildError = (message = 'An error occurred', errors = null) => ({
    success: false,
    message,
    ...(errors && { errors }),
});

module.exports = { buildSuccess, buildError };
