import { useState } from 'react'
import HealthScoreCard from './HealthScoreCard'
import KeyInsights from './KeyInsights'
import PhaseGantt from './PhaseGantt'
import CommitVelocityChart from './CommitVelocityChart'
import TypeDistributionChart from './TypeDistributionChart'
import ContributorActivityChart from './ContributorActivityChart'
import ComplexityTrendChart from './ComplexityTrendChart'
import HotspotBubbleChart from './HotspotBubbleChart'
import ContributionHeatmap from './ContributionHeatmap'

function AnimatedStat({ label, value, color = '#58a6ff' }) {
  return (
    <div className="card" style={{ textAlign: 'center', padding: '1.25rem' }}>
      <div style={{ color, fontSize: '2rem', fontWeight: 700,
        fontFamily: 'monospace', lineHeight: 1 }}>
        {value ?? '–'}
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

      {/* Health score + Key insights — full width */}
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