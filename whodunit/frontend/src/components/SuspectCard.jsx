import { motion } from 'framer-motion'
import SketchPortrait from './SketchPortrait'

/** A sketch clipped to the case file. Each card sits at its own slight angle, as if pinned by hand. */
export default function SuspectCard({ suspect, index = 0, onClick, selected, questioned, nerves, disabled }) {
  const tilt = ((index * 37) % 7) - 3
  const rattled = nerves >= 50

  return (
    <motion.button
      type="button"
      className={`suspect-card ${selected ? 'is-selected' : ''}`}
      onClick={onClick}
      disabled={disabled}
      initial={{ opacity: 0, y: 30, rotate: tilt * 3 }}
      animate={{ opacity: 1, y: 0, rotate: tilt }}
      whileHover={disabled ? undefined : { rotate: 0, y: -6 }}
      whileTap={disabled ? undefined : { scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 220, damping: 20, delay: 0.25 + index * 0.08 }}
    >
      <span className="suspect-card__clip" aria-hidden="true" />
      <SketchPortrait suspect={suspect} size={130} nerves={nerves ?? 10} draw />
      <span className="suspect-card__name">{suspect.name}</span>
      <span className="suspect-card__role">{suspect.occupation}, {suspect.age}</span>
      <span className="suspect-card__rel">{suspect.relationToVictim}</span>
      <span className="suspect-card__foot">
        {questioned > 0 && <span>Questioned {questioned}×</span>}
        {rattled && <span className="suspect-card__rattled">{nerves >= 75 ? 'Sweating' : 'Rattled'}</span>}
      </span>
      {selected && (
        <svg className="suspect-card__circle" viewBox="0 0 200 240" aria-hidden="true">
          <motion.path
            d="M100 12 C 170 10, 192 70, 188 125 C 184 190, 140 230, 95 228 C 40 226, 8 180, 12 115 C 16 55, 50 14, 112 18"
            fill="none"
            stroke="var(--evidence)"
            strokeWidth="5"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.6, ease: 'easeInOut' }}
          />
        </svg>
      )}
    </motion.button>
  )
}
