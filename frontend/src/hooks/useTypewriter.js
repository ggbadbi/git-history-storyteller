import { useState, useEffect, useRef } from 'react'

export default function useTypewriter(text, speed = 8, enabled = true) {
  const [displayed, setDisplayed] = useState('')
  const indexRef = useRef(0)
  const prevTextRef = useRef('')

  useEffect(() => {
    if (!enabled) { setDisplayed(text); return }

    // If text grew (streaming), animate only new chars
    if (text.startsWith(prevTextRef.current)) {
      const newChars = text.slice(prevTextRef.current.length)
      prevTextRef.current = text

      let i = 0
      const interval = setInterval(() => {
        if (i >= newChars.length) { clearInterval(interval); return }
        setDisplayed(prev => prev + newChars[i])
        i++
      }, speed)

      return () => clearInterval(interval)
    } else {
      // Text reset
      setDisplayed('')
      prevTextRef.current = ''
      indexRef.current = 0
    }
  }, [text, speed, enabled])

  return displayed
}