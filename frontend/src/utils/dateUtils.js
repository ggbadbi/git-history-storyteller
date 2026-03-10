export const formatDate = (dateStr) => {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric'
  })
}

export const formatMonth = (dateStr) => {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short'
  })
}

export const daysBetween = (a, b) => {
  const ms = Math.abs(new Date(b) - new Date(a))
  return Math.floor(ms / (1000 * 60 * 60 * 24))
}