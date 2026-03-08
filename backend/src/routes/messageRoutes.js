const express = require('express');
const router = express.Router();
const path = require('path');
const {
    getMessages, sendMessage, editMessage, deleteMessage, markRead,
} = require('../controllers/MessageController');
const { protect } = require('../middleware/authMiddleware');
const upload = require('../utils/upload');

router.use(protect);

router.get('/:chatId', getMessages);
router.post('/send', sendMessage);
router.put('/:messageId', editMessage);
router.delete('/:messageId', deleteMessage);
router.post('/:chatId/read', markRead);

// POST /api/messages/upload  — upload 1–5 files, returns attachment objects
router.post('/upload', upload.array('files', 5), (req, res) => {
    if (!req.files || req.files.length === 0) {
        return res.status(400).json({ success: false, message: 'No files uploaded' });
    }
    const BASE_URL = process.env.SERVER_URL || `http://localhost:${process.env.PORT || 5000}`;
    const attachments = req.files.map((f) => ({
        url: `${BASE_URL}/uploads/${f.filename}`,
        name: f.originalname,
        mimeType: f.mimetype,
        size: f.size,
    }));
    return res.json({ success: true, data: { attachments } });
});

module.exports = router;
