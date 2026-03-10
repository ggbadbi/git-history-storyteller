import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { formatMonth } from '../../utils/dateUtils'

export default function ComplexityTrendChart({ complexityTrend }) {
  if (!complexityTrend?.length) return null

  const data = complexityTrend
    .filter(d => d.avg_complexity > 0)
    .map(d => ({ week: formatMonth(d.week), complexity: d.avg_complexity }))

  if (!data.length) return null

  return (
    <div className="card">
      <h3 style={{color:'#e6edf3', marginBottom:'1rem', fontSize:'1rem'}}>Complexity Trend</h3>
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#21262d" />
          <XAxis dataKey="week" stroke="#484f58" tick={{fontSize:11}} interval="preserveStartEnd" />
          <YAxis stroke="#484f58" tick={{fontSize:11}} />
          <Tooltip contentStyle={{background:'#161b22', border:'1px solid #30363d', borderRadius:'6px'}} />
          <Line type="monotone" dataKey="complexity" stroke="#f0883e" dot={false} strokeWidth={2} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}