import { useMemo } from 'react'
import { Tooltip, ResponsiveContainer } from 'recharts'
import { formatDate } from '../../utils/dateUtils'

const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

function getColor(count, max) {
  if (!count || count === 0) return '#161b22'
  const intensity = count / max
  if (intensity < 0.25) return '#0e4429'
  if (intensity < 0.5)  return '#006d32'
  if (intensity < 0.75) return '#26a641'
  return '#39d353'
}

export default function ContributionHeatmap({ weeklyActivity }) {
  const { grid, weeks, max } = useMemo(() => {
    if (!weeklyActivity?.length) return { grid: [], weeks: [], max: 1 }

    // Build a day-level map from weekly data
    const dayMap = {}
    weeklyActivity.forEach(w => {
      const start = new Date(w.week_start)
      // Distribute commits across the week evenly
      const perDay = Math.round(w.commit_count / 7)
      for (let i = 0; i < 7; i++) {
        const d = new Date(start)
        d.setDate(d.getDate() + i)
        const key = d.toISOString().slice(0, 10)
        dayMap[key] = (dayMap[key] || 0) + perDay
      }
    })

    const maxVal = Math.max(...Object.values(dayMap), 1)

    // Build grid: columns = weeks, rows = days (0=Sun..6=Sat)
    const startDate = new Date(weeklyActivity[0].week_start)
    const endDate = new Date(weeklyActivity[weeklyActivity.length - 1].week_start)
    endDate.setDate(endDate.getDate() + 6)

    // Align to Sunday
    const cur = new Date(startDate)
    cur.setDate(cur.getDate() - cur.getDay())

    const weeksArr = []
    const monthLabels = []
    let lastMonth = -1

    while (cur <= endDate) {
      const weekDays = []
      const month = cur.getMonth()
      monthLabels.push(month !== lastMonth
        ? cur.toLocaleDateString('en-US', { month: 'short' })
        : '')
      lastMonth = month

      for (let d = 0; d < 7; d++) {
        const key = cur.toISOString().slice(0, 10)
        weekDays.push({ date: key, count: dayMap[key] || 0 })
        cur.setDate(cur.getDate() + 1)
      }
      weeksArr.push(weekDays)
    }

    return { grid: weeksArr, weeks: monthLabels, max: maxVal }
  }, [weeklyActivity])

  if (!grid.length) return null

  const CELL = 11
  const GAP = 2

  return (
    <div className="card">
      <h3 style={{ color: '#e6edf3', marginBottom: '1rem', fontSize: '1rem' }}>
        Contribution Heatmap
      </h3>

      <div style={{ overflowX: 'auto' }}>
        <div style={{ display: 'flex', gap: '4px', marginBottom: '4px', paddingLeft: '20px' }}>
          {weeks.map((label, i) => (
            <div key={i} style={{
              width: CELL + GAP,
              fontSize: '9px',
              color: '#484f58',
              flexShrink: 0,
            }}>
              {label}
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '2px' }}>
          {/* Day labels */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: GAP, marginRight: '4px' }}>
            {DAYS.map((d, i) => (
              <div key={i} style={{
                height: CELL, fontSize: '9px', color: '#484f58',
                display: 'flex', alignItems: 'center', width: '12px'
              }}>
                {i % 2 === 1 ? d : ''}
              </div>
            ))}
          </div>

          {/* Grid */}
          {grid.map((week, wi) => (
            <div key={wi} style={{ display: 'flex', flexDirection: 'column', gap: GAP }}>
              {week.map((day, di) => (
                <div
                  key={di}
                  title={`${day.date}: ${day.count} commits`}
                  style={{
                    width: CELL, height: CELL,
                    borderRadius: '2px',
                    background: getColor(day.count, max),
                    cursor: day.count > 0 ? 'pointer' : 'default',
                    transition: 'transform 0.1s',
                  }}
                  onMouseEnter={e => e.target.style.transform = 'scale(1.4)'}
                  onMouseLeave={e => e.target.style.transform = 'scale(1)'}
                />
              ))}
            </div>
          ))}
        </div>

        {/* Legend */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: '4px',
          marginTop: '8px', justifyContent: 'flex-end'
        }}>
          <span style={{ color: '#484f58', fontSize: '10px' }}>Less</span>
          {['#161b22', '#0e4429', '#006d32', '#26a641', '#39d353'].map((c, i) => (
            <div key={i} style={{ width: 10, height: 10, borderRadius: '2px', background: c }} />
          ))}
          <span style={{ color: '#484f58', fontSize: '10px' }}>More</span>
        </div>
      </div>
    </div>
  )
}