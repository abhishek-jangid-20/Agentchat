const Agent = require('../models/Agent');

const AgentService = {
    async createAgent({ userId, name, role, description, systemPrompt, model, temperature, maxTokens, isPublic, tags }) {
        const agent = await Agent.create({
            userId, name, role, description, systemPrompt,
            model, temperature, maxTokens, isPublic, tags,
        });
        return agent;
    },

    async getAgentsForUser(userId) {
        return Agent.find({ userId, isActive: true }).sort({ createdAt: -1 });
    },

    async getPublicAgents() {
        return Agent.find({ isPublic: true, isActive: true })
            .populate('userId', 'name avatar')
            .sort({ createdAt: -1 });
    },

    async getAgentById(agentId, requesterId) {
        const agent = await Agent.findById(agentId).populate('userId', 'name avatar');
        if (!agent || !agent.isActive) {
            const err = new Error('Agent not found'); err.statusCode = 404; throw err;
        }
        const isOwner = agent.userId._id.toString() === requesterId.toString();
        if (!agent.isPublic && !isOwner) {
            const err = new Error('Access denied'); err.statusCode = 403; throw err;
        }
        return agent;
    },

    async updateAgent(agentId, userId, updates) {
        const agent = await Agent.findById(agentId);
        if (!agent) {
            const err = new Error('Agent not found'); err.statusCode = 404; throw err;
        }
        if (agent.userId.toString() !== userId.toString()) {
            const err = new Error('Not authorized to update this agent'); err.statusCode = 403; throw err;
        }

        const allowed = ['name', 'role', 'description', 'systemPrompt', 'model',
            'temperature', 'maxTokens', 'isPublic', 'tags', 'avatar'];
        allowed.forEach((key) => {
            if (updates[key] !== undefined) agent[key] = updates[key];
        });

        await agent.save();
        return agent;
    },

    async deleteAgent(agentId, userId) {
        const agent = await Agent.findById(agentId);
        if (!agent) {
            const err = new Error('Agent not found'); err.statusCode = 404; throw err;
        }
        if (agent.userId.toString() !== userId.toString()) {
            const err = new Error('Not authorized to delete this agent'); err.statusCode = 403; throw err;
        }
        // Soft-delete: mark inactive instead of hard-delete
        agent.isActive = false;
        await agent.save();
    },

    async clearMemory(agentId, userId) {
        const agent = await Agent.findById(agentId);
        if (!agent) {
            const err = new Error('Agent not found'); err.statusCode = 404; throw err;
        }
        if (agent.userId.toString() !== userId.toString()) {
            const err = new Error('Not authorized'); err.statusCode = 403; throw err;
        }
        await agent.clearMemory();
        return agent;
    },

    async appendToMemory(agentId, { message, type }) {
        const agent = await Agent.findById(agentId);
        if (!agent) {
            const err = new Error('Agent not found'); err.statusCode = 404; throw err;
        }
        await agent.appendMemory({ message, type, timestamp: new Date() });
        return agent;
    },

    // Build message history array for LLM calls
    buildLLMHistory(agent, userMessage) {
        const history = [
            { role: 'system', content: agent.systemPrompt },
            ...agent.memory.map((m) => ({ role: m.type, content: m.message })),
            { role: 'user', content: userMessage },
        ];
        return history;
    },
};

module.exports = AgentService;
