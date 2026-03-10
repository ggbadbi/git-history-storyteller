import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { formatMonth } from '../../utils/dateUtils'

export default function CommitVelocityChart({ weeklyActivity }) {
  if (!weeklyActivity?.length) return <p style={{color:'#484f58'}}>No data</p>

  const data = weeklyActivity.map(w => ({
    week: formatMonth(w.week_start),
    commits: w.commit_count,
    contributors: w.contributors,
  }))

  return (
    <div className="card">
      <h3 style={{color:'#e6edf3', marginBottom:'1rem', fontSize:'1rem'}}>Commit Velocity</h3>
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#21262d" />
          <XAxis dataKey="week" stroke="#484f58" tick={{fontSize:11}} interval="preserveStartEnd" />
          <YAxis stroke="#484f58" tick={{fontSize:11}} />
          <Tooltip contentStyle={{background:'#161b22', border:'1px solid #30363d', borderRadius:'6px'}} />
          <Line type="monotone" dataKey="commits" stroke="#58a6ff" dot={false} strokeWidth={2} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}