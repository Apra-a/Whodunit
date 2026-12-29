import { motion } from 'framer-motion'

const LEVELS = [
  { max: 24, label: 'Calm' },
  { max: 49, label: 'Uneasy' },
  { max: 74, label: 'Rattled' },
  { max: 100, label: 'Sweating' }
]

/** A heartbeat trace: the more rattled the suspect, the faster and sharper it beats. */
export default function NervesMeter({ value = 10, compact = false }) {
  const level = LEVELS.find((l) => value <= l.max) ?? LEVELS[3]
  const bpm = 60 + value * 0.9
  const amp = 8 + value * 0.09
  // One heartbeat is 60 units wide; four of them scroll past a 120-unit window.
  const beat = [[0, 20], [18, 20], [22, 20 - amp * 0.25], [26, 20], [30, 20], [33, 20 + amp * 0.3], [37, 20 - amp], [41, 20 + amp * 0.5], [45, 20], [60, 20]]
  const trace = [0, 60, 120, 180]
    .flatMap((offset) => beat.map(([x, y]) => [x + offset, y]))
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(' ')

  return (
    <div className={`nerves nerves--${level.label.toLowerCase()} ${compact ? 'nerves--compact' : ''}`} aria-label={`Nerves: ${level.label}`}>
      {!compact && <span className="nerves__label">Nerves</span>}
      <motion.svg
        key={level.label}
        className="nerves__trace"
        viewBox="0 0 120 40"
        preserveAspectRatio="none"
        initial={{ x: 0 }}
        animate={{ x: [0, -3, 3, -2, 0] }}
        transition={{ duration: 0.4 }}
        aria-hidden="true"
      >
        <g className="nerves__scroll" style={{ animationDuration: `${(60 / bpm).toFixed(2)}s` }}>
          <path d={trace} />
        </g>
      </motion.svg>
      <span className="nerves__state">{level.label}</span>
    </div>
  )
}
