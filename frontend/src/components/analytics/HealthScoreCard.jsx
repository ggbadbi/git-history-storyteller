import { useState, useEffect } from 'react'
import { computeHealthScore, getScoreColor, getScoreLabel } from '../../utils/healthScore'

function AnimatedScore({ target, color }) {
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    if (target === 0) return
    const step = target / 60
    let val = 0
    const interval = setInterval(() => {
      val = Math.min(val + step, target)
      setCurrent(Math.round(val))
      if (val >= target) clearInterval(interval)
    }, 16)
    return () => clearInterval(interval)
  }, [target])

  const radius = 54
  const circumference = 2 * Math.PI * radius
  const progress = circumference - (current / 100) * circumference

  return (
    <div style={{ position: 'relative', width: 140, height: 140 }}>
      <svg width="140" height="140" style={{ transform: 'rotate(-90deg)' }}>
        {/* Background circle */}
        <circle cx="70" cy="70" r={radius}
          fill="none" stroke="#21262d" strokeWidth="10" />
        {/* Progress circle */}
        <circle cx="70" cy="70" r={radius}
          fill="none" stroke={color} strokeWidth="10"
          strokeDasharray={circumference}
          strokeDashoffset={progress}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.05s linear' }}
        />
      </svg>
      <div style={{
        position: 'absolute', top: '50%', left: '50%',
        transform: 'translate(-50%, -50%)',
        textAlign: 'center',
      }}>
        <div style={{ color, fontSize: '2rem', fontWeight: 700, fontFamily: 'monospace', lineHeight: 1 }}>
          {current}
        </div>
        <div style={{ color: '#8b949e', fontSize: '0.7rem', marginTop: '2px' }}>
          {getScoreLabel(target)}
        </div>
      </div>
    </div>
  )
}

export default function HealthScoreCard({ analysisData }) {
  const result = computeHealthScore(analysisData)
  if (!result) return null

  const { score, penalties, bonuses } = result
  const color = getScoreColor(score)

  return (
    <div className="card" style={{
      gridColumn: '1 / -1',
      display: 'flex',
      gap: '2rem',
      alignItems: 'center',
      flexWrap: 'wrap',
      background: 'linear-gradient(135deg, #161b22 0%, #1a2233 100%)',
      border: `1px solid ${color}33`,
    }}>
      {/* Score ring */}
      <div style={{ flexShrink: 0 }}>
        <AnimatedScore target={score} color={color} />
        <p style={{ color: '#8b949e', fontSize: '0.75rem', textAlign: 'center', margin: '0.5rem 0 0' }}>
          Repository Health
        </p>
      </div>

      {/* Divider */}
      <div style={{ width: '1px', height: '100px', background: '#30363d', flexShrink: 0 }} />

      {/* Issues and strengths */}
      <div style={{ flex: 1, minWidth: '200px', display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
        {penalties.length > 0 && (
          <div style={{ flex: 1, minWidth: '180px' }}>
            <p style={{ color: '#f85149', fontSize: '0.75rem', fontWeight: 600,
              textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.5rem' }}>
              ⚠ Issues
            </p>
            {penalties.map((p, i) => (
              <div key={i} style={{ color: '#8b949e', fontSize: '0.8rem',
                padding: '0.25rem 0', borderBottom: '1px solid #21262d' }}>
                {p}
              </div>
            ))}
          </div>
        )}

        {bonuses.length > 0 && (
          <div style={{ flex: 1, minWidth: '180px' }}>
            <p style={{ color: '#3fb950', fontSize: '0.75rem', fontWeight: 600,
              textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.5rem' }}>
              ✓ Strengths
            </p>
            {bonuses.map((b, i) => (
              <div key={i} style={{ color: '#8b949e', fontSize: '0.8rem',
                padding: '0.25rem 0', borderBottom: '1px solid #21262d' }}>
                {b}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}