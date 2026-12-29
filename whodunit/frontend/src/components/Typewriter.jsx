import { useRef } from 'react'
import { useTypewriter } from '../hooks/useTypewriter'
import { playSfx } from '../hooks/useSound'

/**
 * Text that types itself out. Click to finish instantly.
 * highlight: { start, end } underlines that part of the text in pencil once it has been typed.
 */
export default function Typewriter({ text, speed, animate = true, onDone, className = '', as: Tag = 'p', sound = false, highlight }) {
  const typed = useRef(0)
  const { shown, done, skip } = useTypewriter(text, { speed, enabled: animate, onDone })

  if (sound && animate && shown.length > typed.current) {
    if (shown.length - typed.current >= 3 || done) {
      typed.current = shown.length
      if (!done) playSfx('key')
    }
  }

  let body = shown
  if (highlight && highlight.end > highlight.start) {
    const { start, end } = highlight
    const len = shown.length
    if (len > start) {
      body = (
        <>
          {shown.slice(0, start)}
          <mark className={`pencil ${len >= end ? 'is-complete' : ''}`}>
            {shown.slice(start, Math.min(end, len))}
            <svg className="pencil__line" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
              <path d="M1 6 C 20 3, 35 8, 55 5 S 85 3, 99 6" pathLength="1" />
            </svg>
          </mark>
          {shown.slice(end)}
        </>
      )
    }
  }

  return (
    <Tag className={`typewriter ${className}`} onClick={skip} aria-label={text}>
      <span aria-hidden="true">{body}</span>
      {!done && <span className="caret" aria-hidden="true" />}
    </Tag>
  )
}
