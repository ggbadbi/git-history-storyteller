// frontend/src/components/shared/EmptyState.jsx
// Reusable empty state component for all tabs

export default function EmptyState({ icon = '📭', title, description, action }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">{icon}</div>
      {title && <div className="empty-state-title">{title}</div>}
      {description && <div className="empty-state-desc">{description}</div>}
      {action && (
        <button
          onClick={action.onClick}
          className="btn-lift"
          style={{
            marginTop: '1.5rem',
            background: '#1f2d3d',
            border: '1px solid #1f4a7a',
            color: '#58a6ff',
            padding: '0.5rem 1.25rem',
            borderRadius: '8px',
            cursor: 'pointer',
            fontSize: '0.85rem',
            fontWeight: 500,
          }}
        >
          {action.label}
        </button>
      )}
    </div>
  )
}