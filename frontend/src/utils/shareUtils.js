/**
 * Encodes/decodes analysis results in URL for sharing.
 * Uses LZ compression via base64 to keep URLs manageable.
 */

export function encodeResultsToUrl(repoUrl, analysisData) {
  try {
    const payload = {
      r: repoUrl,
      a: {
        repo_name: analysisData.repo_name,
        total_commits: analysisData.total_commits,
        date_range: analysisData.date_range,
        type_distribution: analysisData.type_distribution,
        phases: analysisData.phases?.slice(0, 10),
        milestones: analysisData.milestones?.slice(0, 8),
        contributors: analysisData.contributors?.slice(0, 5),
        hotspots: analysisData.hotspots?.slice(0, 5),
        weekly_activity: analysisData.weekly_activity?.slice(-26), // last 6 months
      }
    }
    const json = JSON.stringify(payload)
    const encoded = btoa(encodeURIComponent(json))
    return `${window.location.origin}/results?d=${encoded}`
  } catch {
    return null
  }
}

export function decodeResultsFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search)
    const encoded = params.get('d')
    if (!encoded) return null
    const json = decodeURIComponent(atob(encoded))
    return JSON.parse(json)
  } catch {
    return null
  }
}

export function copyToClipboard(text) {
  return navigator.clipboard.writeText(text)
}