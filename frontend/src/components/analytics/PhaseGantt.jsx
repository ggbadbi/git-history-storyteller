import { useMemo } from 'react'
import { COMMIT_TYPE_COLORS } from '../../utils/colorUtils'

export default function PhaseGantt({ phases }) {
  const { bars, totalDays } = useMemo(() => {
    if (!phases?.length) return { bars: [], totalDays: 1 }

    const start = new Date(phases[0].start_date)
    const end = new Date(phases[phases.length - 1].end_date)
    const total = Math.max(1, (end - start) / (1000 * 60 * 60 * 24))

    const bars = phases.map(p => {
      const pStart = new Date(p.start_date)
      const pEnd = new Date(p.end_date)
      const left = ((pStart - start) / (end - start)) * 100
      const width = Math.max(0.5, ((pEnd - pStart) / (end - start)) * 100)
      const type = typeof p.dominant_type === 'object' ? p.dominant_type?.value : p.dominant_type
      return { ...p, left, width, color: COMMIT_TYPE_COLORS[type] || '#58a6ff', type }
    })

    return { bars, totalDays: total }
  }, [phases])

  if (!bars.length) return null

  const startYear = new Date(phases[0].start_date).getFullYear()
  const endYear = new Date(phases[phases.length - 1].end_date).getFullYear()

  return (
    <div className="card" style={{ gridColumn: '1 / -1' }}>
      <h3 style={{ color: '#e6edf3', marginBottom: '1rem', fontSize: '1rem' }}>
        Development Phases — Gantt View
      </h3>

      {/* Year labels */}
      <div style={{ display: 'flex', justifyContent: 'space-between',
        color: '#484f58', fontSize: '0.7rem', marginBottom: '0.5rem' }}>
        <span>{startYear}</span>
        <span>{endYear}</span>
      </div>

      {/* Gantt bar */}
      <div style={{ position: 'relative', height: '2rem', background: '#0d1117',
        borderRadius: '4px', overflow: 'hidden', marginBottom: '0.75rem' }}>
        {bars.map((bar, i) => (
          <div
            key={i}
            title={`${bar.name}\n${bar.commit_count} commits · ${bar.duration_days} days`}
            style={{
              position: 'absolute',
              left: `${bar.left}%`,
              width: `${bar.width}%`,
              height: '100%',
              background: bar.color,
              opacity: 0.85,
              borderRight: '1px solid #0d1117',
              cursor: 'pointer',
              transition: 'opacity 0.2s',
            }}
            onMouseEnter={e => e.target.style.opacity = 1}
            onMouseLeave={e => e.target.style.opacity = 0.85}
          />
        ))}
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        {[...new Set(bars.map(b => b.type))].map(type => (
          <div key={type} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <div style={{ width: 10, height: 10, borderRadius: '2px',
              background: COMMIT_TYPE_COLORS[type] || '#58a6ff' }} />
            <span style={{ color: '#8b949e', fontSize: '0.75rem' }}>{type}</span>
          </div>
        ))}
      </div>
    </div>
  )
}