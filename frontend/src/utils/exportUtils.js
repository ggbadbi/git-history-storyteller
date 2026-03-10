export const narrativeToMarkdown = (repoName, narrative, analysisData) => {
  const date = new Date().toLocaleDateString()
  const header = `# Git History: ${repoName}\n_Generated on ${date}_\n\n---\n\n`
  const stats = analysisData ? `## Repository Stats\n- Total Commits: ${analysisData.total_commits}\n- Contributors: ${analysisData.contributors?.length || 0}\n- Phases: ${analysisData.phases?.length || 0}\n\n---\n\n` : ''
  return header + stats + narrative
}

export const downloadMarkdown = (content, filename) => {
  const blob = new Blob([content], { type: 'text/markdown' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}