import { formatDate } from '../../utils/dateUtils'

function Avatar({ name }) {
  const initials = name?.split(' ').map(n => n[0]).join('').slice(0,2).toUpperCase()
  const hue = name?.charCodeAt(0) * 15 % 360 || 200
  return (
    <div style={{
      width:'3rem', height:'3rem', borderRadius:'50%',
      background:`hsl(${hue}, 60%, 35%)`,
      display:'flex', alignItems:'center', justifyContent:'center',
      color:'#fff', fontWeight:700, fontSize:'1rem', flexShrink:0,
      fontFamily:'monospace',
    }}>
      {initials}
    </div>
  )
}

export default function ContributorCard({ contributor }) {
  const c = contributor
  return (
    <div className="card" style={{display:'flex', flexDirection:'column', gap:'0.75rem'}}>
      {/* Header */}
      <div style={{display:'flex', gap:'1rem', alignItems:'center'}}>
        <Avatar name={c.name} />
        <div style={{flex:1, minWidth:0}}>
          <div style={{color:'#e6edf3', fontWeight:600, fontSize:'0.95rem',
            display:'flex', alignItems:'center', gap:'0.5rem', flexWrap:'wrap'}}>
            {c.name}
            {c.is_core_maintainer && (
              <span style={{
                background:'#1a3a1a', color:'#3fb950', fontSize:'0.7rem',
                padding:'0.1rem 0.5rem', borderRadius:'20px', border:'1px solid #3fb950'
              }}>Core Maintainer</span>
            )}
            {c.bus_factor_risk && (
              <span style={{
                background:'#2d1b00', color:'#f0883e', fontSize:'0.7rem',
                padding:'0.1rem 0.5rem', borderRadius:'20px', border:'1px solid #f0883e'
              }}>⚠️ Bus Risk</span>
            )}
          </div>
          <div style={{color:'#8b949e', fontSize:'0.8rem', fontFamily:'monospace'}}>{c.email}</div>
        </div>
      </div>

      {/* Stats */}
      <div style={{display:'grid', gridTemplateColumns:'repeat(3, 1fr)', gap:'0.5rem'}}>
        {[
          { label:'Commits', value: c.commit_count },
          { label:'Added',   value: `+${c.insertions?.toLocaleString()}` },
          { label:'Deleted', value: `-${c.deletions?.toLocaleString()}` },
        ].map(s => (
          <div key={s.label} style={{
            background:'#21262d', borderRadius:'6px', padding:'0.5rem',
            textAlign:'center'
          }}>
            <div style={{color:'#58a6ff', fontWeight:700, fontFamily:'monospace', fontSize:'0.9rem'}}>
              {s.value}
            </div>
            <div style={{color:'#484f58', fontSize:'0.7rem'}}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Owned dirs */}
      {c.primary_directories?.length > 0 && (
        <div>
          <p style={{color:'#484f58', fontSize:'0.75rem', margin:'0 0 0.4rem'}}>Owns</p>
          <div style={{display:'flex', flexWrap:'wrap', gap:'0.4rem'}}>
            {c.primary_directories.map(dir => (
              <span key={dir} style={{
                background:'#21262d', color:'#8b949e', fontSize:'0.75rem',
                padding:'0.2rem 0.6rem', borderRadius:'4px', fontFamily:'monospace'
              }}>{dir}/</span>
            ))}
          </div>
        </div>
      )}

      {/* Date range */}
      <div style={{color:'#484f58', fontSize:'0.75rem', borderTop:'1px solid #21262d', paddingTop:'0.5rem'}}>
        {formatDate(c.first_commit)} → {formatDate(c.last_commit)}
      </div>
    </div>
  )
}