import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { casesApi } from '../api/whodunit'
import { useCaseClock } from '../hooks/useCaseClock'
import { playSfx } from '../hooks/useSound'
import Page from '../components/Page'
import SketchPortrait from '../components/SketchPortrait'
import MatchCounter from '../components/MatchCounter'
import TypingBubble from '../components/TypingBubble'
import Typewriter from '../components/Typewriter'
import Notebook from '../components/Notebook'
import ErrorNote from '../components/ErrorNote'
import CaseTimer from '../components/CaseTimer'
import NervesMeter from '../components/NervesMeter'

const STARTERS = ['Where were you when it happened?', 'How did you know the victim?', 'Did you see anyone else nearby?']

function highlightRange(text, quote) {
  if (!quote) return null
  const start = text.toLowerCase().indexOf(quote.toLowerCase())
  return start < 0 ? null : { start, end: start + quote.length }
}

/** The luggage tag that hangs under a reply when a suspect lets a clue slip. */
function EvidenceTag({ clue, fresh, onOpen }) {
  useEffect(() => { if (fresh) playSfx('clue') }, [fresh])
  return (
    <motion.button
      className="evidence-tag"
      onClick={onOpen}
      initial={fresh ? { opacity: 0, rotate: -14, y: -10 } : false}
      animate={{ opacity: 1, rotate: -3, y: 0 }}
      transition={{ type: 'spring', stiffness: 220, damping: 12 }}
    >
      <span className="evidence-tag__hole" aria-hidden="true" />
      <span className="evidence-tag__label">Pinned to your evidence board</span>
      <span className="evidence-tag__text">{clue.text}</span>
    </motion.button>
  )
}

