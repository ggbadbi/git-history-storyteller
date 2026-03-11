import { useMemo } from 'react'

function generateInsights(analysisData) {
  const insights = []
  const contributors = analysisData.contributors || []
  const total = analysisData.total_commits || 1
  const typeDist = analysisData.type_distribution || {}
  const hotspots = analysisData.hotspots || []
  const milestones = analysisData.milestones || []
  const phases = analysisData.phases || []
  const weekly = analysisData.weekly_activity || []

  // Bus factor
  const top = contributors[0]
  if (top) {
    const pct = Math.round((top.commit_count / total) * 100)
    if (pct > 70) {
      insights.push({ icon: '⚠️', color: '#f85149', bg: '#2d1115',
        text: `Bus factor risk: ${top.name} owns ${pct}% of all commits` })
    }
  }

  // Peak velocity
  if (weekly.length > 0) {
    const peak = weekly.reduce((a, b) => a.commit_count > b.commit_count ? a : b)
    const peakDate = new Date(peak.week_start).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    insights.push({ icon: '🚀', color: '#58a6ff', bg: '#0d1f33',
      text: `Peak velocity in ${peakDate} — ${peak.commit_count} commits in one week` })
  }

  // Most refactored file
  if (hotspots.length > 0) {
    const h = hotspots[0]
    insights.push({ icon: '🔥', color: '#f0883e', bg: '#2d1b00',
      text: `${h.filename.split('/').pop()} changed ${h.change_frequency}× — highest churn file` })
  }

  // Test ratio
  const testPct = Math.round(((typeDist.test || 0) / total) * 100)
  if (testPct > 10) {
    insights.push({ icon: '✅', color: '#3fb950', bg: '#0d2a14',
      text: `${testPct}% of commits are tests — strong quality culture` })
  } else {
    insights.push({ icon: '🧪', color: '#8b949e', bg: '#1c1c1c',
      text: `Only ${testPct}% test commits — consider improving test coverage` })
  }

  // Longest phase
  if (phases.length > 0) {
    const longest = phases.reduce((a, b) => (a.duration_days || 0) > (b.duration_days || 0) ? a : b)
    insights.push({ icon: '📅', color: '#bc8cff', bg: '#1a1033',
      text: `Longest phase: "${longest.name}" spanning ${longest.duration_days} days` })
  }

  // Contributor count
  if (contributors.length >= 5) {
    insights.push({ icon: '👥', color: '#3fb950', bg: '#0d2a14',
      text: `${contributors.length} contributors — healthy collaboration` })
  }

  return insights.slice(0, 4)
}

export default function KeyInsights({ analysisData }) {
  const insights = useMemo(() => generateInsights(analysisData), [analysisData])

  if (!insights.length) return null

  return (
    <div style={{ gridColumn: '1 / -1' }}>
      <h3 style={{ color: '#8b949e', fontSize: '0.75rem', textTransform: 'uppercase',
        letterSpacing: '0.1em', marginBottom: '0.75rem' }}>
        Key Insights
      </h3>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: '0.75rem',
      }}>
        {insights.map((ins, i) => (
          <div key={i} style={{
            background: ins.bg,
            border: `1px solid ${ins.color}33`,
            borderRadius: '8px',
            padding: '0.875rem 1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
          }}>
            <span style={{ fontSize: '1.25rem', flexShrink: 0 }}>{ins.icon}</span>
            <span style={{ color: '#c9d1d9', fontSize: '0.85rem', lineHeight: 1.4 }}>
              {ins.text}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}