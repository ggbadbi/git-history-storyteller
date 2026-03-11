// frontend/src/components/shared/TabBar.jsx — Stage 14 with animated underline
export default function TabBar({ activeTab, onTabChange }) {
  const tabs = [
    { id: 'story',        label: 'The Story',    icon: '📖' },
    { id: 'timeline',     label: 'Timeline',     icon: '📅' },
    { id: 'analytics',    label: 'Analytics',    icon: '📊' },
    { id: 'contributors', label: 'Contributors', icon: '👥' },
  ]

  return (
    <div style={{
      background: '#161b22',
      borderBottom: '1px solid #30363d',
      padding: '0 1.5rem',
      display: 'flex',
      gap: '0',
      overflowX: 'auto',
      scrollbarWidth: 'none',
    }}>
      {tabs.map(tab => (
        <button
          key={tab.id}
          onClick={() => onTabChange(tab.id)}
          className={`tab-item${activeTab === tab.id ? ' active' : ''}`}
          style={{
            background: 'none',
            border: 'none',
            color: activeTab === tab.id ? '#e6edf3' : '#8b949e',
            padding: '0.875rem 1rem',
            cursor: 'pointer',
            fontSize: '0.875rem',
            fontWeight: activeTab === tab.id ? 600 : 400,
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            whiteSpace: 'nowrap',
            transition: 'color 0.2s',
          }}
          onMouseEnter={e => { if (activeTab !== tab.id) e.currentTarget.style.color = '#c9d1d9' }}
          onMouseLeave={e => { if (activeTab !== tab.id) e.currentTarget.style.color = '#8b949e' }}
        >
          <span style={{ fontSize: '0.9rem' }}>{tab.icon}</span>
          <span className="hide-sm">{tab.label}</span>
        </button>
      ))}
    </div>
  )
}