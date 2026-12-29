import { motion } from 'framer-motion'

export default function ErrorNote({ message, onRetry }) {
  if (!message) return null
  return (
    <motion.div className="error-note" role="alert" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}>
      <span>{message}</span>
      {onRetry && <button className="btn-link" onClick={onRetry}>Try again</button>}
    </motion.div>
  )
}
