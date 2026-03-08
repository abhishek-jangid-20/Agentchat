const express = require('express');
const router = express.Router();
const {
    register, login, logout, getMe, updateMe, changePassword,
} = require('../controllers/AuthController');
const { protect } = require('../middleware/authMiddleware');

// Public
router.post('/register', register);
router.post('/login', login);

// Protected
router.use(protect);
router.post('/logout', logout);
router.get('/me', getMe);
router.put('/me', updateMe);
router.put('/change-password', changePassword);

module.exports = router;
