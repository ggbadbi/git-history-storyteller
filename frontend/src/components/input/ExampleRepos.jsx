const EXAMPLES = [
  { label: 'flask', url: 'https://github.com/pallets/flask' },
  { label: 'fastapi', url: 'https://github.com/tiangolo/fastapi' },
  { label: 'requests', url: 'https://github.com/psf/requests' },
]

export default function ExampleRepos({ onSelect }) {
  return (
    <div className="flex items-center gap-3 flex-wrap">
      <span className="text-sm" style={{color:'#484f58'}}>Try:</span>
      {EXAMPLES.map(ex => (
        <button
          key={ex.label}
          onClick={() => onSelect(ex.url)}
          className="text-sm px-3 py-1 rounded-full border transition-all hover:border-accent-blue"
          style={{
            background: '#161b22',
            border: '1px solid #30363d',
            color: '#58a6ff',
            cursor: 'pointer',
            fontFamily: 'monospace'
          }}
        >
          {ex.label}
        </button>
      ))}
    </div>
  )
}