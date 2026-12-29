import { useEffect, useState } from 'react'
import { animate as animateValue, motion } from 'framer-motion'

function Count({ to, delay = 0, run = true }) {
  const [n, setN] = useState(run ? 0 : to)
  useEffect(() => {
    if (!run) { setN(to); return }
    const c = animateValue(0, to, { duration: 0.9, delay, ease: 'easeOut', onUpdate: (v) => setN(Math.round(v)) })
    return () => c.stop()
  }, [to, delay, run])
  return <>{n}</>
}

/** A ledger of how the score was earned, so "807" means something. */
export default function ScoreBreakdown({ breakdown, cluesFound, cluesTotal, questionsUsed, maxQuestions, secondsLeft, animate = true }) {
  const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
  const rows = [
    { label: 'Right culprit', got: breakdown.verdict, max: 500, note: breakdown.verdict ? 'Named the killer' : 'Not this time' },
    { label: 'Questions to spare', got: breakdown.questions, max: 250, note: `${questionsUsed} of ${maxQuestions} used` },
    { label: 'Time on the clock', got: breakdown.time, max: 150, note: `${fmt(secondsLeft)} left` },
    { label: 'Evidence found', got: breakdown.evidence, max: 100, note: `${cluesFound} of ${cluesTotal} clues` }
  ]

  return (
    <div className="ledger">
      {rows.map((r, i) => (
        <motion.div
          key={r.label}
          className="ledger__row"
          initial={animate ? { opacity: 0, x: -10 } : false}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: animate ? 1.6 + i * 0.25 : 0 }}
        >
          <span className="ledger__label">{r.label}<small>{r.note}</small></span>
          <span className="ledger__dots" aria-hidden="true" />
          <span className="ledger__value"><Count to={r.got} delay={1.7 + i * 0.25} run={animate} /> / {r.max}</span>
        </motion.div>
      ))}
      <div className="ledger__row ledger__row--total">
        <span className="ledger__label">Total</span>
        <span className="ledger__dots" aria-hidden="true" />
        <span className="ledger__value"><Count to={breakdown.total} delay={2.8} run={animate} /> / {breakdown.max}</span>
      </div>
    </div>
  )
}
