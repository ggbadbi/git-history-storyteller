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
      <button onClick={handleHome} style={{
        background: 'none', border: 'none', cursor: 'pointer',
        color: '#58a6ff', fontFamily: 'monospace', fontSize: '1rem',
        fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem'
      }}>
        ← Git History Storyteller
      </button>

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