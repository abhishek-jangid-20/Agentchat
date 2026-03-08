/**
 * agentOrchestrator.js  — Multi-agent with proper message separation & interrupt support
 *
 * Root-cause of the "all in one block" bug:
 *   Building history as `role:'assistant'` for ALL agent messages caused the LLM to
 *   continue writing in the [Agent:X] pattern, generating all turns in one completion.
 *
 * Fix — per-agent context building:
 *   From a given agent's point of view:
 *     • Own past messages  → role:'assistant'  (clean content, no prefix)
 *     • Other agents' msgs → role:'user'        content: "[AgentName]: <text>"
 *     • User messages      → role:'user'        content: "[User]: <text>"
 *   System prompt explicitly says "Only write your OWN response, one paragraph at most."
 *
 * Interrupt:
 *   A per-chat generationId (Map) is incremented each time a new user message arrives.
 *   Each orchestrator run captures the id at start; after every LLM call it checks
 *   whether a newer message has arrived. If so, it stops immediately.
 */

const OpenAI = require('openai');
const Chat = require('../models/Chat');
const Message = require('../models/Message');
const Agent = require('../models/Agent');

const MAX_AGENT_ROUNDS = 5;

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY || 'sk-placeholder',
    baseURL: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
});

// ── Per-chat locks & generation counters ─────────────────────────────────────
const processingLocks = new Set();
/** Map<chatId, number> — incremented on every new user message */
const generationIds = new Map();

function bumpGeneration(chatId) {
    const next = (generationIds.get(chatId) || 0) + 1;
    generationIds.set(chatId, next);
    return next;
}

