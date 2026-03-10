import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { COMMIT_TYPE_COLORS } from '../../utils/colorUtils'

export default function TypeDistributionChart({ typeDistribution }) {
  if (!typeDistribution) return null

  const data = Object.entries(typeDistribution)
    .filter(([, v]) => v > 0)
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count)

  return (
    <div className="card">
      <h3 style={{color:'#e6edf3', marginBottom:'1rem', fontSize:'1rem'}}>Commit Types</h3>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={data} layout="vertical">
          <CartesianGrid strokeDasharray="3 3" stroke="#21262d" />
          <XAxis type="number" stroke="#484f58" tick={{fontSize:11}} />
          <YAxis dataKey="type" type="category" stroke="#484f58" tick={{fontSize:11}} width={70} />
          <Tooltip contentStyle={{background:'#161b22', border:'1px solid #30363d', borderRadius:'6px'}} />
          <Bar dataKey="count" radius={[0,4,4,0]}>
            {data.map((entry) => (
              <Cell key={entry.type} fill={COMMIT_TYPE_COLORS[entry.type] || '#58a6ff'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}