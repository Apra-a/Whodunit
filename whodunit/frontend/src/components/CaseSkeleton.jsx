import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'

const LINES = [
  'Choosing a victim…',
  'Rounding up suspects…',
  'Giving everyone an alibi…',
  'Hiding the evidence…',
  'Deciding who’s lying…'
]

/** Full-screen loader while the Case Writer works: a sheet feeding through a typewriter. */
export default function CaseSkeleton({ theme }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % LINES.length), 2200)
    return () => clearInterval(t)
  }, [])

  return (
    <motion.div className="skeleton-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="status">
      <div className="skeleton-sheet">
        <div className="skeleton-sheet__head">Case in progress: {theme}</div>
        {Array.from({ length: 9 }, (_, n) => (
          <motion.div
            key={n}
            className="skeleton-line"
            style={{ width: `${55 + ((n * 23) % 40)}%` }}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: [0, 1, 1] }}
            transition={{ duration: 2.4, delay: n * 0.35, repeat: Infinity, repeatDelay: 1.2, times: [0, 0.5, 1] }}
          />
        ))}
      </div>
      <motion.p key={i} className="skeleton-status" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
        {LINES[i]}
      </motion.p>
    </motion.div>
  )
}
