import { motion } from 'framer-motion'

/**
 * Questions left, shown as a row of matches. Asking a question strikes one:
 * it flares, then burns down to a black stub.
 */
export default function MatchCounter({ left, max }) {
  return (
    <div className="matches" role="status" aria-label={`${left} of ${max} questions left`}>
      <div className="matches__row" aria-hidden="true">
        {Array.from({ length: max }, (_, i) => {
          const lit = i < left
          return (
            <motion.span
              key={i}
              className={`match ${lit ? 'match--fresh' : 'match--burnt'}`}
              initial={false}
              animate={lit ? { scaleY: 1 } : { scaleY: 0.62 }}
              transition={{ duration: 1.1, ease: 'easeIn' }}
            >
              <span className="match__head" />
              {!lit && <span className="match__smoke" />}
            </motion.span>
          )
        })}
      </div>
      <span className="matches__label">{left} {left === 1 ? 'question' : 'questions'} left</span>
    </div>
  )
}