export default function Interrogation() {
  const { id, suspectId } = useParams()
  const navigate = useNavigate()
  const onExpire = useCaseClock(id)
  const [c, setC] = useState(null)
  const [messages, setMessages] = useState([])
  const [question, setQuestion] = useState('')
  const [waiting, setWaiting] = useState(false)
  const [error, setError] = useState('')
  const [freshId, setFreshId] = useState(null)
  const [typedIds, setTypedIds] = useState([])
  const [notebookOpen, setNotebookOpen] = useState(false)
  const scrollRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    setFreshId(null)
    casesApi.get(id).then((data) => {
      setC(data)
      setMessages(data.messages.filter((m) => m.suspectId === suspectId))
    }).catch((e) => setError(e.message))
  }, [id, suspectId])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, waiting, typedIds])

  if (error && !c) return <Page><ErrorNote message={error} /></Page>
  if (!c) return <Page><div className="folder folder--loading" /></Page>

  const suspect = c.suspects.find((s) => s.id === suspectId)
  if (!suspect) return <Page><ErrorNote message="This suspect isn’t in the case." /></Page>

  const first = suspect.name.split(' ')[0]
  const active = c.status === 'Active'
  const canAsk = active && c.questionsLeft > 0 && !waiting
  const nerves = c.nerves[suspectId] ?? 10
  const clueById = Object.fromEntries(c.discoveredClues.map((cl) => [cl.id, cl]))

  const ask = async (text) => {
    const q = (text ?? question).trim()
    if (q.length < 2 || !canAsk) return
    setError('')
    setQuestion('')
    playSfx('match')
    const tempId = `tmp-${Date.now()}`
    setMessages((m) => [...m, { id: tempId, role: 'Detective', text: q }])
    setWaiting(true)
    try {
      const res = await casesApi.ask(id, suspectId, q)
      const replyId = `r-${Date.now()}`
      const clue = res.newClues[0]
      setMessages((m) => [...m, { id: replyId, role: 'Suspect', text: res.reply, clueId: clue?.id ?? null, clueQuote: res.clueQuote }])
      setFreshId(replyId)
      setC((prev) => ({
        ...prev,
        questionsLeft: res.questionsLeft,
        secondsLeft: res.secondsLeft,
        nerves: { ...prev.nerves, [suspectId]: res.nerves },
        discoveredClues: [...prev.discoveredClues, ...res.newClues]
      }))
    } catch (e) {
      setMessages((m) => m.filter((x) => x.id !== tempId))
      if (e.status === 409) { onExpire(); return }
      setQuestion(q)
      setError(e.message)
    } finally {
      setWaiting(false)
      inputRef.current?.focus()
    }
  }

  return (
    <Page className="interro">
      <div className="casefile__bar">
        <Link to={`/cases/${id}`} className="btn-link">Back to the case file</Link>
        {active && <CaseTimer secondsLeft={c.secondsLeft} limit={c.timeLimitSeconds} onExpire={onExpire} />}
        <div className="casefile__actions">
          <button className="btn btn--ghost" onClick={() => setNotebookOpen(true)}>Notebook ({c.discoveredClues.length})</button>
          <button className="btn btn--evidence" onClick={() => navigate(`/cases/${id}/accuse`)}>Make an accusation</button>
        </div>
      </div>

      <div className="interro__layout">
        <aside className="interro__subject">
          <motion.div
            key={suspectId}
            className="mugshot"
            initial={{ opacity: 0, scale: 0.92, rotate: -4 }}
            animate={{ opacity: 1, scale: 1, rotate: -2 }}
            transition={{ type: 'spring', stiffness: 140, damping: 14 }}
          >
            <SketchPortrait suspect={suspect} size={210} nerves={nerves} draw />
          </motion.div>
          <h1 className="subject-name">{suspect.name}</h1>
          <p className="subject-role">{suspect.occupation}, {suspect.age}</p>
          <p className="subject-desc">{suspect.publicDescription}</p>
          <p className="subject-rel">{suspect.relationToVictim}</p>
          <NervesMeter value={nerves} />
          <MatchCounter left={c.questionsLeft} max={c.maxQuestions} />

          <nav className="others" aria-label="Other suspects">
            {c.suspects.filter((s) => s.id !== suspectId).map((s) => (
              <Link key={s.id} to={`/cases/${id}/suspects/${s.id}`} className="others__link" title={`Question ${s.name}`}>
                <SketchPortrait suspect={s} size={46} nerves={c.nerves[s.id]} alive={false} />
                <span>{s.name.split(' ')[0]}</span>
              </Link>
            ))}
          </nav>
        </aside>

        <section className="interro__room">
          <div className="room__lamp" aria-hidden="true" />
          <div className="chat" ref={scrollRef} aria-live="polite">
            {messages.length === 0 && (
              <p className="chat__empty">{first} sits down across the table and waits. Ask your first question.</p>
            )}
            {messages.map((m) => {
              if (m.role === 'Detective') {
                return (
                  <motion.div key={m.id} className="bubble bubble--you" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                    <p>{m.text}</p>
                  </motion.div>
                )
              }
              const fresh = m.id === freshId
              const clue = m.clueId ? clueById[m.clueId] : null
              const showTag = clue && (!fresh || typedIds.includes(m.id))
              return (
                <div key={m.id} className="exchange">
                  <motion.div className="bubble bubble--suspect" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                    <Typewriter
                      as="p"
                      text={m.text}
                      animate={fresh}
                      speed={18}
                      sound={fresh}
                      highlight={highlightRange(m.text, m.clueQuote)}
                      onDone={() => fresh && setTypedIds((t) => [...t, m.id])}
                    />
                  </motion.div>
                  {showTag && <EvidenceTag clue={clue} fresh={fresh} onOpen={() => setNotebookOpen(true)} />}
                </div>
              )
            })}
            <AnimatePresence>{waiting && <TypingBubble name={suspect.name} />}</AnimatePresence>
          </div>

          <ErrorNote message={error} onRetry={error && question ? () => ask(question) : undefined} />

          {active && c.questionsLeft > 0 ? (
            <>
              {messages.length === 0 && (
                <div className="starters">
                  {STARTERS.map((s) => <button key={s} className="chip chip--ink" onClick={() => ask(s)} disabled={!canAsk}>{s}</button>)}
                </div>
              )}
              <form className="ask" onSubmit={(e) => { e.preventDefault(); ask() }}>
                <input
                  ref={inputRef}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder={`Ask ${first} something…`}
                  maxLength={300}
                  disabled={!canAsk}
                  aria-label="Your question"
                />
                <button className="btn btn--ink" disabled={!canAsk || question.trim().length < 2}>Ask</button>
              </form>
            </>
          ) : (
            <div className="out-of-matches">
              <p>{active ? 'Your last match has burned out. No more questions.' : 'This case is closed.'}</p>
              <button className="btn btn--evidence" onClick={() => navigate(`/cases/${id}/accuse`)}>
                {active ? 'Make an accusation' : 'See the verdict'}
              </button>
            </div>
          )}
        </section>
      </div>

      <Notebook caseId={id} clues={c.discoveredClues} initialNotes={c.notes} open={notebookOpen} onClose={() => setNotebookOpen(false)} />
    </Page>
  )
}
