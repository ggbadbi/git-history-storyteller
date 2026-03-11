import { useEffect, useState, useRef } from 'react'
import HealthScoreCard from './HealthScoreCard'
import KeyInsights from './KeyInsights'
import PhaseGantt from './PhaseGantt'
import CommitVelocityChart from './CommitVelocityChart'
import TypeDistributionChart from './TypeDistributionChart'
import ContributorActivityChart from './ContributorActivityChart'
import ComplexityTrendChart from './ComplexityTrendChart'
import HotspotBubbleChart from './HotspotBubbleChart'
import ContributionHeatmap from './ContributionHeatmap'

function AnimatedCounter({ value, duration = 1000, color = '#58a6ff' }) {
  const [display, setDisplay] = useState(0)
  const hasRun = useRef(false)

  useEffect(() => {
    if (hasRun.current || !value) return
    hasRun.current = true

    const start = Date.now()
    const tick = () => {
      const progress = Math.min((Date.now() - start) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(Math.round(value * eased))
      if (progress < 1) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }, [value])

  return (
    <span style={{ color, fontFamily: 'monospace', fontWeight: 700 }}>
      {display.toLocaleString()}
    </span>
  )
}

function AnimatedStat({ label, value, color = '#58a6ff' }) {
  return (
    <div className="card" style={{ textAlign: 'center', padding: '1.25rem' }}>
      <div style={{ fontSize: '2rem', lineHeight: 1 }}>
        <AnimatedCounter value={value ?? 0} color={color} />
      </div>
      <div style={{ color: '#8b949e', fontSize: '0.8rem', marginTop: '0.4rem' }}>{label}</div>
    </div>
  )
}

export default function AnalyticsDashboard({ analysisData }) {
  if (!analysisData) return null

  return (
    <div style={{ padding: '1.5rem', maxWidth: '1200px', margin: '0 auto' }}>

      {/* Stats row */}
      <div style={{ display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
        gap: '1rem', marginBottom: '1.5rem' }}>
        <AnimatedStat label="Total Commits"  value={analysisData.total_commits} color="#58a6ff" />
        <AnimatedStat label="Contributors"   value={analysisData.contributors?.length} color="#bc8cff" />
        <AnimatedStat label="Phases"         value={analysisData.phases?.length} color="#f0883e" />
        <AnimatedStat label="Milestones"     value={analysisData.milestones?.length} color="#3fb950" />
        <AnimatedStat label="Hotspot Files"  value={analysisData.hotspots?.length} color="#f85149" />
      </div>

      {/* Health score + Key insights + Phase Gantt — full width */}
      <div style={{ display: 'grid', gap: '1rem', marginBottom: '1rem' }}>
        <HealthScoreCard analysisData={analysisData} />
        <KeyInsights analysisData={analysisData} />
        <PhaseGantt phases={analysisData.phases} />
      </div>

      {/* Charts grid */}
      <div style={{ display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))',
        gap: '1rem', marginBottom: '1rem' }}>
        <CommitVelocityChart weeklyActivity={analysisData.weekly_activity} />
        <TypeDistributionChart typeDistribution={analysisData.type_distribution} />
        <ContributorActivityChart weeklyActivity={analysisData.weekly_activity} />
        <ComplexityTrendChart complexityTrend={analysisData.complexity_trend} />
      </div>

      <div style={{ display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))',
        gap: '1rem' }}>
        <HotspotBubbleChart hotspots={analysisData.hotspots} />
        <ContributionHeatmap weeklyActivity={analysisData.weekly_activity} />
      </div>
    </div>
  )
}