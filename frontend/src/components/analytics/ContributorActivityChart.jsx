import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { formatMonth } from '../../utils/dateUtils'

export default function ContributorActivityChart({ weeklyActivity }) {
  if (!weeklyActivity?.length) return null

  const data = weeklyActivity.map(w => ({
    week: formatMonth(w.week_start),
    contributors: w.contributors,
    insertions: w.insertions,
  }))

  return (
    <div className="card">
      <h3 style={{color:'#e6edf3', marginBottom:'1rem', fontSize:'1rem'}}>Contributor Activity</h3>
      <ResponsiveContainer width="100%" height={200}>
        <AreaChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#21262d" />
          <XAxis dataKey="week" stroke="#484f58" tick={{fontSize:11}} interval="preserveStartEnd" />
          <YAxis stroke="#484f58" tick={{fontSize:11}} />
          <Tooltip contentStyle={{background:'#161b22', border:'1px solid #30363d', borderRadius:'6px'}} />
          <Area type="monotone" dataKey="contributors" stroke="#bc8cff" fill="#bc8cff22" strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}