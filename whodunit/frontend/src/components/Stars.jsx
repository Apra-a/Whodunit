import { motion } from 'framer-motion'
import { useEffect } from 'react'
import { playSfx } from '../hooks/useSound'

/** Up to five stars, stamped onto the page one by one. */
export default function Stars({ count, animate = true, size = 'lg', delay = 0.6 }) {
  useEffect(() => {
    if (!animate) return
    const timers = Array.from({ length: count }, (_, i) => setTimeout(() => playSfx('pin'), (delay + i * 0.22) * 1000 + 120))
    return () => timers.forEach(clearTimeout)
  }, [count, animate, delay])

  return (
    <div className={`stars stars--${size}`} role="img" aria-label={`${count} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => {
        const on = i < count
        return (
          <motion.svg
            key={i}
            viewBox="0 0 24 24"
            className={`star ${on ? 'star--on' : ''}`}
            initial={animate && on ? { scale: 2.2, opacity: 0, rotate: -30 } : false}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 16, delay: animate && on ? delay + i * 0.22 : 0 }}
            aria-hidden="true"
          >
            <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z" />
          </motion.svg>
        )
      })}
    </div>
  )
}
