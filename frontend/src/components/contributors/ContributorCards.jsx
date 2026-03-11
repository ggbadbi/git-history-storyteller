// frontend/src/components/contributors/ContributorCards.jsx — Stage 14 with empty state
import ContributorCard from './ContributorCard'
import BusFactorWarning from './BusFactorWarning'
import EmptyState from '../shared/EmptyState'

export default function ContributorCards({ contributors }) {
  if (!contributors?.length) {
    return (
      <EmptyState
        icon="👥"
        title="No contributor data"
        description="Contributor information could not be extracted from this repository."
      />
    )
  }

  return (
    <div className="page-enter" style={{ padding: '1.5rem', maxWidth: '1200px', margin: '0 auto' }}>
      <h2 style={{ color: '#e6edf3', fontFamily: 'Lora,serif', marginBottom: '0.25rem' }}>
        Contributors
      </h2>
      <p style={{ color: '#8b949e', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
        {contributors.length} contributor{contributors.length !== 1 ? 's' : ''} found
      </p>
      <BusFactorWarning contributors={contributors} />
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
        gap: '1rem',
      }}>
        {contributors.map((c, i) => (
          <div key={i} className="card-enter card-hover" style={{ animationDelay: `${i * 0.05}s` }}>
            <ContributorCard contributor={c} />
          </div>
        ))}
      </div>
    </div>
  )
}