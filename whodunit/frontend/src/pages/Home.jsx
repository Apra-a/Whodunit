import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { casesApi, leaderboardApi, profileApi } from '../api/whodunit'
import { useAuth } from '../context/AuthContext'
import { playSfx } from '../hooks/useSound'
import Page from '../components/Page'
import CaseSkeleton from '../components/CaseSkeleton'
import ErrorNote from '../components/ErrorNote'
import RankBadge from '../components/RankBadge'
import Stars from '../components/Stars'

const PLACES = ['a village wedding', 'a space station', 'a 1920s ocean liner', 'a snowed-in ski lodge', 'a monsoon tea estate', 'a museum after hours']

const URGENCY = [
  { value: 'Easy', stamp: 'Routine', note: '15 questions, 15 minutes. The killer gets nervous.' },
  { value: 'Medium', stamp: 'Urgent', note: '12 questions, 12 minutes. A fair fight.' },
  { value: 'Hard', stamp: 'Most urgent', note: '10 questions, 8 minutes. A cold, careful liar.' }
]

const STATUS = { Active: 'Open', Solved: 'Solved', Failed: 'Wrong suspect', Cold: 'Gone cold' }

function greeting() {
  const h = new Date().getHours()
  return h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

export default function Home() {
  const navigate = useNavigate()
  const { username } = useAuth()
  const [place, setPlace] = useState(PLACES[0])
  const [difficulty, setDifficulty] = useState('Medium')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')
  const [cases, setCases] = useState(null)
  const [board, setBoard] = useState([])
  const [profile, setProfile] = useState(null)
  const inputRef = useRef(null)

  useEffect(() => {
    casesApi.list().then(setCases).catch((e) => { setCases([]); setError(e.message) })
    leaderboardApi.top(6).then(setBoard).catch(() => {})
    profileApi.get().then(setProfile).catch(() => {})
  }, [])

  const theme = place.trim()

  const create = async () => {
    if (theme.length < 2) { inputRef.current?.focus(); return }
    playSfx('paper')
    setCreating(true)
    setError('')
    try {
      const c = await casesApi.create(theme, difficulty)
      navigate(`/cases/${c.id}`)
    } catch (e) {
      setError(e.message)
      setCreating(false)
    }
  }

  const chooseUrgency = (value) => {
    if (value === difficulty) return
    setDifficulty(value)
    playSfx('stamp')
  }

  return (
    <Page className="office">
      <AnimatePresence>{creating && <CaseSkeleton theme={theme} />}</AnimatePresence>

      <header className="office__head">
        <div>
          <h1 className="headline">{greeting()}, Detective {username}.</h1>
          <p className="lede">A telegram came in while you were out.</p>
        </div>
        {profile && <RankBadge career={profile.career} />}
      </header>

      <div className="office__desk">
        {/* The telegram: the theme is the blank in the message */}
        <motion.section
          className="telegram"
          initial={{ opacity: 0, rotate: -4, y: 30 }}
          animate={{ opacity: 1, rotate: -1.2, y: 0 }}
          transition={{ type: 'spring', stiffness: 110, damping: 15, delay: 0.15 }}
          aria-label="New case"
        >
          <div className="telegram__head">
            <span className="telegram__brand">Telegram</span>
            <span>Received {new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>
          </div>

          <p className="telegram__msg">
            Body found at{' '}
            <span className="telegram__blank">
              <input
                ref={inputRef}
                value={place}
                onChange={(e) => setPlace(e.target.value)}
                maxLength={120}
                aria-label="Where the body was found"
                style={{ width: `${Math.max(8, place.length + 1)}ch` }}
              />
            </span>
            . Come at once.
          </p>

          <p className="telegram__suggest">
            Or somewhere else:{' '}
            {PLACES.filter((p) => p !== place).slice(0, 4).map((p, i, arr) => (
              <span key={p}>
                <button className="link-inline" onClick={() => { setPlace(p); playSfx('key') }}>{p}</button>
                {i < arr.length - 1 ? ', ' : ''}
              </span>
            ))}
            . Or type your own.
          </p>

          <div className="urgency" role="radiogroup" aria-label="How urgent">
            {URGENCY.map((u) => {
              const on = difficulty === u.value
              return (
                <button key={u.value} role="radio" aria-checked={on} className={`urgency__opt ${on ? 'is-on' : ''}`} onClick={() => chooseUrgency(u.value)}>
                  <AnimatePresence>
                    {on && (
                      <motion.span
                        className="urgency__stamp"
                        initial={{ scale: 2.4, opacity: 0, rotate: -20 }}
                        animate={{ scale: 1, opacity: 1, rotate: -8 }}
                        exit={{ opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                      >
                        {u.stamp}
                      </motion.span>
                    )}
                  </AnimatePresence>
                  {!on && <span className="urgency__ghost">{u.stamp}</span>}
                  <span className="urgency__note">{u.note}</span>
                </button>
              )
            })}
          </div>

          <ErrorNote message={error} />
          <button className="btn btn--ink telegram__go" onClick={create} disabled={creating}>Take the case</button>
        </motion.section>

        <div className="office__side">
          {/* Filing cabinet: past cases */}
          <section className="cabinet" aria-label="Your case files">
            <div className="cabinet__folders">
              {cases === null ? (
                [0, 1, 2].map((i) => <div key={i} className="folder-tab folder-tab--ghost" />)
              ) : cases.length === 0 ? (
                <p className="cabinet__empty">Nothing filed yet. Your first case is on the telegram.</p>
              ) : (
                cases.slice(0, 12).map((c, i) => (
                  <motion.button
                    key={c.id}
                    className={`folder-tab status--${c.status.toLowerCase()}`}
                    style={{ '--i': i }}
                    initial={{ y: 60, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.35 + i * 0.06, type: 'spring', stiffness: 160, damping: 18 }}
                    onClick={() => { playSfx('paper'); navigate(`/cases/${c.id}`) }}
                  >
                    <span className="folder-tab__title">{c.title}</span>
                    <span className="folder-tab__meta">{c.theme}, {c.difficulty.toLowerCase()}</span>
                    <span className="folder-tab__status">
                      {c.stars ? <Stars count={c.stars} animate={false} size="sm" /> : STATUS[c.status]}
                    </span>
                  </motion.button>
                ))
              )}
            </div>
            <div className="cabinet__front">
              <span className="cabinet__label">Case files{cases?.length ? `, ${cases.length}` : ''}</span>
              <span className="cabinet__handle" aria-hidden="true" />
            </div>
          </section>

          {board.length > 0 && (
            <section className="clipping" aria-label="Best detectives">
              <h2>Yard’s finest</h2>
              <ol>
                {board.map((b) => (
                  <li key={b.username}>
                    <span className="clipping__name">{b.username}</span>
                    <span className="clipping__solved">{b.solved} of {b.played} solved</span>
                    <strong>{b.totalScore.toLocaleString()}</strong>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
      </div>
    </Page>
  )
}
