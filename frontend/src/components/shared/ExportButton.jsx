import useExport from '../../hooks/useExport'

export default function ExportButton() {
  const { exportMarkdown, hasNarrative } = useExport()

  if (!hasNarrative) return null

  return (
    <button
      onClick={exportMarkdown}
      style={{
        background: '#21262d',
        border: '1px solid #30363d',
        color: '#8b949e',
        padding: '0.5rem 1rem',
        borderRadius: '6px',
        cursor: 'pointer',
        fontSize: '0.85rem',
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        transition: 'all 0.2s',
      }}
      onMouseEnter={e => {
        e.currentTarget.style.borderColor = '#58a6ff'
        e.currentTarget.style.color = '#58a6ff'
      }}
      onMouseLeave={e => {
        e.currentTarget.style.borderColor = '#30363d'
        e.currentTarget.style.color = '#8b949e'
      }}
    >
      ↓ Export Markdown
    </button>
  )
}