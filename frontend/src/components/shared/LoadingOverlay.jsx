// frontend/src/components/shared/LoadingOverlay.jsx
// Full-page loading overlay with progress steps shown during analysis

export default function LoadingOverlay({ stage = 'ingesting', repoName = '' }) {
  const stages = [
    { key: 'cloning',   label: 'Cloning repository',        icon: '📥' },
    { key: 'ingesting', label: 'Extracting commit history',  icon: '🔍' },
    { key: 'analyzing', label: 'Running 9 analysis engines', icon: '⚙️' },
    { key: 'narrative', label: 'Generating AI narrative',    icon: '✍️' },
  ]
  const currentIdx = stages.findIndex(s => s.key === stage)

  return (
    <div className="page-enter" style={{
      minHeight: '100vh', background: '#0d1117',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '2rem',
    }}>
      {/* Animated orb */}
      <div style={{
        width: 80, height: 80, borderRadius: '50%',
        background: 'radial-gradient(circle at 35% 35%, #58a6ff33, #0d1117)',
        border: '2px solid #58a6ff44',
        marginBottom: '2rem',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '2rem',
        boxShadow: '0 0 40px #58a6ff22',
        animation: 'pulse 2s ease-in-out infinite',
      }}>
        {stages[currentIdx]?.icon || '⚡'}
      </div>

      <div style={{ color: '#e6edf3', fontSize: '1.1rem', fontWeight: 600, marginBottom: '0.5rem' }}>
        Analyzing {repoName || 'repository'}
      </div>
      <div style={{ color: '#8b949e', fontSize: '0.85rem', marginBottom: '2.5rem' }}>
        {stages[currentIdx]?.label}...
      </div>

      {/* Progress steps */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', width: '100%', maxWidth: '280px' }}>
        {stages.map((s, i) => {
          const done    = i < currentIdx
          const active  = i === currentIdx
          const pending = i > currentIdx
          return (
            <div key={s.key} style={{
              display: 'flex', alignItems: 'center', gap: '0.75rem',
              padding: '0.5rem 0.75rem', borderRadius: '8px',
              background: active ? '#1f2d3d' : 'transparent',
              border: `1px solid ${active ? '#1f4a7a' : 'transparent'}`,
              transition: 'all 0.3s ease',
            }}>
              <div style={{
                width: 20, height: 20, borderRadius: '50%', flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '0.7rem', fontWeight: 700,
                background: done ? '#3fb950' : active ? '#58a6ff' : '#21262d',
                color: done || active ? '#fff' : '#484f58',
              }}>
                {done ? '✓' : active ? <span className="spinner" style={{ width: 10, height: 10, borderWidth: 1.5 }} /> : i + 1}
              </div>
              <span style={{
                fontSize: '0.8rem',
                color: done ? '#3fb950' : active ? '#e6edf3' : '#484f58',
                fontWeight: active ? 500 : 400,
              }}>
                {s.label}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}