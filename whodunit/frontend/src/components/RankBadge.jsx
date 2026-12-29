import { motion } from 'framer-motion'

/** A brass detective's badge with the current rank, plus progress to the next one. */
export default function RankBadge({ career, from, animate = false }) {
  const span = career.nextRankAt ? career.nextRankAt - career.rankStartsAt : 1
  const pct = career.nextRankAt ? Math.min(100, ((career.points - career.rankStartsAt) / span) * 100) : 100
  const fromPct = from && from.rank === career.rank && career.nextRankAt
    ? Math.min(100, ((from.points - career.rankStartsAt) / span) * 100)
    : 0

  return (
    <div className="rank">
      <svg className="rank__badge" viewBox="0 0 64 72" aria-hidden="true">
        <path d="M32 2 L58 12 L56 40 C 54 56, 42 66, 32 70 C 22 66, 10 56, 8 40 L6 12 Z" className="rank__shield" />
        <path d="M32 8 L52 16 L50 39 C 48 52, 40 60, 32 63 C 24 60, 16 52, 14 39 L12 16 Z" className="rank__inner" />
        <path d="M32 22 l3.4 7 7.6.9-5.6 5.2 1.5 7.6L32 38.9l-6.9 3.8 1.5-7.6-5.6-5.2 7.6-.9z" className="rank__star" />
      </svg>
      <div className="rank__info">
        <span className="rank__title">{career.rank}</span>
        <div className="rank__bar" aria-hidden="true">
          <motion.span
            className="rank__fill"
            initial={{ width: `${animate ? fromPct : pct}%` }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 1.4, delay: animate ? 3.2 : 0, ease: 'easeOut' }}
          />
        </div>
        <span className="rank__next">
          {career.nextRank
            ? `${career.points.toLocaleString()} points, ${(career.nextRankAt - career.points).toLocaleString()} to ${career.nextRank}`
            : `${career.points.toLocaleString()} points, top rank reached`}
        </span>
      </div>
    </div>
  )
}
