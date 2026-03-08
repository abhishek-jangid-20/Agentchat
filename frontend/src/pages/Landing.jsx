import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './Landing.css'

const stars = Array.from({ length: 80 })

const Landing = () => {
    const { user, loading } = useAuth()

    if (loading) return null
    if (user) return <Navigate to="/dashboard" replace />

    return (
        <div className="landing-page">
            <div className="landing-bg" aria-hidden="true">
                <div className="landing-nebula landing-nebula-a" />
                <div className="landing-nebula landing-nebula-b" />
                <div className="landing-nebula landing-nebula-c" />
                <div className="landing-grid" />
                <div className="landing-stars">
                    {stars.map((_, idx) => (
                        <span
                            key={idx}
                            className="landing-star"
                            style={{
                                left: `${(idx * 37) % 100}%`,
                                top: `${(idx * 53) % 100}%`,
                                animationDelay: `${(idx % 10) * 0.35}s`,
                                animationDuration: `${3 + (idx % 4)}s`,
                            }}
                        />
                    ))}
                </div>
            </div>

            <header className="landing-header fade-slide" style={{ animationDelay: '0.05s' }}>
                <p className="landing-logo">AgentChat</p>
                <nav className="landing-nav" aria-label="Authentication">
                    <Link to="/login" className="link-ghost">Sign in</Link>
                    <Link to="/register" className="link-solid">Get started</Link>
                </nav>
            </header>

            <main className="landing-main">
                <section className="landing-hero fade-slide" style={{ animationDelay: '0.12s' }}>
                    <p className="landing-kicker">Orbit your conversations</p>
                    <h1>
                        A space for humans and AI
                        <span> to think together.</span>
                    </h1>
                    <p className="landing-subtitle">
                        Start one direct chat or launch a team of specialized agents. Keep every answer, decision,
                        and idea in one calm, connected workspace.
                    </p>
                    <div className="landing-actions">
                        <Link to="/register" className="link-solid">Create account</Link>
                        <Link to="/login" className="link-outline">Sign in</Link>
                    </div>
                </section>

                <section className="story-card fade-slide" style={{ animationDelay: '0.2s' }}>
                    <h2>Short story</h2>
                    <p>
                        AgentChat started with a simple problem: brilliant ideas disappear between tabs, threads, and
                        half-finished notes. So we built a single place where your prompts, AI teammates, and project
                        context stay aligned from first question to final decision.
                    </p>
                </section>
            </main>

            <footer className="landing-footer fade-slide" style={{ animationDelay: '0.28s' }}>
                <p>AgentChat</p>
                <p>Minimal AI collaboration</p>
            </footer>
        </div>
    )
}

export default Landing
