import { useEffect, useRef, useState } from 'react'

const prefersReduced = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Reveals text one character at a time. Pauses a little longer after punctuation, like a real typist. */
export function useTypewriter(text, { speed = 22, enabled = true, onDone } = {}) {
  const instant = !enabled || prefersReduced()
  const [count, setCount] = useState(instant ? text.length : 0)
  const doneRef = useRef(onDone)
  const timerRef = useRef()
  const finishedRef = useRef(false)
  doneRef.current = onDone

  const finish = () => {
    if (finishedRef.current) return
    finishedRef.current = true
    doneRef.current?.()
  }

  useEffect(() => {
    finishedRef.current = false
    if (instant) {
      setCount(text.length)
      return
    }
    setCount(0)
    let i = 0
    const tick = () => {
      i += 1
      setCount(i)
      if (i >= text.length) return finish()
      const ch = text[i - 1]
      const pause = '.!?'.includes(ch) ? speed * 12 : ',;:'.includes(ch) ? speed * 5 : speed
      timerRef.current = setTimeout(tick, pause * (0.6 + Math.random() * 0.8))
    }
    timerRef.current = setTimeout(tick, speed)
    return () => clearTimeout(timerRef.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, speed, instant])

  const skip = () => {
    if (count >= text.length) return
    clearTimeout(timerRef.current)
    setCount(text.length)
    finish()
  }

  return { shown: text.slice(0, count), done: count >= text.length, skip }
}
