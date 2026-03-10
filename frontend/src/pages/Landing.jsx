import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import RepoInput from '../components/input/RepoInput'
import ErrorState from '../components/shared/ErrorState'
import useAnalysisStore from '../store/analysisStore'
import ProcessingScreen from '../components/processing/ProcessingScreen'

const FEATURES = [
  { icon: '🔍', title: 'Deep Commit Analysis', desc: 'PyDriller extracts every commit, file change, and complexity metric' },
  { icon: '🧠', title: 'AI Narrative', desc: 'Mistral-7B generates a documentary-style story of your codebase' },
  { icon: '📊', title: 'Visual Analytics', desc: 'Interactive charts showing velocity, hotspots, and contributor activity' },
  { icon: '🗓️', title: 'Timeline', desc: 'D3.js powered timeline of every milestone and development phase' },
]

export default function Landing() {
  const navigate = useNavigate()
  const { isProcessing, error, analysisData, reset } = useAnalysisStore()

  useEffect(() => {
    if (analysisData) navigate('/results')
  }, [analysisData])

  if (isProcessing) return <ProcessingScreen />

  return (
    <div className="min-h-screen" style={{background:'#0d1117'}}>
      {/* Hero */}
      <div className="max-w-4xl mx-auto px-6 pt-24 pb-16 text-center">

        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full mb-8"
          style={{background:'#161b22', border:'1px solid #30363d', fontSize:'0.8rem', color:'#58a6ff'}}>
          <span>⚡</span>
          <span style={{fontFamily:'monospace'}}>Powered by PyDriller + Mistral-7B</span>
        </div>

        {/* Title */}
        <h1 className="text-5xl font-serif font-bold mb-6 leading-tight">
          <span className="text-gradient">Git History</span>
          <br />
          <span style={{color:'#e6edf3'}}>Storyteller</span>
        </h1>

        {/* Subtitle */}
        <p className="text-xl mb-12" style={{color:'#8b949e', maxWidth:'600px', margin:'0 auto 3rem'}}>
          Transform any public Git repository's commit history into a
          documentary-style narrative with AI-powered analysis.
        </p>

        {/* Input */}
        <RepoInput />

        {/* Error */}
        {error && (
          <ErrorState message={error} onRetry={reset} />
        )}
      </div>

      {/* Feature cards */}
      <div className="max-w-4xl mx-auto px-6 pb-24">
        <div className="grid grid-cols-1 gap-4" style={{
          display:'grid',
          gridTemplateColumns:'repeat(auto-fit, minmax(280px, 1fr))',
          gap:'1rem'
        }}>
          {FEATURES.map(f => (
            <div key={f.title} className="card" style={{transition:'border-color 0.2s'}}
              onMouseEnter={e => e.currentTarget.style.borderColor='#30363d'}
            >
              <div style={{fontSize:'1.5rem', marginBottom:'0.75rem'}}>{f.icon}</div>
              <h3 style={{color:'#e6edf3', fontWeight:600, marginBottom:'0.5rem', fontSize:'1rem'}}>
                {f.title}
              </h3>
              <p style={{color:'#8b949e', fontSize:'0.875rem', margin:0, lineHeight:1.6}}>
                {f.desc}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="text-center pb-8" style={{color:'#484f58', fontSize:'0.8rem'}}>
        <p>Built with PyDriller · spaCy · NetworkX · Mistral-7B · FastAPI · React</p>
      </div>
    </div>
  )
}