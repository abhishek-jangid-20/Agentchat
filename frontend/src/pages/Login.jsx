import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authAPI } from '../api/api'
import { useAuth } from '../context/AuthContext'

const Login = () => {
    const navigate = useNavigate()
    const { login } = useAuth()
    const [form, setForm] = useState({ email: '', password: '' })
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    const handleChange = (e) => {
        setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        setLoading(true)
        try {
            const { data } = await authAPI.login(form)
            login(data.data.user, data.data.token)
            navigate('/dashboard')
        } catch (err) {
            setError(err.response?.data?.message || 'Login failed')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen px-4 py-8 md:py-10 relative overflow-hidden flex items-center justify-center">
            <div className="orb" style={{ width: 560, height: 560, background: 'radial-gradient(circle, rgba(255,255,255,0.16) 0%, transparent 68%)', left: '8%', top: '12%' }} />
            <div className="orb" style={{ width: 430, height: 430, background: 'radial-gradient(circle, rgba(255,255,255,0.08) 0%, transparent 70%)', right: '8%', bottom: '4%' }} />

            <div className="relative z-10 auth-shell">
                <div className="auth-card surface-glass animate-fade-up">
                    <div className="auth-panel">
                        <section className="hidden lg:block auth-side border-r border-white/10 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.16),transparent_45%)]">
                            <div className="auth-side-copy">
                                <div>
                                    <p className="text-xs uppercase tracking-[0.18em] text-[var(--text-3)]">AgentChat</p>
                                    <h2 className="mt-4 text-4xl font-semibold leading-tight text-[var(--text-1)] max-w-[11ch]">
                                        Continue your galaxy workspace.
                                    </h2>
                                    <p className="mt-4 text-sm text-[var(--text-2)] max-w-sm">
                                        Pick up where you left off with all your chats, agents, and context in one place.
                                    </p>
                                </div>
                                <div className="auth-feature-list text-sm text-[var(--text-2)]">
                                    <div className="auth-feature">Real-time multi-agent conversations</div>
                                    <div className="auth-feature">Minimal black and white glass interface</div>
                                </div>
                            </div>
                        </section>

                        <section className="auth-form-panel overflow-y-auto">
                            <div className="auth-form-wrap">
                                <Link to="/" className="inline-block text-sm text-[var(--text-3)] hover:text-[var(--text-1)] mb-6 transition">
                                    {'<-'} Back to landing
                                </Link>

                                <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-1)]">Sign in</h1>
                                <p className="text-[var(--text-3)] mt-2 mb-6">Access your account to continue.</p>

                                {error && (
                                    <div className="bg-white/6 border border-white/20 text-[var(--text-2)] rounded-xl p-3 mb-4 text-sm">
                                        {error}
                                    </div>
                                )}

                                <form onSubmit={handleSubmit} className="auth-form-stack">
                                    <div className="auth-field">
                                        <label className="block text-xs uppercase tracking-[0.12em] text-[var(--text-3)] mb-2">Email</label>
                                        <input
                                            type="email"
                                            name="email"
                                            value={form.email}
                                            onChange={handleChange}
                                            required
                                            className="input-shell"
                                            placeholder="you@example.com"
                                        />
                                    </div>

                                    <div className="auth-field">
                                        <label className="block text-xs uppercase tracking-[0.12em] text-[var(--text-3)] mb-2">Password</label>
                                        <input
                                            type="password"
                                            name="password"
                                            value={form.password}
                                            onChange={handleChange}
                                            required
                                            className="input-shell"
                                            placeholder="Enter your password"
                                        />
                                    </div>

                                    <button type="submit" disabled={loading} className="btn-primary w-full py-3 rounded-full font-semibold disabled:opacity-60">
                                        {loading ? 'Signing in...' : 'Sign in'}
                                    </button>
                                </form>

                                <p className="mt-6 text-center text-sm text-[var(--text-3)]">
                                    Need an account?{' '}
                                    <Link to="/register" className="text-[var(--text-1)] hover:underline">
                                        Register
                                    </Link>
                                </p>
                            </div>
                        </section>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default Login
