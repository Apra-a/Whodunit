import { useEffect, useRef, useState } from 'react'
import { playSfx } from '../hooks/useSound'

/**
 * The hard countdown, drawn as a stopwatch. The server's number of seconds left is the truth;
 * the browser only counts down between updates. In the last minute it turns red and ticks.
 */
export default function CaseTimer({ secondsLeft, limit, running = true, onExpire, compact = false }) {
  const endAt = useRef(Date.now() + secondsLeft * 1000)
  const fired = useRef(false)
  const [left, setLeft] = useState(secondsLeft)

  useEffect(() => {
    endAt.current = Date.now() + secondsLeft * 1000
    setLeft(secondsLeft)
    if (secondsLeft > 0) fired.current = false
  }, [secondsLeft])

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => {
      const s = Math.max(0, Math.ceil((endAt.current - Date.now()) / 1000))
      setLeft((prev) => {
        if (s !== prev && s > 0 && s <= 60) playSfx(s % 2 ? 'tick' : 'tock')
        return s
      })
      if (s <= 0 && !fired.current) {
        fired.current = true
        onExpire?.()
      }
    }, 250)
    return () => clearInterval(id)
  }, [running, onExpire])

  const mm = Math.floor(left / 60)
  const ss = String(left % 60).padStart(2, '0')
  const frac = limit ? left / limit : 0
  const urgent = running && left <= 60
  const R = 20
  const C = 2 * Math.PI * R

  return (
    <div
      className={`timer ${urgent ? 'timer--urgent' : ''} ${compact ? 'timer--compact' : ''}`}
      role="timer"
      aria-live={left <= 10 ? 'assertive' : 'off'}
      aria-label={`${mm} minutes ${ss} seconds left`}
    >
      <svg className="timer__watch" viewBox="0 0 50 56" aria-hidden="true">
        <rect x="21" y="0" width="8" height="5" rx="1.5" className="timer__crown" />
        <circle cx="25" cy="30" r="24" className="timer__case" />
        <circle cx="25" cy="30" r={R} className="timer__track" />
        <circle
          cx="25" cy="30" r={R}
          className="timer__arc"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - frac)}
          transform="rotate(-90 25 30)"
        />
        <line x1="25" y1="30" x2="25" y2="14" className="timer__hand" style={{ transform: `rotate(${-(1 - frac) * 360}deg)`, transformOrigin: '25px 30px' }} />
        <circle cx="25" cy="30" r="2" className="timer__pin" />
      </svg>
      <div className="timer__text">
        <span className="timer__digits">{mm}:{ss}</span>
        {!compact && <span className="timer__label">{running ? 'before the trail goes cold' : 'clock stopped'}</span>}
      </div>
    </div>
  )
}
