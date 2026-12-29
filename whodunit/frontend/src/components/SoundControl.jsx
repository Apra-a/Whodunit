import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useSoundSettings } from '../hooks/useSound'

/** A little gramophone in the top bar: music on/off, effects on/off, volume. */
export default function SoundControl() {
  const [settings, update] = useSoundSettings()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false)
    window.addEventListener('pointerdown', close)
    return () => window.removeEventListener('pointerdown', close)
  }, [open])

  return (
    <div className="sound" ref={ref}>
      <button
        className={`sound__btn ${settings.music ? 'is-playing' : ''}`}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Sound settings"
      >
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path d="M6 26 h14 v3 H6z" />
          <path d="M9 26 l3-8 h4 l3 8" fill="none" strokeWidth="2" />
          <path d="M14 18 L22 6 C 26 4, 30 8, 29 13 C 28 17, 24 19, 20 18 Z" className="sound__horn" />
          {settings.music && <g className="sound__notes"><path d="M5 10 v-5 l4-1 v5" /><circle cx="4" cy="10" r="1.6" /><circle cx="8" cy="9" r="1.6" /></g>}
        </svg>
        <span>{settings.music ? 'Music on' : 'Music'}</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            className="sound__panel"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
          >
            <label className="toggle">
              <input type="checkbox" checked={settings.music} onChange={(e) => update({ music: e.target.checked })} />
              <span>Rain and jazz</span>
            </label>
            <label className="toggle">
              <input type="checkbox" checked={settings.sfx} onChange={(e) => update({ sfx: e.target.checked })} />
              <span>Sound effects</span>
            </label>
            <label className="volume">
              <span>Volume</span>
              <input type="range" min="0" max="1" step="0.05" value={settings.volume} onChange={(e) => update({ volume: +e.target.value })} />
            </label>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
