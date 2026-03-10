import { useRef } from 'react'
import useAnalysisStore from '../store/analysisStore'

export default function useSSEStream() {
  const { setNarrative, appendNarrative, setNarrativeStreaming, analysisData } = useAnalysisStore()
  const abortRef = useRef(null)

  const startStream = async (repoName) => {
    if (!analysisData) return

    setNarrative('')
    setNarrativeStreaming(true)

    try {
      const response = await fetch('/api/generate-narrative', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          repo_name: repoName,
          analysis: analysisData,
        }),
      })

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      abortRef.current = reader

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const text = decoder.decode(value, { stream: true })
        const lines = text.split('\n')

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6))
              if (data.chunk) appendNarrative(data.chunk)
              if (data.done) { setNarrativeStreaming(false); return }
            } catch {}
          }
        }
      }
    } catch (err) {
      console.error('SSE stream error:', err)
    } finally {
      setNarrativeStreaming(false)
    }
  }

  const stopStream = () => {
    if (abortRef.current) {
      abortRef.current.cancel()
      setNarrativeStreaming(false)
    }
  }

  return { startStream, stopStream }
}