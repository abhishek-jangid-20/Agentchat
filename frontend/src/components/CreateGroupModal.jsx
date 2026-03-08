import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { chatAPI, agentAPI } from '../api/api'

const API_MODELS = [
    { value: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B' },
    { value: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B Instant' },
    { value: 'mixtral-8x7b-32768', label: 'Mixtral 8x7B' },
    { value: 'gemma2-9b-it', label: 'Gemma 2 9B' },
]

const CreateGroupModal = ({ onClose, onCreated }) => {
    const [step, setStep] = useState(1)
    const [groupName, setGroupName] = useState('')
    const [newBots, setNewBots] = useState([])
    const [existingAgentIds, setExistingAgentIds] = useState([])
    const [existingAgents, setExistingAgents] = useState([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        agentAPI.getAgents().then((r) => {
            const agents = r.data?.data?.agents || []
            setExistingAgents(agents.filter((a) => a.isActive !== false))
        }).catch(() => {})
    }, [])

    const toggleExisting = (agentId) => {
        setExistingAgentIds((prev) =>
            prev.includes(agentId) ? prev.filter((id) => id !== agentId) : [...prev, agentId]
        )
    }

    const startNewBot = (model) => {
        const config = {
            name: model.label.replace(/\s*\([^)]*\)\s*/g, '').trim() || 'Agent',
            role: 'assistant',
            responsibilities: '',
            systemPrompt: 'You are a helpful AI assistant.',
        }
        setNewBots((prev) => [...prev, { model, config }])
    }

    const updateNewBotConfig = (idx, field, val) => {
        setNewBots((prev) =>
            prev.map((b, i) => (i === idx ? { ...b, config: { ...b.config, [field]: val } } : b))
        )
    }

    const removeNewBot = (idx) => {
        setNewBots((prev) => prev.filter((_, i) => i !== idx))
    }

    const handleCreate = async () => {
        if (!groupName.trim()) {
            setError('Group name is required')
            return
        }
        if (newBots.length === 0 && existingAgentIds.length === 0) {
            setError('Add at least one bot (new or existing)')
            return
        }
        if (newBots.some((b) => !b.config.name?.trim())) {
            setError('Agent name is required for each new bot')
            return
        }

        setError('')
        setLoading(true)
        try {
            const agentIds = [...existingAgentIds]

            for (const { model, config } of newBots) {
                const systemPrompt = [
                    config.systemPrompt,
                    config.responsibilities && `Responsibilities: ${config.responsibilities}`,
                ].filter(Boolean).join('\n\n')

                const agentRes = await agentAPI.createAgent({
                    name: config.name.trim(),
                    role: config.role || 'assistant',
                    systemPrompt: systemPrompt || 'You are a helpful AI assistant.',
                    model: model.value,
                    temperature: 0.7,
                    isPublic: false,
                    tags: [],
                })
                agentIds.push(agentRes.data.data.agent._id)
            }

            const participants = agentIds.map((id) => ({ id, type: 'Agent' }))
            const { data } = await chatAPI.createChat({
                name: groupName.trim(),
                isGroup: true,
                participants,
            })
            onCreated?.(data.data.chat)
            onClose()
        } catch (err) {
            const msg = err.response?.data?.message || err.message || 'Failed to create group'
            setError(msg)
        } finally {
            setLoading(false)
        }
    }

    const totalBots = newBots.length + existingAgentIds.length

    const modal = (
        <div className="popup-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className="popup-panel w-full max-w-3xl surface-glass-strong animate-fade-up" onClick={(e) => e.stopPropagation()}>
                <div className="popup-header">
                    <div>
                        <p className="text-xs uppercase tracking-[0.15em] text-[var(--text-3)]">Create group</p>
                        <h2 className="text-2xl font-semibold text-[var(--text-1)] mt-1">New Group Chat</h2>
                        <p className="text-sm text-[var(--text-3)] mt-1">Step {step} of 2</p>
                    </div>
                    <button onClick={onClose} className="popup-close">x</button>
                </div>

                <div className="popup-body max-h-[72vh] space-y-7">
                    {error && (
                        <div className="bg-white/6 border border-white/20 text-[var(--text-2)] rounded-xl p-3 text-sm">{error}</div>
                    )}

                    {step === 1 && (
                        <div className="space-y-4">
                            <p className="text-sm text-[var(--text-2)]">Set a name for your new group chat.</p>
                            <div>
                                <label className="block text-xs uppercase tracking-[0.12em] text-[var(--text-3)] mb-2">Group Name *</label>
                                <input
                                    type="text"
                                    value={groupName}
                                    onChange={(e) => setGroupName(e.target.value)}
                                    className="input-shell"
                                    placeholder="Product Team, Research Pod, etc."
                                />
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <>
                            <section className="rounded-2xl border border-white/12 bg-white/[0.03] p-5 space-y-5">
                                <div>
                                    <h3 className="text-base font-semibold text-[var(--text-1)] uppercase tracking-wide">Configure new bots</h3>
                                    <p className="text-sm text-[var(--text-3)] mt-1">Add fresh bots by choosing a model, then edit each bot profile.</p>
                                </div>

                                <div className="flex flex-wrap gap-2.5">
                                    {API_MODELS.map((m) => (
                                        <button
                                            key={m.value}
                                            type="button"
                                            onClick={() => startNewBot(m)}
                                            className="px-4 py-2 rounded-xl bg-white/4 hover:bg-white/10 border border-white/15 text-sm font-medium text-[var(--text-1)]"
                                        >
                                            + {m.label}
                                        </button>
                                    ))}
                                </div>

                                {newBots.length > 0 && (
                                    <div className="grid gap-4">
                                        {newBots.map((b, idx) => (
                                            <div key={idx} className="rounded-xl border border-white/15 bg-black/20 p-4 space-y-3">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-sm font-medium text-[var(--text-1)]">{b.model.label}</span>
                                                    <button type="button" onClick={() => removeNewBot(idx)} className="text-xs text-[var(--text-3)] hover:text-[var(--text-1)]">
                                                        Remove
                                                    </button>
                                                </div>
                                                <div className="grid lg:grid-cols-2 gap-3">
                                                    <input
                                                        type="text"
                                                        value={b.config.name}
                                                        onChange={(e) => updateNewBotConfig(idx, 'name', e.target.value)}
                                                        className="input-shell"
                                                        placeholder="Agent name *"
                                                    />
                                                    <input
                                                        type="text"
                                                        value={b.config.role}
                                                        onChange={(e) => updateNewBotConfig(idx, 'role', e.target.value)}
                                                        className="input-shell"
                                                        placeholder="Role"
                                                    />
                                                </div>
                                                <input
                                                    type="text"
                                                    value={b.config.responsibilities}
                                                    onChange={(e) => updateNewBotConfig(idx, 'responsibilities', e.target.value)}
                                                    className="input-shell"
                                                    placeholder="Responsibilities"
                                                />
                                                <textarea
                                                    value={b.config.systemPrompt}
                                                    onChange={(e) => updateNewBotConfig(idx, 'systemPrompt', e.target.value)}
                                                    rows={3}
                                                    className="input-shell resize-none"
                                                    placeholder="Tasks and behavior"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </section>

                            <section className="rounded-2xl border border-white/12 bg-white/[0.03] p-5 space-y-4">
                                <div>
                                    <h3 className="text-base font-semibold text-[var(--text-1)] uppercase tracking-wide">Add existing bots</h3>
                                    <p className="text-sm text-[var(--text-3)] mt-1">Select from previously created agents.</p>
                                </div>

                                {existingAgents.length === 0 ? (
                                    <p className="text-xs text-[var(--text-3)] py-2">No existing bots found.</p>
                                ) : (
                                    <div className="grid lg:grid-cols-2 gap-3.5">
                                        {existingAgents.map((agent) => {
                                            const selected = existingAgentIds.includes(agent._id)
                                            return (
                                                <button
                                                    key={agent._id}
                                                    type="button"
                                                    onClick={() => toggleExisting(agent._id)}
                                                    className={`text-left rounded-xl p-3.5 border transition min-h-[88px] ${selected ? 'bg-white/12 border-white/60' : 'bg-white/[0.02] border-white/12 hover:bg-white/[0.08]'}`}
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div className="min-w-0">
                                                            <p className="text-base font-medium text-[var(--text-1)] truncate">{agent.name}</p>
                                                            <p className="text-sm text-[var(--text-3)] truncate mt-1">{agent.model} · {agent.role}</p>
                                                        </div>
                                                        <span className={`w-4 h-4 rounded border ${selected ? 'bg-white border-white' : 'border-white/40'}`} />
                                                    </div>
                                                </button>
                                            )
                                        })}
                                    </div>
                                )}
                            </section>

                            <p className="text-sm text-[var(--text-3)]">Total bots selected: {totalBots}</p>
                        </>
                    )}
                </div>

                <div className="popup-footer">
                    {step === 2 ? (
                        <button type="button" onClick={() => setStep(1)} className="btn-secondary px-7 py-3 rounded-full text-sm font-medium">Back</button>
                    ) : (
                        <button type="button" onClick={onClose} className="btn-secondary px-7 py-3 rounded-full text-sm font-medium">Cancel</button>
                    )}

                    <div className="ml-auto">
                        {step === 1 ? (
                            <button
                                type="button"
                                onClick={() => groupName.trim() ? (setError(''), setStep(2)) : setError('Group name is required')}
                                className="btn-primary px-8 py-3 rounded-full text-sm font-semibold"
                            >
                                Continue
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={handleCreate}
                                disabled={loading || totalBots === 0}
                                className="btn-primary px-8 py-3 rounded-full text-sm font-semibold disabled:opacity-50"
                            >
                                {loading ? 'Creating...' : 'Create Group'}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )

    return typeof document !== 'undefined' ? createPortal(modal, document.body) : null
}

export default CreateGroupModal

