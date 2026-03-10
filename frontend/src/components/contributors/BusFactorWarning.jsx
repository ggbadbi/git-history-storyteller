export default function BusFactorWarning({ contributors }) {
  const risky = contributors?.filter(c => c.bus_factor_risk)
  if (!risky?.length) return null

  return (
    <div style={{
      background: '#2d1b00', border: '1px solid #f0883e',
      borderRadius: '8px', padding: '1rem', marginBottom: '1rem',
      display: 'flex', gap: '0.75rem', alignItems: 'flex-start'
    }}>
      <span style={{fontSize:'1.25rem'}}>⚠️</span>
      <div>
        <strong style={{color:'#f0883e', fontSize:'0.9rem'}}>Bus Factor Risk Detected</strong>
        <p style={{color:'#8b949e', fontSize:'0.85rem', margin:'0.25rem 0 0'}}>
          {risky.map(c => c.name).join(', ')} own{risky.length === 1 ? 's' : ''} a
          disproportionate share of the codebase. Project sustainability may depend on them.
        </p>
      </div>
    </div>
  )
}