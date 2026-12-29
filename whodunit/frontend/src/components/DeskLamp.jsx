import { useEffect, useRef } from 'react'

/**
 * The signature effect: a warm pool of lamplight on the green desk that drifts toward the cursor,
 * with a rare, brief flicker. Pure CSS variables, so it costs almost nothing.
 */
export default function DeskLamp() {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let target = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.3 }
    let pos = { ...target }
    let raf

    const onMove = (e) => {
      const p = e.touches?.[0] ?? e
      target = { x: p.clientX, y: p.clientY }
    }
    const loop = () => {
      pos.x += (target.x - pos.x) * 0.08
      pos.y += (target.y - pos.y) * 0.08
      el.style.setProperty('--lx', `${pos.x}px`)
      el.style.setProperty('--ly', `${pos.y}px`)
      raf = requestAnimationFrame(loop)
    }

    el.style.setProperty('--lx', `${pos.x}px`)
    el.style.setProperty('--ly', `${pos.y}px`)
    if (!reduced) {
      window.addEventListener('pointermove', onMove)
      raf = requestAnimationFrame(loop)
    }
    return () => {
      window.removeEventListener('pointermove', onMove)
      cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <div ref={ref} className="desk" aria-hidden="true">
      <div className="desk__felt" />
      <div className="desk__light" />
      <div className="desk__grain" />
    </div>
  )
}
