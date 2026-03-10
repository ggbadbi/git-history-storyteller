import StepTracker from './StepTracker'
import useAnalysisStore from '../../store/analysisStore'

export default function ProcessingScreen() {
  const { currentStep, repoUrl } = useAnalysisStore()

  const repoName = repoUrl?.split('/').slice(-1)[0] || 'repository'

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-8 px-6"
      style={{background:'#0d1117'}}>

      {/* Animated logo */}
      <div style={{
        width: '4rem', height: '4rem',
        borderRadius: '50%',
        border: '3px solid #30363d',
        borderTopColor: '#58a6ff',
        animation: 'spin 1s linear infinite',
      }} />

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

      {/* Title */}
      <div className="text-center">
        <h2 className="text-2xl font-serif font-bold text-gradient mb-2">
          Analyzing Repository
        </h2>
        <p style={{color:'#8b949e', fontFamily:'monospace', fontSize:'0.9rem'}}>
          {repoName}
        </p>
      </div>

      {/* Steps */}
      <StepTracker currentStep={currentStep} />

      {/* Warning */}
      <p style={{color:'#484f58', fontSize:'0.8rem', textAlign:'center', maxWidth:'300px'}}>
        This may take 1–5 minutes depending on repository size.
        <br />Please keep this tab open.
      </p>
    </div>
  )
}