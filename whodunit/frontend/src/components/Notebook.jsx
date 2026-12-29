import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { casesApi } from '../api/whodunit'

/** Slide-out notebook: clues found so far plus your own notes, saved as you type. */
export default function Notebook({ caseId, clues, initialNotes, open, onClose, readOnly }) {
  const [notes, setNotes] = useState(initialNotes || '')
  const [saveState, setSaveState] = useState('saved')
  const timer = useRef()

  useEffect(() => setNotes(initialNotes || ''), [initialNotes])

  const onChange = (e) => {
    const value = e.target.value
    setNotes(value)
    setSaveState('saving')
    clearTimeout(timer.current)
    timer.current = setTimeout(async () => {
      try {
        await casesApi.saveNotes(caseId, value)
        setSaveState('saved')
      } catch {
        setSaveState('error')
      }
    }, 700)
  }

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="scrim" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.aside
            className="notebook"
            role="dialog"
            aria-label="Notebook"
            initial={{ x: '105%', rotate: 3 }}
            animate={{ x: 0, rotate: 0 }}
            exit={{ x: '105%', rotate: 3 }}
            transition={{ type: 'spring', stiffness: 200, damping: 26 }}
          >
            <div className="notebook__rings" aria-hidden="true" />
            <div className="notebook__head">
              <h2>Notebook</h2>
              <button className="btn-link" onClick={onClose}>Close</button>
            </div>

            <h3>Clues ({clues.length})</h3>
            {clues.length === 0 ? (
              <p className="muted">No clues yet. Question the suspects to find some.</p>
            ) : (
              <ul className="clue-list">
                {clues.map((c, i) => (
                  <motion.li key={c.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.05 }}>
                    <p>{c.text}</p>
                    <small>{c.source}</small>
                  </motion.li>
                ))}
              </ul>
            )}

            <h3>Your notes</h3>
            <textarea
              className="notebook__notes"
              value={notes}
              onChange={onChange}
              readOnly={readOnly}
              placeholder="Who’s lying? Write down what doesn’t add up."
              maxLength={5000}
            />
            <small className="muted">
              {saveState === 'saving' ? 'Saving…' : saveState === 'error' ? 'Couldn’t save. Keep typing to retry.' : 'Saved'}
            </small>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
