const STEPS = [
  { id: 1, label: 'Cloning Repository',      icon: '📦' },
  { id: 2, label: 'Running Analysis',         icon: '🔬' },
  { id: 3, label: 'Generating Narrative',     icon: '✍️' },
]

export default function StepTracker({ currentStep }) {
  return (
    <div className="flex flex-col gap-3 w-full max-w-sm">
      {STEPS.map(step => {
        const done    = currentStep > step.id
        const active  = currentStep === step.id
        const pending = currentStep < step.id

        return (
          <div key={step.id} className="flex items-center gap-3">
            {/* Icon circle */}
            <div style={{
              width: '2rem', height: '2rem',
              borderRadius: '50%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.9rem',
              background: done ? '#3fb950' : active ? '#58a6ff' : '#21262d',
              border: `2px solid ${done ? '#3fb950' : active ? '#58a6ff' : '#30363d'}`,
              flexShrink: 0,
              transition: 'all 0.3s',
            }}>
              {done ? '✓' : step.icon}
            </div>

            {/* Label */}
            <span style={{
              color: done ? '#3fb950' : active ? '#e6edf3' : '#484f58',
              fontSize: '0.9rem',
              fontWeight: active ? 600 : 400,
              transition: 'color 0.3s',
            }}>
              {step.label}
              {active && <span style={{color:'#58a6ff'}}> ...</span>}
            </span>
          </div>
        )
      })}
    </div>
  )
}