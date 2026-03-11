import { useNavigate } from 'react-router-dom'
import useAnalysisStore from '../../store/analysisStore'

export default function Navbar({ repoName }) {
  const navigate = useNavigate()
  const { reset } = useAnalysisStore()

  const handleHome = () => { reset(); navigate('/') }

  return (
    <nav style={{
      background: '#161b22',
      borderBottom: '1px solid #30363d',
      padding: '0.75rem 1.5rem',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      position: 'sticky',
      top: 0,
      zIndex: 100,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <button onClick={handleHome} style={{
          background: 'none', border: 'none', cursor: 'pointer',
          color: '#58a6ff', fontFamily: 'monospace', fontSize: '1rem',
          fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem'
        }}>
          ← Git History Storyteller
        </button>

        <button
          onClick={() => navigate('/compare')}
          style={{
            background: 'none', border: '1px solid #30363d',
            color: '#8b949e', padding: '0.3rem 0.75rem',
            borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem',
            transition: 'all 0.2s',
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = '#f0883e'; e.currentTarget.style.color = '#f0883e' }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = '#30363d'; e.currentTarget.style.color = '#8b949e' }}
        >
          ⚖️ Compare
        </button>
      </div>

      {repoName && (
        <span style={{
          fontFamily: 'monospace', fontSize: '0.85rem',
          color: '#8b949e', background: '#21262d',
          padding: '0.25rem 0.75rem', borderRadius: '20px',
          border: '1px solid #30363d'
        }}>
          📁 {repoName}
        </span>
      )}
    </nav>
  )
}