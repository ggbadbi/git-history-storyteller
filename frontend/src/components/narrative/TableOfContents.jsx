export default function TableOfContents({ sections }) {
  if (!sections?.length) return null

  const scrollTo = (order) => {
    document.getElementById(`section-${order}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div style={{
      background: '#161b22',
      border: '1px solid #30363d',
      borderRadius: '8px',
      padding: '1rem',
      position: 'sticky',
      top: '120px',
    }}>
      <p style={{
        color: '#8b949e', fontSize: '0.75rem',
        textTransform: 'uppercase', letterSpacing: '0.1em',
        marginBottom: '0.75rem', margin: '0 0 0.75rem 0'
      }}>
        Contents
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
        {sections.map((s, i) => (
          <button key={i} onClick={() => scrollTo(s.order)} style={{
            background: 'none', border: 'none', textAlign: 'left',
            color: '#8b949e', fontSize: '0.8rem', cursor: 'pointer',
            padding: '0.25rem 0', lineHeight: 1.4,
            transition: 'color 0.2s',
          }}
            onMouseEnter={e => e.target.style.color = '#58a6ff'}
            onMouseLeave={e => e.target.style.color = '#8b949e'}
          >
            {s.title}
          </button>
        ))}
      </div>
    </div>
  )
}