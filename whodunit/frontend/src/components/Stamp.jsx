import { motion } from 'framer-motion'

/** The verdict stamp. Slams down, overshoots, settles; the page shakes once on impact. */
export default function Stamp({ text, tone = 'evidence', delay = 0.2 }) {
  return (
    <motion.div
      className={`stamp stamp--${tone}`}
      initial={{ scale: 3, opacity: 0, rotate: -24 }}
      animate={{ scale: 1, opacity: 1, rotate: -12 }}
      transition={{ type: 'spring', stiffness: 400, damping: 18, delay }}
    >
      {text}
    </motion.div>
  )
}
