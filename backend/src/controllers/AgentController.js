const AgentService = require('../services/AgentService');
const { buildSuccess } = require('../utils/responseBuilder');

// POST /api/agents/create
const createAgent = async (req, res, next) => {
    try {
        const agent = await AgentService.createAgent({
            ...req.body,
            userId: req.user._id,
        });
        return res.status(201).json(buildSuccess({ agent }, 'Agent created'));
    } catch (err) { next(err); }
};

// GET /api/agents/user
const getUserAgents = async (req, res, next) => {
    try {
        const agents = await AgentService.getAgentsForUser(req.user._id);
        return res.json(buildSuccess({ agents, count: agents.length }));
    } catch (err) { next(err); }
};

// GET /api/agents/public
const getPublicAgents = async (req, res, next) => {
    try {
        const agents = await AgentService.getPublicAgents();
        return res.json(buildSuccess({ agents, count: agents.length }));
    } catch (err) { next(err); }
};

// GET /api/agents/:id
const getAgentById = async (req, res, next) => {
    try {
        const agent = await AgentService.getAgentById(req.params.id, req.user._id);
        return res.json(buildSuccess({ agent }));
    } catch (err) { next(err); }
};

// PUT /api/agents/update/:id
const updateAgent = async (req, res, next) => {
    try {
        const agent = await AgentService.updateAgent(
            req.params.id,
            req.user._id,
            req.body
        );
        return res.json(buildSuccess({ agent }, 'Agent updated'));
    } catch (err) { next(err); }
};

// DELETE /api/agents/:id
const deleteAgent = async (req, res, next) => {
    try {
        await AgentService.deleteAgent(req.params.id, req.user._id);
        return res.json(buildSuccess(null, 'Agent deleted'));
    } catch (err) { next(err); }
};

// DELETE /api/agents/:id/memory
const clearMemory = async (req, res, next) => {
    try {
        const agent = await AgentService.clearMemory(req.params.id, req.user._id);
        return res.json(buildSuccess({ agent }, 'Agent memory cleared'));
    } catch (err) { next(err); }
};

// POST /api/agents/:id/memory
const appendMemory = async (req, res, next) => {
    try {
        const agent = await AgentService.appendToMemory(req.params.id, req.body);
        return res.json(buildSuccess({ agent }, 'Memory entry appended'));
    } catch (err) { next(err); }
};

module.exports = {
    createAgent, getUserAgents, getPublicAgents,
    getAgentById, updateAgent, deleteAgent,
    clearMemory, appendMemory,
};
