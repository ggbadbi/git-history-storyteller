const TABS = [
  { id: 'story',        label: '📖 The Story' },
  { id: 'timeline',     label: '🗓️ Timeline' },
  { id: 'analytics',    label: '📊 Analytics' },
  { id: 'contributors', label: '👥 Contributors' },
]

export default function TabBar({ activeTab, onTabChange }) {
  return (
    <div style={{
      display: 'flex',
      borderBottom: '1px solid #30363d',
      background: '#161b22',
      padding: '0 1.5rem',
      overflowX: 'auto',
    }}>
      {TABS.map(tab => (
        <button
          key={tab.id}
          onClick={() => onTabChange(tab.id)}
          style={{
            background: 'none',
            border: 'none',
            borderBottom: activeTab === tab.id
              ? '2px solid #58a6ff'
              : '2px solid transparent',
            color: activeTab === tab.id ? '#e6edf3' : '#8b949e',
            padding: '1rem 1.25rem',
            cursor: 'pointer',
            fontSize: '0.9rem',
            fontWeight: activeTab === tab.id ? 600 : 400,
            whiteSpace: 'nowrap',
            transition: 'all 0.2s',
          }}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}