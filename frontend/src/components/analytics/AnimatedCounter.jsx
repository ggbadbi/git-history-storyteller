import { useEffect, useState, useRef } from 'react'

export default function AnimatedCounter({ value, duration = 1000, color = '#58a6ff' }) {
  const [display, setDisplay] = useState(0)
  const hasRun = useRef(false)

  useEffect(() => {
    if (hasRun.current || !value) return
    hasRun.current = true

    const start = Date.now()
    const end = start + duration
    const startVal = 0

    const tick = () => {
      const now = Date.now()
      const progress = Math.min((now - start) / duration, 1)
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(Math.round(startVal + (value - startVal) * eased))
      if (progress < 1) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }, [value])

  return (
    <span style={{ color, fontFamily: 'monospace', fontWeight: 700 }}>
      {display.toLocaleString()}
    </span>
  )
}