function currentGeneration(chatId) {
    return generationIds.get(chatId) || 0;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function extractMentions(content) {
    const re = /@([\w-]+)/g;
    const out = [];
    let m;
    while ((m = re.exec(content)) !== null) out.push(m[1].toLowerCase());
    return out;
}

/**
 * Build conversation history from the perspective of `currentAgent`.
 *   own msgs    → role:'assistant'
 *   other msgs  → role:'user' with [Who]: prefix
 */
async function buildContextForAgent(chatId, currentAgent, limit = 30) {
    const msgs = await Message.find({ chatId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .populate('senderId', 'name');

    return msgs.reverse().map((msg) => {
        const isOwn =
            msg.senderType === 'Agent' &&
            msg.senderId?._id?.toString() === currentAgent._id.toString();

        if (isOwn) {
            // This is what "I" previously said — show as assistant
            return { role: 'assistant', content: msg.content };
        }

        // Everything else becomes a user-turn with a speaker label
        let label = 'User';
        if (msg.senderType === 'Agent') {
            label = `Agent ${msg.senderId?.name || 'Unknown'}`;
        }

        let content = `[${label}]: ${msg.content}`;
        if (msg.attachments?.length) {
            content += ` [Files: ${msg.attachments.map((a) => a.name).join(', ')}]`;
        }
        return { role: 'user', content };
    });
}

async function callLLM(agent, history) {
    // Strong system prompt to prevent the model from roleplaying as others
    const systemPrompt =
        `${agent.systemPrompt}\n\n` +
        `IMPORTANT: You are ${agent.name}. ` +
        `Write ONLY your own reply — a single, focused response. ` +
        `Do NOT write responses for other agents or prefix your message with your name. ` +
        `Do NOT continue the conversation as if you are multiple people.`;

    const groqModels = ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'mixtral-8x7b-32768', 'gemma2-9b-it'];
    const model = groqModels.includes(agent.model) ? agent.model : 'llama-3.3-70b-versatile';
    const resp = await openai.chat.completions.create({
        model,
        temperature: agent.temperature ?? 0.7,
        max_tokens: agent.maxTokens ?? 800,
        messages: [{ role: 'system', content: systemPrompt }, ...history],
    });

    const text = resp.choices?.[0]?.message?.content;
    if (!text) throw new Error('LLM returned empty response');
    return text.trim();
}

async function saveAndEmit(chatId, agent, content, io) {
    const msg = await Message.create({
        chatId,
        senderId: agent._id,
        senderType: 'Agent',
        content,
        role: 'assistant',
    });
    await Chat.findByIdAndUpdate(chatId, { lastMessage: msg._id });
    const populated = await Message.findById(msg._id).populate('senderId', 'name avatar');

    if (io) {
        io.to(chatId).emit('agent_response', {
            message: populated,
            agentId: agent._id,
            agentName: agent.name,
        });
    }
    return content;
}

// ── Core orchestrator ────────────────────────────────────────────────────────

async function handleIncomingMessage(message, chatId, io) {
    if (message.senderType !== 'User') return;

    // Bump generation — any already-running loop will see it changed and stop
    const myGenId = bumpGeneration(chatId);

    const lockKey = `chat:${chatId}`;
    if (processingLocks.has(lockKey)) {
        console.log(`[Orchestrator] New user message interrupted ongoing run in chat ${chatId}`);
        // The lock owner will detect the gen-id change and exit on its own; we wait a tick then proceed
        await new Promise((r) => setTimeout(r, 200));
    }
    processingLocks.add(lockKey);

    try {
        const chat = await Chat.findById(chatId);
        if (!chat) return;

        const agentIds = chat.participants.filter((p) => p.type === 'Agent').map((p) => p.id);
        const allAgents = await Agent.find({ _id: { $in: agentIds }, isActive: true });
        if (!allAgents.length) return;

        const isDirectChat = allAgents.length === 1;
        const agentByName = Object.fromEntries(allAgents.map((a) => [a.name.toLowerCase(), a]));

        const userMentions = extractMentions(message.content);
        let initialAgents = isDirectChat
            ? allAgents
            : userMentions.length
                ? allAgents.filter((a) => userMentions.includes(a.name.toLowerCase()))
                : allAgents;

        if (!initialAgents.length) return;

        // Queue: { agent, round }
        const queue = initialAgents.map((a) => ({ agent: a, round: 0 }));
        const ran = new Set();

        while (queue.length > 0) {
            // ── Interrupt check ─────────────────────────────────────────────
            if (currentGeneration(chatId) !== myGenId) {
                console.log(`[Orchestrator] Interrupted by new user message in chat ${chatId}`);
                return;
            }

            const { agent, round } = queue.shift();
            const key = `${agent._id}:${round}`;
            if (ran.has(key) || round >= MAX_AGENT_ROUNDS) continue;
            ran.add(key);

            try {
                console.log(`[Orchestrator] Round ${round} — "${agent.name}" responding`);
                const history = await buildContextForAgent(chatId, agent, 30);
                const reply = await callLLM(agent, history);

                // Interrupt check again after potentially slow LLM call
                if (currentGeneration(chatId) !== myGenId) {
                    console.log(`[Orchestrator] Discarding "${agent.name}" reply — interrupted`);
                    return;
                }

                await saveAndEmit(chatId, agent, reply, io);
                await agent.appendMemory({ message: reply, type: 'assistant' }).catch(() => { });

                // Queue any agents mentioned in this reply
                if (round < MAX_AGENT_ROUNDS - 1) {
                    extractMentions(reply).forEach((name) => {
                        const next = agentByName[name];
                        if (next && next._id.toString() !== agent._id.toString()) {
                            const nk = `${next._id}:${round + 1}`;
                            if (!ran.has(nk)) {
                                console.log(`[Orchestrator] "${agent.name}" → @${next.name} (round ${round + 1})`);
                                queue.push({ agent: next, round: round + 1 });
                            }
                        }
                    });
                }

                // Small delay between messages so they appear one at a time on frontend
                await new Promise((r) => setTimeout(r, 300));

            } catch (err) {
                console.error(`[Orchestrator] "${agent.name}" failed:`, err.message);
                if (io) {
                    io.to(chatId).emit('agent_error', {
                        agentId: agent._id, agentName: agent.name,
                        error: `${agent.name} failed to respond.`,
                    });
                }
            }
        }
    } finally {
        processingLocks.delete(lockKey);
    }
}

async function triggerAgentDirect(agentId, chatId, io) {
    const agent = await Agent.findById(agentId);
    if (!agent || !agent.isActive) throw new Error(`Agent not found`);
    const history = await buildContextForAgent(chatId, agent, 20);
    const reply = await callLLM(agent, history);
    await saveAndEmit(chatId, agent, reply, io);
    return reply;
}

module.exports = { handleIncomingMessage, triggerAgentDirect, extractMentions };
