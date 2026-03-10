// Consistent colors across ALL charts and timeline
export const COMMIT_TYPE_COLORS = {
  feat:     '#3fb950',
  fix:      '#f85149',
  refactor: '#f0883e',
  test:     '#58a6ff',
  docs:     '#bc8cff',
  chore:    '#484f58',
  infra:    '#ffa657',
  deps:     '#79c0ff',
  perf:     '#56d364',
  security: '#ff7b72',
  unknown:  '#30363d',
}

export const TIMELINE_COLORS = {
  phase:       '#58a6ff',
  milestone:   '#f0883e',
  release:     '#3fb950',
  contributor: '#bc8cff',
}

export const getTypeColor = (type) =>
  COMMIT_TYPE_COLORS[type] || COMMIT_TYPE_COLORS.unknown