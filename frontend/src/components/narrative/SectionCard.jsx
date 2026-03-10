import { useState } from 'react'

export default function SectionCard({ title, content, order }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(`## ${title}\n\n${content}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div id={`section-${order}`} style={{
      background: '#161b22',
      border: '1px solid #30363d',
      borderRadius: '8px',
      padding: '1.5rem',
      marginBottom: '1rem',
    }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: '1rem',
      }}>
        <h2 style={{
          color: '#58a6ff',
          fontFamily: 'Lora, serif',
          fontSize: '1.25rem',
          margin: 0,
          fontWeight: 600,
        }}>
          {title}
        </h2>
        <button onClick={handleCopy} style={{
          background: 'none', border: '1px solid #30363d',
          color: '#8b949e', padding: '0.25rem 0.75rem',
          borderRadius: '4px', cursor: 'pointer', fontSize: '0.75rem',
          flexShrink: 0, marginLeft: '1rem',
        }}>
          {copied ? '✓ Copied' : 'Copy'}
        </button>
      </div>
      <div style={{
        color: '#c9d1d9',
        lineHeight: 1.8,
        fontSize: '0.95rem',
        fontFamily: 'Inter, sans-serif',
        whiteSpace: 'pre-wrap',
      }}>
        {content}
      </div>
    </div>
  )
}