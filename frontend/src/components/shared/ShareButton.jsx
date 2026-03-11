import { useState } from 'react'
import useAnalysisStore from '../../store/analysisStore'
import { encodeResultsToUrl, copyToClipboard } from '../../utils/shareUtils'

export default function ShareButton() {
  const { analysisData, repoUrl } = useAnalysisStore()
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState(false)

  if (!analysisData) return null

  const handleShare = async () => {
    const url = encodeResultsToUrl(repoUrl, analysisData)
    if (!url) { setError(true); setTimeout(() => setError(false), 2000); return }

    try {
      await copyToClipboard(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      setError(true)
      setTimeout(() => setError(false), 2000)
    }
  }

  return (
    <button
      onClick={handleShare}
      style={{
        background: copied ? '#1a3a1a' : '#21262d',
        border: `1px solid ${copied ? '#3fb950' : error ? '#f85149' : '#30363d'}`,
        color: copied ? '#3fb950' : error ? '#f85149' : '#8b949e',
        padding: '0.5rem 1rem',
        borderRadius: '6px',
        cursor: 'pointer',
        fontSize: '0.85rem',
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        transition: 'all 0.2s',
        fontFamily: 'monospace',
      }}
    >
      {copied ? '✓ Link Copied!' : error ? '✗ Failed' : '🔗 Share'}
    </button>
  )
}