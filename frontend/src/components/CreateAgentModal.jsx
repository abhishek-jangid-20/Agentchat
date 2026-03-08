import { useState } from 'react'
import { agentAPI, chatAPI } from '../api/api'

const MODELS = [
    { value: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B' },
    { value: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B Instant' },
    { value: 'mixtral-8x7b-32768', label: 'Mixtral 8x7B' },
    { value: 'gemma2-9b-it', label: 'Gemma 2 9B' },
    { value: 'gpt-4o', label: 'GPT-4o (OpenAI key required)' },
    { value: 'gpt-4o-mini', label: 'GPT-4o Mini (OpenAI key required)' },
]

const Field = ({ label, children }) => (
    <div>
        <label className="block text-xs uppercase tracking-[0.12em] text-[var(--text-3)] mb-2">{label}</label>
        {children}
    </div>
)

const CreateAgentModal = ({ onClose, onCreated, chatId }) => {
    const [step, setStep] = useState(1)
    const [form, setForm] = useState({
        name: '',
        role: 'assistant',
        description: '',
        systemPrompt: 'You are a helpful AI assistant.',
        model: 'llama-3.3-70b-versatile',
        temperature: 0.7,
        isPublic: false,
        tags: '',
    })
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    const set = (k) => (e) => {
        const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value
        setForm((p) => ({ ...p, [k]: v }))
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        setLoading(true)
        try {
            const payload = {
                ...form,
                tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
                temperature: Number(form.temperature),
            }
            const { data } = await agentAPI.createAgent(payload)
            const agent = data.data.agent

            if (chatId) {
                await chatAPI.addParticipant({ chatId, participantId: agent._id, participantType: 'Agent' })
            }

            onCreated?.(agent)
            onClose()
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to create agent')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="popup-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className="popup-panel w-full max-w-lg surface-glass-strong flex flex-col animate-fade-up" onClick={(e) => e.stopPropagation()}>
                <div className="popup-header shrink-0">
                    <div>
                        <h2 className="text-lg font-semibold text-[var(--text-1)]">Create Agent</h2>
                        <p className="text-xs text-[var(--text-3)] mt-0.5">Step {step} of 2</p>
                    </div>
                    <button onClick={onClose} className="popup-close text-base">x</button>
                </div>

                <div className="flex px-6 pt-4 gap-2 shrink-0">
                    {[1, 2].map((s) => (
                        <div key={s} className={`h-1 flex-1 rounded-full transition-colors ${s <= step ? 'bg-white' : 'bg-white/12'}`} />
                    ))}
                </div>

                <form onSubmit={handleSubmit} className="popup-body space-y-4 flex-1">
                    {error && (
                        <div className="bg-white/6 border border-white/20 text-[var(--text-2)] rounded-xl p-3 text-sm">{error}</div>
                    )}

                    {step === 1 && (
                        <>
                            <Field label="Agent Name *">
                                <input type="text" value={form.name} onChange={set('name')} required className="input-shell" placeholder="Research Assistant" />
                            </Field>
                            <Field label="Role">
                                <input type="text" value={form.role} onChange={set('role')} className="input-shell" placeholder="assistant, analyst" />
                            </Field>
                            <Field label="Description">
                                <input type="text" value={form.description} onChange={set('description')} className="input-shell" placeholder="Short description" />
                            </Field>
                            <Field label="Tags (comma separated)">
                                <input type="text" value={form.tags} onChange={set('tags')} className="input-shell" placeholder="coding, research" />
                            </Field>
                            <label className="flex items-center gap-2.5 cursor-pointer">
                                <input type="checkbox" checked={form.isPublic} onChange={set('isPublic')} className="accent-white w-4 h-4" />
                                <span className="text-sm text-[var(--text-2)]">Make this agent public</span>
                            </label>
                        </>
                    )}

                    {step === 2 && (
                        <>
                            <Field label="System Prompt *">
                                <textarea
                                    value={form.systemPrompt}
                                    onChange={set('systemPrompt')}
                                    required
                                    rows={6}
                                    className="input-shell resize-none"
                                    placeholder="Describe how the agent should behave"
                                />
                            </Field>
                            <Field label="Model">
                                <select value={form.model} onChange={set('model')} className="input-shell">
                                    {MODELS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                                </select>
                            </Field>
                            <Field label={`Temperature: ${form.temperature}`}>
                                <input
                                    type="range"
                                    min={0}
                                    max={2}
                                    step={0.1}
                                    value={form.temperature}
                                    onChange={set('temperature')}
                                    className="w-full accent-white"
                                />
                                <div className="flex justify-between text-[11px] text-[var(--text-3)] mt-1">
                                    <span>Precise</span><span>Balanced</span><span>Creative</span>
                                </div>
                            </Field>
                        </>
                    )}
                </form>

                <div className="popup-footer shrink-0">
                    {step > 1 && (
                        <button type="button" onClick={() => setStep(1)} className="btn-secondary flex-1 py-2.5 rounded-full text-sm font-medium">
                            Back
                        </button>
                    )}
                    {step === 1 ? (
                        <button
                            type="button"
                            onClick={() => {
                                if (!form.name.trim()) {
                                    setError('Agent name is required')
                                    return
                                }
                                setError('')
                                setStep(2)
                            }}
                            className="btn-primary flex-1 py-2.5 rounded-full text-sm font-medium"
                        >
                            Next
                        </button>
                    ) : (
                        <button
                            type="submit"
                            disabled={loading}
                            className="btn-primary flex-1 py-2.5 rounded-full text-sm font-medium disabled:opacity-60"
                        >
                            {loading ? 'Creating...' : 'Create Agent'}
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}

export default CreateAgentModal
