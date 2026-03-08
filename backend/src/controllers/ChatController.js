const ChatService = require('../services/ChatService');
const { buildSuccess, buildError } = require('../utils/responseBuilder');

// POST /api/chats/create
const createChat = async (req, res, next) => {
    try {
        const { name, isGroup, participants = [] } = req.body;
        const chat = await ChatService.createChat({
            name,
            isGroup: isGroup || false,
            participants,
            createdBy: req.user._id,
        });
        return res.status(201).json(buildSuccess({ chat }, 'Chat created'));
    } catch (err) { next(err); }
};

// GET /api/chats
const getChats = async (req, res, next) => {
    try {
        const chats = await ChatService.getChatsForUser(req.user._id);
        return res.json(buildSuccess({ chats, count: chats.length }));
    } catch (err) { next(err); }
};

// GET /api/chats/:id
const getChatById = async (req, res, next) => {
    try {
        const chat = await ChatService.getChatById(req.params.id, req.user._id);
        return res.json(buildSuccess({ chat }));
    } catch (err) { next(err); }
};

// POST /api/chats/add-participant
const addParticipant = async (req, res, next) => {
    try {
        const { chatId, participantId, participantType } = req.body;
        const chat = await ChatService.addParticipant(chatId, req.user._id, {
            participantId,
            participantType,
        });
        return res.json(buildSuccess({ chat }, 'Participant added'));
    } catch (err) { next(err); }
};

// POST /api/chats/remove-participant
const removeParticipant = async (req, res, next) => {
    try {
        const { chatId, participantId, participantType } = req.body;
        const chat = await ChatService.removeParticipant(chatId, req.user._id, {
            participantId,
            participantType,
        });
        return res.json(buildSuccess({ chat }, 'Participant removed'));
    } catch (err) { next(err); }
};

// DELETE /api/chats/:id
const deleteChat = async (req, res, next) => {
    try {
        await ChatService.deleteChat(req.params.id, req.user._id);
        return res.json(buildSuccess(null, 'Chat deleted'));
    } catch (err) { next(err); }
};

// PATCH /api/chats/:id/archive
const archiveChat = async (req, res, next) => {
    try {
        const chat = await ChatService.archiveChat(req.params.id, req.user._id);
        return res.json(buildSuccess({ chat }, 'Chat archived'));
    } catch (err) { next(err); }
};

module.exports = {
    createChat, getChats, getChatById,
    addParticipant, removeParticipant,
    deleteChat, archiveChat,
};
