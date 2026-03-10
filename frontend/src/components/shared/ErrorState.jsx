export default function ErrorState({ message, onRetry }) {
  return (
    <div className="card text-center max-w-md mx-auto mt-8">
      <div style={{fontSize:'2rem', marginBottom:'1rem'}}>⚠️</div>
      <h3 style={{color:'#f85149', marginBottom:'0.5rem'}}>Analysis Failed</h3>
      <p style={{color:'#8b949e', marginBottom:'1.5rem', fontSize:'0.9rem'}}>
        {message || 'Something went wrong. Please try again.'}
      </p>
      {onRetry && (
        <button onClick={onRetry} className="btn-primary">
          Try Again
        </button>
      )}
    </div>
  )
}