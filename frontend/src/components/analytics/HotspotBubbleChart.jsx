export default function HotspotBubbleChart({ hotspots }) {
  if (!hotspots?.length) return null

  const max = Math.max(...hotspots.map(h => h.hotspot_score))

  return (
    <div className="card">
      <h3 style={{color:'#e6edf3', marginBottom:'1rem', fontSize:'1rem'}}>
        🔥 Hotspot Files
      </h3>
      <div style={{display:'flex', flexDirection:'column', gap:'0.5rem'}}>
        {hotspots.slice(0,8).map((h, i) => (
          <div key={i} style={{display:'flex', alignItems:'center', gap:'0.75rem'}}>
            <div style={{
              width: `${Math.max(8, (h.hotspot_score / max) * 100)}%`,
              height: '1.5rem',
              background: `rgba(248, 81, 73, ${0.3 + (h.hotspot_score / max) * 0.7})`,
              borderRadius: '3px',
              minWidth: '8px',
              transition: 'width 0.5s ease',
            }} />
            <span style={{
              color:'#8b949e', fontSize:'0.75rem',
              fontFamily:'monospace', whiteSpace:'nowrap',
              overflow:'hidden', textOverflow:'ellipsis', maxWidth:'200px'
            }}>
              {h.filename.split('/').pop()}
            </span>
            <span style={{color:'#484f58', fontSize:'0.7rem', flexShrink:0}}>
              ×{h.change_frequency}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}