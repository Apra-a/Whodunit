import { motion } from 'framer-motion'

export default function TypingBubble({ name }) {
  return (
    <motion.div
      className="bubble bubble--suspect bubble--typing"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      aria-live="polite"
      aria-label={`${name} is answering`}
    >
      <span className="dot" />
      <span className="dot" />
      <span className="dot" />
    </motion.div>
  )
}
