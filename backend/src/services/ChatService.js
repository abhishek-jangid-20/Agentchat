const Chat = require('../models/Chat');
const User = require('../models/User');
const Agent = require('../models/Agent');

const ChatService = {
    async createChat({ name, isGroup, participants, createdBy }) {
        // Validate participant ids exist
        const userIds = participants
            .filter((p) => p.type === 'User')
            .map((p) => p.id);

        const agentIds = participants
            .filter((p) => p.type === 'Agent')
            .map((p) => p.id);

        if (userIds.length) {
            const foundUsers = await User.find({ _id: { $in: userIds } }).select('_id');
            if (foundUsers.length !== userIds.length) {
                const err = new Error('One or more participant users not found');
                err.statusCode = 400;
                throw err;
            }
        }

        if (agentIds.length) {
            const foundAgents = await Agent.find({ _id: { $in: agentIds } }).select('_id');
            if (foundAgents.length !== agentIds.length) {
                const err = new Error('One or more participant agents not found');
                err.statusCode = 400;
                throw err;
            }
        }

        // Ensure creator is in participant list
        const alreadyIn = participants.some(
            (p) => p.type === 'User' && p.id.toString() === createdBy.toString()
        );
        if (!alreadyIn) {
            participants.unshift({ type: 'User', id: createdBy });
        }

        const chat = await Chat.create({ name, isGroup, participants, createdBy });
        return ChatService.populateChat(chat._id);
    },

    async getChatsForUser(userId) {
        return Chat.find({
            participants: { $elemMatch: { type: 'User', id: userId } },
            isArchived: false,
        })
            .populate('lastMessage')
            .sort({ updatedAt: -1 });
    },

    async getChatById(chatId, userId) {
        const chat = await ChatService.populateChat(chatId);
        if (!chat) {
            const err = new Error('Chat not found');
            err.statusCode = 404;
            throw err;
        }
        const isMember = chat.participants.some(
            (p) => p.type === 'User' && p.id._id.toString() === userId.toString()
        );
        if (!isMember) {
            const err = new Error('Access denied — you are not a participant of this chat');
            err.statusCode = 403;
            throw err;
        }
        return chat;
    },

    async addParticipant(chatId, requesterId, { participantId, participantType }) {
        const chat = await Chat.findById(chatId);
        if (!chat) {
            const err = new Error('Chat not found');
            err.statusCode = 404;
            throw err;
        }
        const isAdmin = chat.createdBy.toString() === requesterId.toString();
        if (!isAdmin) {
            const err = new Error('Only the chat creator can add participants');
            err.statusCode = 403;
            throw err;
        }
        const alreadyIn = chat.participants.some(
            (p) => p.type === participantType && p.id.toString() === participantId.toString()
        );
        if (alreadyIn) {
            const err = new Error('Participant already in this chat');
            err.statusCode = 400;
            throw err;
        }
        chat.participants.push({ type: participantType, id: participantId });
        await chat.save();
        return ChatService.populateChat(chatId);
    },

    async removeParticipant(chatId, requesterId, { participantId, participantType }) {
        const chat = await Chat.findById(chatId);
        if (!chat) {
            const err = new Error('Chat not found');
            err.statusCode = 404;
            throw err;
        }
        const isAdmin = chat.createdBy.toString() === requesterId.toString();
        const isSelf =
            participantType === 'User' && participantId.toString() === requesterId.toString();
        if (!isAdmin && !isSelf) {
            const err = new Error('Not authorized to remove this participant');
            err.statusCode = 403;
            throw err;
        }
        chat.participants = chat.participants.filter(
            (p) => !(p.type === participantType && p.id.toString() === participantId.toString())
        );
        await chat.save();
        return ChatService.populateChat(chatId);
    },

    async deleteChat(chatId, userId) {
        const chat = await Chat.findById(chatId);
        if (!chat) {
            const err = new Error('Chat not found');
            err.statusCode = 404;
            throw err;
        }
        if (chat.createdBy.toString() !== userId.toString()) {
            const err = new Error('Only the chat creator can delete this chat');
            err.statusCode = 403;
            throw err;
        }
        await chat.deleteOne();
    },

    async archiveChat(chatId, userId) {
        const chat = await Chat.findById(chatId);
        if (!chat) {
            const err = new Error('Chat not found'); err.statusCode = 404; throw err;
        }
        if (chat.createdBy.toString() !== userId.toString()) {
            const err = new Error('Not authorized'); err.statusCode = 403; throw err;
        }
        chat.isArchived = true;
        await chat.save();
        return chat;
    },

    // Internal helper for consistent population
    populateChat(chatId) {
        return Chat.findById(chatId)
            .populate({ path: 'participants.id', select: 'name email avatar isOnline' })
            .populate('lastMessage')
            .populate('createdBy', 'name email avatar');
    },
};

module.exports = ChatService;
