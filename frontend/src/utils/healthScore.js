export function computeHealthScore(analysisData) {
  if (!analysisData) return null

  let score = 100
  const penalties = []
  const bonuses = []

  const contributors = analysisData.contributors || []
  const total = analysisData.total_commits || 1
  const typeDist = analysisData.type_distribution || {}
  const milestones = analysisData.milestones || []
  const hotspots = analysisData.hotspots || []

  const top = contributors[0]
  if (top) {
    const topShare = top.commit_count / total
    if (topShare > 0.9) { score -= 30; penalties.push('Single contributor owns 90%+ of commits') }
    else if (topShare > 0.7) { score -= 20; penalties.push('High bus factor risk — one person dominates') }
    else if (topShare > 0.5) { score -= 10; penalties.push('Moderate bus factor risk') }
  }

  const testCommits = typeDist.test || 0
  const testRatio = testCommits / total
  if (testRatio > 0.08) { bonuses.push('Strong testing culture') }
  else if (testRatio > 0.02) { score -= 5; penalties.push('Low test commit ratio') }
  else { score -= 15; penalties.push('Minimal testing activity detected') }

  const docCommits = typeDist.docs || 0
  const docRatio = docCommits / total
  if (docRatio > 0.1) bonuses.push('Well documented codebase')
  else if (docRatio < 0.02) { score -= 5; penalties.push('Very low documentation activity') }

  if (hotspots.length > 0) {
    const topHotspot = hotspots[0]
    if (topHotspot.change_frequency > 50) { score -= 15; penalties.push('Extreme hotspot concentration in one file') }
    else if (topHotspot.change_frequency > 20) { score -= 8; penalties.push('High churn in critical files') }
  }

  const unknown = typeDist.unknown || 0
  const unknownRatio = unknown / total
  if (unknownRatio > 0.5) { score -= 10; penalties.push('50%+ commits lack conventional format') }
  else if (unknownRatio > 0.3) { score -= 5; penalties.push('Many commits lack clear intent signals') }

  if (milestones.length >= 5) bonuses.push('Rich milestone history')
  if (milestones.length >= 10) score = Math.min(score + 5, 100)
  if (contributors.length >= 5) { score = Math.min(score + 5, 100); bonuses.push('Healthy contributor diversity') }

  score = Math.max(0, Math.min(100, score))
  return { score, penalties, bonuses }
}

export function getScoreColor(score) {
  if (score >= 80) return '#3fb950'
  if (score >= 60) return '#f0883e'
  if (score >= 40) return '#ffa657'
  return '#f85149'
}

export function getScoreLabel(score) {
  if (score >= 80) return 'Healthy'
  if (score >= 60) return 'Fair'
  if (score >= 40) return 'Needs Attention'
  return 'At Risk'
}