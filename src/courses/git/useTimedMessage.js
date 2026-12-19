import { useCallback, useEffect, useRef, useState } from 'react'

/** A message that goes away by itself. Returns it, and a function that shows another one (or null for none). */
export function useTimedMessage(seconds = 6) {
  const [message, setMessage] = useState(null)
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])

  const show = useCallback((text, forSeconds = seconds) => {
    clearTimeout(timer.current)
    setMessage(text)
    if (text) timer.current = setTimeout(() => setMessage(null), forSeconds * 1000)
  }, [seconds])
  return [message, show]
}
