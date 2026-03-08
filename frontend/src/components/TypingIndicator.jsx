const TypingIndicator = ({ typers = {} }) => {
    const names = Object.values(typers).map((t) => t.name || 'Someone')
    if (names.length === 0) return null

    const label =
        names.length === 1
            ? `${names[0]} is typing`
            : names.length === 2
                ? `${names[0]} & ${names[1]} are typing`
                : `${names[0]} and ${names.length - 1} others are typing`

    return (
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, padding: '4px 16px' }}>
            <div style={{ width: 28 }}>
                <div
                    style={{
                        width: 28,
                        height: 28,
                        borderRadius: '50%',
                        background: 'linear-gradient(145deg, #f2f2f2, #b9b9b9)',
                        border: '1px solid rgba(255,255,255,0.25)',
                    }}
                />
            </div>
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    background: 'rgba(255,255,255,0.07)',
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: '4px 16px 16px 16px',
                    padding: '10px 14px',
                }}
            >
                <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                    <span className="typing-dot" style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--text-2)', display: 'block' }} />
                    <span className="typing-dot" style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--text-2)', display: 'block' }} />
                    <span className="typing-dot" style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--text-2)', display: 'block' }} />
                </div>
                <span style={{ fontSize: 12, color: 'var(--text-3)' }}>{label}</span>
            </div>
        </div>
    )
}

export default TypingIndicator
