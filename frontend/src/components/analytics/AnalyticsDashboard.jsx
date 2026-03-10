import CommitVelocityChart from './CommitVelocityChart'
import TypeDistributionChart from './TypeDistributionChart'
import ContributorActivityChart from './ContributorActivityChart'
import ComplexityTrendChart from './ComplexityTrendChart'
import HotspotBubbleChart from './HotspotBubbleChart'
import ContributionHeatmap from './ContributionHeatmap'

export default function AnalyticsDashboard({ analysisData }) {
  if (!analysisData) return null

  const stats = [
    { label: 'Total Commits',  value: analysisData.total_commits },
    { label: 'Contributors',   value: analysisData.contributors?.length },
    { label: 'Phases',         value: analysisData.phases?.length },
    { label: 'Milestones',     value: analysisData.milestones?.length },
  ]

  return (
    <div style={{padding:'1.5rem', maxWidth:'1200px', margin:'0 auto'}}>

      {/* Stats row */}
      <div style={{
        display:'grid',
        gridTemplateColumns:'repeat(auto-fit, minmax(140px, 1fr))',
        gap:'1rem', marginBottom:'1.5rem'
      }}>
        {stats.map(s => (
          <div key={s.label} className="card" style={{textAlign:'center', padding:'1rem'}}>
            <div style={{color:'#58a6ff', fontSize:'1.75rem', fontWeight:700, fontFamily:'monospace'}}>
              {s.value ?? '–'}
            </div>
            <div style={{color:'#8b949e', fontSize:'0.8rem', marginTop:'0.25rem'}}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Charts grid */}
      <div style={{
        display:'grid',
        gridTemplateColumns:'repeat(auto-fit, minmax(400px, 1fr))',
        gap:'1rem', marginBottom:'1rem'
      }}>
        <CommitVelocityChart weeklyActivity={analysisData.weekly_activity} />
        <TypeDistributionChart typeDistribution={analysisData.type_distribution} />
        <ContributorActivityChart weeklyActivity={analysisData.weekly_activity} />
        <ComplexityTrendChart complexityTrend={analysisData.complexity_trend} />
      </div>

      <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(400px, 1fr))', gap:'1rem'}}>
        <HotspotBubbleChart hotspots={analysisData.hotspots} />
        <ContributionHeatmap weeklyActivity={analysisData.weekly_activity} />
      </div>
    </div>
  )
}