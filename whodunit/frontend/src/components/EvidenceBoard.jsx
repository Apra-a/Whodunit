import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import SketchPortrait from './SketchPortrait'

/**
 * A corkboard. Suspects and the crime scene are pinned along the top; every clue you find is pinned
 * below on an index card, with red string running back to whoever let it slip.
 * Newly found clues drop onto the board when you return to the case file.
 */
export default function EvidenceBoard({ suspects, clues, freshIds = [], cluesTotal }) {
  const boardRef = useRef(null)
  const nodeRefs = useRef({})
  const [strings, setStrings] = useState([])

  const setNode = (key) => (el) => { nodeRefs.current[key] = el }

  const measure = useCallback(() => {
    const board = boardRef.current
    if (!board) return
    const b = board.getBoundingClientRect()
    const next = clues.map((clue) => {
      const from = nodeRefs.current[`clue-${clue.id}`]
      const to = nodeRefs.current[`src-${clue.heldBy}`]
      if (!from || !to) return null
      const f = from.getBoundingClientRect()
      const t = to.getBoundingClientRect()
      const x1 = f.left + f.width / 2 - b.left
      const y1 = f.top + 8 - b.top
      const x2 = t.left + t.width / 2 - b.left
      const y2 = t.bottom - 10 - b.top
      const sag = Math.min(60, Math.abs(x2 - x1) * 0.15 + 18)
      return { id: clue.id, d: `M ${x1} ${y1} Q ${(x1 + x2) / 2} ${Math.max(y1, y2) + sag} ${x2} ${y2}`, fresh: freshIds.includes(clue.id) }
    }).filter(Boolean)
    setStrings(next)
  }, [clues, freshIds])

  useLayoutEffect(() => {
    measure()
    const ro = new ResizeObserver(measure)
    if (boardRef.current) ro.observe(boardRef.current)
    // Cards settle after their drop-in animation; measure again then.
    const t = setTimeout(measure, 900)
    return () => { ro.disconnect(); clearTimeout(t) }
  }, [measure])

  return (
    <div className="board-cork" ref={boardRef}>
      <div className="board-cork__sources">
        <div className="pin-card pin-card--scene" ref={setNode('src-scene')}>
          <span className="pushpin" aria-hidden="true" />
          <svg viewBox="0 0 60 60" className="scene-icon" aria-hidden="true">
            <path d="M14 46 C 10 40, 16 34, 22 36 C 24 28, 34 26, 38 32 C 44 28, 52 34, 48 42 C 50 48, 44 52, 38 50 C 34 54, 24 54, 20 50 C 16 52, 12 50, 14 46 Z" />
          </svg>
          <span>The scene</span>
        </div>
        {suspects.map((s) => (
          <div key={s.id} className="pin-card pin-card--suspect" ref={setNode(`src-${s.id}`)}>
            <span className="pushpin" aria-hidden="true" />
            <SketchPortrait suspect={s} size={64} alive={false} />
            <span>{s.name.split(' ')[0]}</span>
          </div>
        ))}
      </div>

      <div className="board-cork__clues">
        {clues.map((clue, i) => {
          const fresh = freshIds.includes(clue.id)
          const tilt = ((i * 53) % 9) - 4
          return (
            <motion.div
              key={clue.id}
              ref={setNode(`clue-${clue.id}`)}
              className={`index-card ${fresh ? 'is-fresh' : ''}`}
              initial={fresh ? { opacity: 0, scale: 1.35, rotate: tilt + 12, y: -30 } : { opacity: 0, rotate: tilt }}
              animate={{ opacity: 1, scale: 1, rotate: tilt, y: 0 }}
              transition={fresh ? { type: 'spring', stiffness: 260, damping: 15, delay: 0.5 + i * 0.12 } : { duration: 0.3, delay: 0.1 + i * 0.04 }}
            >
              <span className="pushpin pushpin--red" aria-hidden="true" />
              <p>{clue.text}</p>
              <small>{clue.source}</small>
              {fresh && <span className="index-card__new">New</span>}
            </motion.div>
          )
        })}
        {Array.from({ length: Math.max(0, cluesTotal - clues.filter((c) => c.heldBy !== 'scene').length) }, (_, i) => (
          <div key={`empty-${i}`} className="index-card index-card--empty" aria-hidden="true">
            <p>A clue someone is still keeping to themselves</p>
          </div>
        ))}
      </div>

      <svg className="board-cork__strings" aria-hidden="true">
        {strings.map((s) => (
          <motion.path
            key={s.id}
            d={s.d}
            initial={s.fresh ? { pathLength: 0 } : false}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.8, delay: s.fresh ? 1.1 : 0 }}
          />
        ))}
      </svg>
    </div>
  )
}
