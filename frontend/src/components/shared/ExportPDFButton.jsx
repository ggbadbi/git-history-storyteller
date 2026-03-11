import { useState } from 'react'
import useAnalysisStore from '../../store/analysisStore'
import { getScoreColor, getScoreLabel, computeHealthScore } from '../../utils/healthScore'

export default function ExportPDFButton() {
  const { analysisData, narrative, ingestData } = useAnalysisStore()
  const [loading, setLoading] = useState(false)

  if (!analysisData) return null

  const handleExport = async () => {
    setLoading(true)
    try {
      const { default: jsPDF } = await import('jspdf')

      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
      const repoName = ingestData?.repo_name || analysisData.repo_name || 'repository'
      const health = computeHealthScore(analysisData)
      const W = 210
      const margin = 20
      let y = 20

      // ── Header ──────────────────────────────────────────────────────────
      doc.setFillColor(13, 17, 23)
      doc.rect(0, 0, W, 40, 'F')

      doc.setTextColor(88, 166, 255)
      doc.setFontSize(20)
      doc.setFont('helvetica', 'bold')
      doc.text('Git History Storyteller', margin, y)

      y += 10
      doc.setTextColor(139, 148, 158)
      doc.setFontSize(11)
      doc.setFont('helvetica', 'normal')
      doc.text(`Analysis Report: ${repoName}`, margin, y)

      y += 8
      doc.setFontSize(9)
      doc.text(`Generated ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`, margin, y)

      y = 50

      // ── Stats row ────────────────────────────────────────────────────────
      doc.setFillColor(22, 27, 34)
      doc.roundedRect(margin, y, W - margin * 2, 25, 3, 3, 'F')

      const stats = [
        { label: 'Commits', value: analysisData.total_commits },
        { label: 'Contributors', value: analysisData.contributors?.length },
        { label: 'Phases', value: analysisData.phases?.length },
        { label: 'Health', value: health ? `${health.score}/100` : 'N/A' },
      ]

      stats.forEach((s, i) => {
        const x = margin + 10 + i * 42
        doc.setTextColor(88, 166, 255)
        doc.setFontSize(14)
        doc.setFont('helvetica', 'bold')
        doc.text(String(s.value ?? '–'), x, y + 12)
        doc.setTextColor(139, 148, 158)
        doc.setFontSize(8)
        doc.setFont('helvetica', 'normal')
        doc.text(s.label, x, y + 20)
      })

      y += 35

      // ── Health issues ────────────────────────────────────────────────────
      if (health?.penalties?.length) {
        doc.setTextColor(248, 81, 73)
        doc.setFontSize(10)
        doc.setFont('helvetica', 'bold')
        doc.text('⚠ Issues Detected', margin, y)
        y += 6
        health.penalties.forEach(p => {
          doc.setTextColor(139, 148, 158)
          doc.setFontSize(9)
          doc.setFont('helvetica', 'normal')
          doc.text(`• ${p}`, margin + 3, y)
          y += 6
        })
        y += 4
      }

      // ── Narrative ────────────────────────────────────────────────────────
      if (narrative) {
        doc.setTextColor(88, 166, 255)
        doc.setFontSize(13)
        doc.setFont('helvetica', 'bold')
        doc.text('The Story', margin, y)
        y += 8

        doc.setTextColor(201, 209, 217)
        doc.setFontSize(9)
        doc.setFont('helvetica', 'normal')

        // Clean markdown headers
        const cleanText = narrative
          .replace(/## .+/g, '')
          .replace(/\n{3,}/g, '\n\n')
          .trim()

        const lines = doc.splitTextToSize(cleanText.slice(0, 3000), W - margin * 2)
        lines.forEach(line => {
          if (y > 270) {
            doc.addPage()
            y = 20
          }
          doc.text(line, margin, y)
          y += 5
        })
      }

      // ── Contributors ─────────────────────────────────────────────────────
      if (analysisData.contributors?.length) {
        if (y > 230) { doc.addPage(); y = 20 }
        y += 8
        doc.setTextColor(88, 166, 255)
        doc.setFontSize(13)
        doc.setFont('helvetica', 'bold')
        doc.text('Top Contributors', margin, y)
        y += 8

        analysisData.contributors.slice(0, 5).forEach(c => {
          doc.setFillColor(22, 27, 34)
          doc.roundedRect(margin, y - 4, W - margin * 2, 12, 2, 2, 'F')
          doc.setTextColor(230, 237, 243)
          doc.setFontSize(9)
          doc.setFont('helvetica', 'bold')
          doc.text(c.name || 'Unknown', margin + 4, y + 4)
          doc.setTextColor(139, 148, 158)
          doc.setFont('helvetica', 'normal')
          doc.text(`${c.commit_count} commits`, margin + 80, y + 4)
          y += 14
        })
      }

      // ── Footer ───────────────────────────────────────────────────────────
      const pageCount = doc.getNumberOfPages()
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i)
        doc.setTextColor(72, 79, 88)
        doc.setFontSize(8)
        doc.text(`Git History Storyteller • ${repoName} • Page ${i} of ${pageCount}`, margin, 290)
      }

      doc.save(`${repoName}-git-report.pdf`)
    } catch (err) {
      console.error('PDF export error:', err)
      alert('PDF export failed. Make sure jspdf is installed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={handleExport}
      disabled={loading}
      style={{
        background: loading ? '#21262d' : '#21262d',
        border: '1px solid #30363d',
        color: loading ? '#484f58' : '#8b949e',
        padding: '0.5rem 1rem',
        borderRadius: '6px',
        cursor: loading ? 'not-allowed' : 'pointer',
        fontSize: '0.85rem',
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        transition: 'all 0.2s',
      }}
      onMouseEnter={e => { if (!loading) { e.currentTarget.style.borderColor = '#bc8cff'; e.currentTarget.style.color = '#bc8cff' }}}
      onMouseLeave={e => { e.currentTarget.style.borderColor = '#30363d'; e.currentTarget.style.color = '#8b949e' }}
    >
      {loading ? '⏳ Generating...' : '📄 Export PDF'}
    </button>
  )
}