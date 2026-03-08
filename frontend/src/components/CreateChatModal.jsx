import { useState } from 'react'
import { createPortal } from 'react-dom'
import { chatAPI, agentAPI } from '../api/api'

const API_MODELS = [
    { value: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B', note: 'Best quality' },
    { value: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B Instant', note: 'Fastest replies' },
    { value: 'mixtral-8x7b-32768', label: 'Mixtral 8x7B', note: 'Balanced' },
    { value: 'gemma2-9b-it', label: 'Gemma 2 9B', note: 'Compact model' },
]

const CreateChatModal = ({ onClose, onCreated }) => {
    const [step, setStep] = useState(1)
    const [selectedModel, setSelectedModel] = useState(null)
    const [config, setConfig] = useState({
        name: '',
        role: 'assistant',
        systemPrompt: 'You are a helpful AI assistant.',
        responsibilities: '',
    })
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    const handleSelectModel = (model) => {
        setSelectedModel(model)
        setConfig((prev) => ({
            ...prev,
            name: model.label.replace(/\s*\([^)]*\)\s*/g, '').trim() || 'Agent',
        }))
    }

    const handleCreate = async () => {
        if (!selectedModel) {
            setError('Please select a model')
            return
        }
        if (!config.name?.trim()) {
            setError('Agent name is required')
            return
        }

        setError('')
        setLoading(true)
        try {
            const systemPrompt = [
                config.systemPrompt,
                config.responsibilities && `Responsibilities: ${config.responsibilities}`,
            ].filter(Boolean).join('\n\n')

            const agentRes = await agentAPI.createAgent({
                name: config.name.trim(),
                role: config.role || 'assistant',
                systemPrompt: systemPrompt || 'You are a helpful AI assistant.',
                model: selectedModel.value,
                temperature: 0.7,
                isPublic: false,
                tags: [],
            })

            const agent = agentRes.data.data.agent
            const { data } = await chatAPI.createChat({
                name: 'New Chat',
                isGroup: false,
                participants: [{ id: agent._id, type: 'Agent' }],
            })
            onCreated?.(data.data.chat)
            onClose()
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to create chat')
        } finally {
            setLoading(false)
        }
    }

    const modal = (
        <div className="popup-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className="popup-panel w-full max-w-2xl surface-glass-strong animate-fade-up" onClick={(e) => e.stopPropagation()}>
                <div className="popup-header">
                    <div>
                        <p className="text-xs uppercase tracking-[0.15em] text-[var(--text-3)]">Create chat</p>
                        <h2 className="text-2xl font-semibold text-[var(--text-1)] mt-1">New AI Chat</h2>
                        <p className="text-sm text-[var(--text-3)] mt-1">Step {step} of 2</p>
                    </div>
                    <button onClick={onClose} className="popup-close">x</button>
                </div>

                <div className="popup-body max-h-[65vh]">
                    {error && (
                        <div className="bg-white/6 border border-white/20 text-[var(--text-2)] rounded-xl p-3 mb-4 text-sm">{error}</div>
                    )}

                    {step === 1 && (
                        <div>
                            <p className="text-sm text-[var(--text-2)] mb-4">Choose the model for this 1-on-1 chat.</p>
                            <div className="grid sm:grid-cols-2 gap-3">
                                {API_MODELS.map((model) => {
                                    const selected = selectedModel?.value === model.value
                                    return (
                                        <button
                                            key={model.value}
                                            type="button"
                                            onClick={() => handleSelectModel(model)}
                                            className={`text-left rounded-2xl p-4 border transition ${selected ? 'border-white/70 bg-white/12' : 'border-white/12 bg-white/[0.03] hover:bg-white/[0.08]'}`}
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div>
                                                    <p className="text-sm font-semibold text-[var(--text-1)]">{model.label}</p>
                                                    <p className="text-xs text-[var(--text-3)] mt-1">{model.note}</p>
                                                </div>
                                                <span className={`w-5 h-5 rounded-full border flex items-center justify-center ${selected ? 'border-white bg-white' : 'border-white/40'}`}>
                                                    {selected && <span className="w-2 h-2 rounded-full bg-black" />}
                                                </span>
                                            </div>
                                            <p className="text-[11px] text-[var(--text-3)] mt-3 truncate">{model.value}</p>
                                        </button>
                                    )
                                })}
                            </div>
                        </div>
                    )}

                    {step === 2 && selectedModel && (
                        <div className="space-y-4">
                            <div className="rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 text-sm text-[var(--text-2)]">
                                Selected model: <span className="text-[var(--text-1)] font-medium">{selectedModel.label}</span>
                            </div>

                            <div>
                                <label className="block text-xs uppercase tracking-[0.12em] text-[var(--text-3)] mb-2">Agent Name *</label>
                                <input
                                    type="text"
                                    value={config.name}
                                    onChange={(e) => setConfig((c) => ({ ...c, name: e.target.value }))}
                                    className="input-shell"
                                    placeholder="Research Assistant"
                                />
                            </div>
                            <div className="grid sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs uppercase tracking-[0.12em] text-[var(--text-3)] mb-2">Role</label>
                                    <input
                                        type="text"
                                        value={config.role}
                                        onChange={(e) => setConfig((c) => ({ ...c, role: e.target.value }))}
                                        className="input-shell"
                                        placeholder="assistant"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs uppercase tracking-[0.12em] text-[var(--text-3)] mb-2">Responsibilities</label>
                                    <input
                                        type="text"
                                        value={config.responsibilities}
                                        onChange={(e) => setConfig((c) => ({ ...c, responsibilities: e.target.value }))}
                                        className="input-shell"
                                        placeholder="analysis, summarization"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs uppercase tracking-[0.12em] text-[var(--text-3)] mb-2">System Prompt</label>
                                <textarea
                                    value={config.systemPrompt}
                                    onChange={(e) => setConfig((c) => ({ ...c, systemPrompt: e.target.value }))}
                                    rows={4}
                                    className="input-shell resize-none"
                                    placeholder="Define how this agent should behave"
                                />
                            </div>
                        </div>
                    )}
                </div>

                <div className="popup-footer">
                    {step === 2 ? (
                        <button type="button" onClick={() => setStep(1)} className="btn-secondary px-6 py-2.5 rounded-full text-sm font-medium">
                            Back
                        </button>
                    ) : (
                        <button type="button" onClick={onClose} className="btn-secondary px-6 py-2.5 rounded-full text-sm font-medium">
                            Cancel
                        </button>
                    )}

                    <div className="ml-auto">
                        {step === 1 ? (
                            <button
                                type="button"
                                onClick={() => selectedModel ? (setError(''), setStep(2)) : setError('Please select a model')}
                                disabled={!selectedModel}
                                className="btn-primary px-8 py-2.5 rounded-full text-sm font-semibold disabled:opacity-50"
                            >
                                Continue
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={handleCreate}
                                disabled={loading}
                                className="btn-primary px-8 py-2.5 rounded-full text-sm font-semibold disabled:opacity-60"
                            >
                                {loading ? 'Creating...' : 'Start Chat'}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )

    return typeof document !== 'undefined' ? createPortal(modal, document.body) : null
}

export default CreateChatModal
