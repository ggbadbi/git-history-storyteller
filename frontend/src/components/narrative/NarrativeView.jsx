import { useEffect, useState } from 'react'
import useAnalysisStore from '../../store/analysisStore'
import useSSEStream from '../../hooks/useSSEStream'
import SectionCard from './SectionCard'
import TableOfContents from './TableOfContents'
import SkeletonLoader from '../shared/SkeletonLoader'
import ExportButton from '../shared/ExportButton'

function parseSections(narrativeText) {
  if (!narrativeText) return []
  const lines = narrativeText.split('\n')
  const sections = []
  let current = null

  for (const line of lines) {
    if (line.startsWith('## ')) {
      if (current) sections.push(current)
      current = { title: line.replace('## ', '').trim(), content: '', order: sections.length + 1 }
    } else if (current) {
      current.content += (current.content ? '\n' : '') + line
    }
  }
  if (current) sections.push(current)

  return sections.map(s => ({ ...s, content: s.content.trim() }))
}

export default function NarrativeView({ repoName }) {
  const { narrative, narrativeStreaming, analysisData } = useAnalysisStore()
  const { startStream } = useSSEStream()
  const [started, setStarted] = useState(false)

  useEffect(() => {
    if (analysisData && !started && !narrative) {
      setStarted(true)
      startStream(repoName)
    }
  }, [analysisData])

  const sections = parseSections(narrative)

  return (
    <div style={{ display: 'flex', gap: '1.5rem', padding: '1.5rem', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Sidebar TOC */}
      <div style={{ width: '200px', flexShrink: 0, display: window.innerWidth < 900 ? 'none' : 'block' }}>
        <TableOfContents sections={sections} />
      </div>

      {/* Main content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <div>
            <h1 style={{ color: '#e6edf3', fontFamily: 'Lora, serif', fontSize: '1.5rem', margin: '0 0 0.25rem' }}>
              The Story of {repoName}
            </h1>
            {narrativeStreaming && (
              <span style={{ color: '#58a6ff', fontSize: '0.8rem', fontFamily: 'monospace' }}>
                ✍️ Generating narrative...
              </span>
            )}
          </div>
          <ExportButton />
        </div>

        {/* Loading skeleton */}
        {!narrative && !narrativeStreaming && <SkeletonLoader lines={8} />}
        {!narrative && narrativeStreaming && <SkeletonLoader lines={8} />}

        {/* Sections */}
        {sections.length > 0
          ? sections.map((s, i) => <SectionCard key={i} {...s} />)
          : narrative && (
            <div style={{
              background: '#161b22', border: '1px solid #30363d',
              borderRadius: '8px', padding: '1.5rem',
              color: '#c9d1d9', lineHeight: 1.8, whiteSpace: 'pre-wrap'
            }}>
              {narrative}
            </div>
          )
        }
      </div>
    </div>
  )
}