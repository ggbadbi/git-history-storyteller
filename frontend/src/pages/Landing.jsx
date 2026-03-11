// frontend/src/pages/Landing.jsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import client, { ingestClient } from '../api/client'
import useAnalysisStore from '../store/analysisStore'
import LoadingOverlay from '../components/shared/LoadingOverlay'

const EXAMPLES = [
  { label: 'flask',    url: 'https://github.com/pallets/flask' },
  { label: 'fastapi',  url: 'https://github.com/tiangolo/fastapi' },
  { label: 'requests', url: 'https://github.com/psf/requests' },
]

const FEATURES = [
  { icon: '🔍', title: 'Deep Commit Analysis', desc: 'PyDriller extracts every commit, file change, and complexity metric' },
  { icon: '🧠', title: 'AI Narrative', desc: 'Groq llama-3.1 generates a documentary-style story of your codebase' },
  { icon: '📊', title: 'Visual Analytics', desc: 'Interactive charts showing velocity, hotspots, and contributor activity' },
  { icon: '🗓️', title: 'Timeline', desc: 'D3.js powered timeline of every milestone and development phase' },
]

export default function Landing() {
  const navigate = useNavigate()
  const { setIngestData, setAnalysisData, setRepoUrl } = useAnalysisStore()
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingStage, setLoadingStage] = useState('cloning')
  const [error, setError] = useState('')

  const analyze = async (repoUrl) => {
    const target = (repoUrl || url).trim()
    if (!target) return
    setLoading(true)
    setError('')
    setRepoUrl(target)

    try {
      setLoadingStage('ingesting')
      const ingestRes = await ingestClient.post('/ingest', { repo_url: target })
      setIngestData(ingestRes.data)

      setLoadingStage('analyzing')
      const analyzeRes = await client.post('/analyze', {
        repo_name: ingestRes.data.repo_name,
        total_commits: ingestRes.data.total_commits,
        commits: ingestRes.data.commits,
      })
      setAnalysisData(analyzeRes.data)
      navigate('/results')
    } catch (e) {
      const msg = e?.response?.data?.detail || e?.message || 'Analysis failed'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <LoadingOverlay stage={loadingStage} repoName={(url || '').split('/').pop()} />
  }

  return (
    <div style={{ minHeight: '100vh', background: '#0d1117', color: '#e6edf3', overflowX: 'hidden' }}>

      {/* Ambient glow background */}
      <div style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        background: 'radial-gradient(ellipse 80% 50% at 50% -10%, #1f3a5f44 0%, transparent 70%), radial-gradient(ellipse 60% 40% at 80% 80%, #2d1b4e22 0%, transparent 60%)',
        pointerEvents: 'none', zIndex: 0,
      }} />

      {/* Navbar */}
      <nav style={{
        position: 'relative', zIndex: 10,
        borderBottom: '1px solid #21262d',
        padding: '1rem 2rem',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        background: '#0d111788',
        backdropFilter: 'blur(12px)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <span style={{ fontSize: '1.2rem' }}>📖</span>
          <span style={{ fontWeight: 700, fontSize: '0.95rem', letterSpacing: '-0.01em' }}>Git History Storyteller</span>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button onClick={() => navigate('/compare')}
            className="btn-lift"
            style={{
              background: '#161b22', border: '1px solid #30363d',
              color: '#8b949e', padding: '0.4rem 1rem',
              borderRadius: '8px', cursor: 'pointer',
              fontSize: '0.8rem', transition: 'all 0.2s',
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = '#58a6ff'; e.currentTarget.style.color = '#58a6ff' }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = '#30363d'; e.currentTarget.style.color = '#8b949e' }}
          >
            ⚖️ Compare
          </button>
        </div>
      </nav>

      {/* Hero */}
      <div className="page-enter" style={{
        position: 'relative', zIndex: 1,
        maxWidth: '780px', margin: '0 auto',
        padding: 'clamp(3rem, 8vw, 7rem) 2rem 4rem',
        textAlign: 'center',
      }}>
        {/* Badge */}
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
          background: '#161b22', border: '1px solid #30363d',
          borderRadius: '20px', padding: '0.35rem 1rem',
          fontSize: '0.75rem', color: '#8b949e',
          marginBottom: '2.5rem',
          fontFamily: 'monospace',
        }}>
          <span style={{ color: '#f0883e' }}>⚡</span>
          Powered by PyDriller + Groq llama-3.1
        </div>

        {/* Title */}
        <h1 style={{
          fontSize: 'clamp(2.5rem, 7vw, 4.5rem)',
          fontFamily: 'Lora, Georgia, serif',
          fontWeight: 700,
          lineHeight: 1.1,
          margin: '0 0 1.5rem',
          letterSpacing: '-0.02em',
        }}>
          <span style={{
            background: 'linear-gradient(135deg, #58a6ff 0%, #bc8cff 60%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}>Git History</span>
          <br />
          <span style={{ color: '#e6edf3' }}>Storyteller</span>
        </h1>

        <p style={{
          color: '#8b949e', fontSize: 'clamp(1rem, 2.5vw, 1.15rem)',
          maxWidth: '520px', margin: '0 auto 3rem',
          lineHeight: 1.7,
        }}>
          Transform any public Git repository's commit history into a
          documentary-style narrative with AI-powered analysis.
        </p>

        {/* Input box */}
        <div style={{
          background: '#161b22',
          border: '1px solid #30363d',
          borderRadius: '14px',
          padding: '0.5rem',
          display: 'flex',
          gap: '0.5rem',
          maxWidth: '580px',
          margin: '0 auto',
          boxShadow: '0 4px 24px rgba(0,0,0,0.3)',
          transition: 'border-color 0.2s, box-shadow 0.2s',
        }}
          onFocusCapture={e => { e.currentTarget.style.borderColor = '#58a6ff55'; e.currentTarget.style.boxShadow = '0 4px 24px rgba(88,166,255,0.1)' }}
          onBlurCapture={e => { e.currentTarget.style.borderColor = '#30363d'; e.currentTarget.style.boxShadow = '0 4px 24px rgba(0,0,0,0.3)' }}
        >
          <input
            value={url}
            onChange={e => setUrl(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && analyze()}
            placeholder="https://github.com/owner/repository"
            style={{
              flex: 1, background: 'transparent',
              border: 'none', color: '#e6edf3',
              padding: '0.6rem 0.75rem', fontSize: '0.9rem',
              outline: 'none', minWidth: 0,
            }}
          />
          <button
            onClick={() => analyze()}
            disabled={!url.trim()}
            className="btn-lift"
            style={{
              background: url.trim()
                ? 'linear-gradient(135deg, #1f4a7a, #2a5298)'
                : '#21262d',
              border: 'none',
              color: url.trim() ? '#e6edf3' : '#484f58',
              padding: '0.6rem 1.4rem',
              borderRadius: '10px',
              cursor: url.trim() ? 'pointer' : 'not-allowed',
              fontWeight: 600, fontSize: '0.875rem',
              transition: 'all 0.2s', whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            Analyze →
          </button>
        </div>

        {/* Example chips */}
        <div style={{
          marginTop: '1.25rem',
          display: 'flex', gap: '0.5rem',
          flexWrap: 'wrap', justifyContent: 'center',
          alignItems: 'center',
        }}>
          <span style={{ color: '#484f58', fontSize: '0.78rem' }}>Try:</span>
          {EXAMPLES.map(ex => (
            <button key={ex.label}
              onClick={() => { setUrl(ex.url); analyze(ex.url) }}
              style={{
                background: '#161b22', border: '1px solid #21262d',
                color: '#8b949e', padding: '0.25rem 0.75rem',
                borderRadius: '20px', cursor: 'pointer',
                fontSize: '0.78rem', transition: 'all 0.18s',
                fontFamily: 'monospace',
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = '#58a6ff66'; e.currentTarget.style.color = '#58a6ff' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = '#21262d'; e.currentTarget.style.color = '#8b949e' }}
            >
              {ex.label}
            </button>
          ))}
        </div>

        {/* Error */}
        {error && (
          <div className="page-enter" style={{
            marginTop: '1.5rem', background: '#3a1a1a',
            border: '1px solid #f85149', borderRadius: '10px',
            padding: '0.75rem 1.25rem', color: '#f85149',
            fontSize: '0.85rem', maxWidth: '580px', margin: '1.5rem auto 0',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem',
          }}>
            <span>⚠️ {error}</span>
            <button onClick={() => setError('')}
              style={{ background: 'none', border: 'none', color: '#f85149', cursor: 'pointer', fontSize: '1.1rem', lineHeight: 1 }}>
              ×
            </button>
          </div>
        )}
      </div>

      {/* Feature cards */}
      <div style={{
        position: 'relative', zIndex: 1,
        maxWidth: '900px', margin: '0 auto',
        padding: '0 2rem 6rem',
      }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1rem',
        }}>
          {FEATURES.map((f, i) => (
            <div key={f.title}
              className="card-enter card-hover"
              style={{
                background: '#161b22',
                border: '1px solid #21262d',
                borderRadius: '12px',
                padding: '1.25rem',
                animationDelay: `${i * 0.08 + 0.2}s`,
                cursor: 'default',
              }}
            >
              <div style={{ fontSize: '1.4rem', marginBottom: '0.75rem' }}>{f.icon}</div>
              <h3 style={{ color: '#e6edf3', fontWeight: 600, margin: '0 0 0.4rem', fontSize: '0.9rem' }}>
                {f.title}
              </h3>
              <p style={{ color: '#8b949e', fontSize: '0.8rem', margin: 0, lineHeight: 1.6 }}>
                {f.desc}
              </p>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div style={{
          marginTop: '4rem', textAlign: 'center',
          color: '#484f58', fontSize: '0.75rem',
          borderTop: '1px solid #21262d', paddingTop: '2rem',
        }}>
          Built with PyDriller · spaCy · NetworkX · Groq · FastAPI · React
        </div>
      </div>
    </div>
  )
}