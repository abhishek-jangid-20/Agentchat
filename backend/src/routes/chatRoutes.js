const express = require('express');
const router = express.Router();
const {
    createChat, getChats, getChatById,
    addParticipant, removeParticipant,
    deleteChat, archiveChat,
} = require('../controllers/ChatController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.post('/create', createChat);
router.get('/', getChats);
router.get('/:id', getChatById);
router.delete('/:id', deleteChat);
router.patch('/:id/archive', archiveChat);

router.post('/add-participant', addParticipant);
router.post('/remove-participant', removeParticipant);

module.exports = router;
