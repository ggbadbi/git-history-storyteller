import ReactECharts from 'echarts-for-react'
import { formatDate } from '../../utils/dateUtils'

export default function ContributionHeatmap({ weeklyActivity }) {
  if (!weeklyActivity?.length) return null

  const data = weeklyActivity.map(w => [
    formatDate(w.week_start),
    w.commit_count
  ])

  const option = {
    backgroundColor: 'transparent',
    tooltip: { formatter: p => `${p.data[0]}: ${p.data[1]} commits` },
    visualMap: {
      min: 0,
      max: Math.max(...weeklyActivity.map(w => w.commit_count)),
      inRange: { color: ['#161b22', '#0e4429', '#006d32', '#26a641', '#39d353'] },
      show: false,
    },
    calendar: {
      range: [
        weeklyActivity[0]?.week_start?.slice(0,7),
        weeklyActivity[weeklyActivity.length-1]?.week_start?.slice(0,7),
      ],
      cellSize: ['auto', 13],
      itemStyle: { borderColor: '#0d1117', borderWidth: 2 },
      yearLabel: { color: '#8b949e' },
      monthLabel: { color: '#8b949e', fontSize: 10 },
      dayLabel: { color: '#484f58', fontSize: 10 },
    },
    series: [{
      type: 'heatmap',
      coordinateSystem: 'calendar',
      data,
    }]
  }

  return (
    <div className="card">
      <h3 style={{color:'#e6edf3', marginBottom:'1rem', fontSize:'1rem'}}>
        Contribution Heatmap
      </h3>
      <ReactECharts option={option} style={{height:'180px'}} />
    </div>
  )
}