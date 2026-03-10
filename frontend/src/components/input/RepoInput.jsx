import { useState } from 'react'
import ExampleRepos from './ExampleRepos'
import useRepoAnalysis from '../../hooks/useRepoAnalysis'
import useAnalysisStore from '../../store/analysisStore'

export default function RepoInput() {
  const [url, setUrl] = useState('')
  const [urlError, setUrlError] = useState('')
  const { analyze } = useRepoAnalysis()
  const { isProcessing } = useAnalysisStore()

  const validate = (val) => {
    const allowed = ['github.com', 'gitlab.com', 'bitbucket.org']
    if (!val.trim()) return 'Please enter a repository URL'
    if (!allowed.some(h => val.includes(h))) return 'Only GitHub, GitLab, or Bitbucket URLs supported'
    return ''
  }

  const handleSubmit = async () => {
    const err = validate(url)
    if (err) { setUrlError(err); return }
    setUrlError('')
    await analyze(url.trim())
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleSubmit()
  }

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col gap-4">
      {/* Input row */}
      <div className="flex gap-2">
        <input
          type="text"
          value={url}
          onChange={e => { setUrl(e.target.value); setUrlError('') }}
          onKeyDown={handleKeyDown}
          placeholder="https://github.com/owner/repository"
          disabled={isProcessing}
          style={{
            flex: 1,
            background: '#161b22',
            border: `1px solid ${urlError ? '#f85149' : '#30363d'}`,
            borderRadius: '6px',
            padding: '0.75rem 1rem',
            color: '#e6edf3',
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: '0.9rem',
            outline: 'none',
          }}
        />
        <button
          onClick={handleSubmit}
          disabled={isProcessing || !url.trim()}
          className="btn-primary"
          style={{whiteSpace:'nowrap'}}
        >
          {isProcessing ? 'Analyzing...' : 'Analyze →'}
        </button>
      </div>

      {/* Error */}
      {urlError && (
        <p style={{color:'#f85149', fontSize:'0.85rem', margin:0}}>{urlError}</p>
      )}

      {/* Example repos */}
      <ExampleRepos onSelect={(val) => { setUrl(val); setUrlError('') }} />
    </div>
  )
}