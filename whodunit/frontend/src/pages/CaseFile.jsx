import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { casesApi } from '../api/whodunit'
import { useCaseClock } from '../hooks/useCaseClock'
import { playSfx } from '../hooks/useSound'
import Page from '../components/Page'
import SuspectCard from '../components/SuspectCard'
import MatchCounter from '../components/MatchCounter'
import Notebook from '../components/Notebook'
import Typewriter from '../components/Typewriter'
import ErrorNote from '../components/ErrorNote'
import CaseTimer from '../components/CaseTimer'
import EvidenceBoard from '../components/EvidenceBoard'

const seenKey = (id) => `whodunit_seen_${id}`

export default function CaseFile() {
  const { id } = useParams()
  const navigate = useNavigate()
  const onExpire = useCaseClock(id)
  const [c, setC] = useState(null)
  const [error, setError] = useState('')
  const [notebookOpen, setNotebookOpen] = useState(false)
  const [freshIds, setFreshIds] = useState([])

  const load = () => {
    setError('')
    casesApi.get(id).then((data) => {
      setC(data)
      // Clues found since you last looked at the board drop onto it now.
      let seen = []
      try { seen = JSON.parse(localStorage.getItem(seenKey(id)) || '[]') } catch { /* ignore */ }
      const isFirstVisit = !localStorage.getItem(seenKey(id))
      const fresh = isFirstVisit ? [] : data.discoveredClues.map((cl) => cl.id).filter((cid) => !seen.includes(cid))
      setFreshIds(fresh)
      if (fresh.length) setTimeout(() => playSfx('pin'), 900)
      localStorage.setItem(seenKey(id), JSON.stringify(data.discoveredClues.map((cl) => cl.id)))
    }).catch((e) => setError(e.message))
  }
  useEffect(load, [id])

  const asked = useMemo(() => {
    const counts = {}
    c?.messages.forEach((m) => { if (m.role === 'Detective') counts[m.suspectId] = (counts[m.suspectId] || 0) + 1 })
    return counts
  }, [c])

  if (error) return <Page><ErrorNote message={error} onRetry={load} /></Page>
  if (!c) return <Page><div className="folder folder--loading" /></Page>

  const active = c.status === 'Active'

  return (
    <Page className="casefile">
      <div className="casefile__bar">
        <Link to="/" className="btn-link">Back to the office</Link>
        {active && <CaseTimer secondsLeft={c.secondsLeft} limit={c.timeLimitSeconds} onExpire={onExpire} />}
        <div className="casefile__actions">
          <button className="btn btn--ghost" onClick={() => setNotebookOpen(true)}>Notebook ({c.discoveredClues.length})</button>
          <button className="btn btn--evidence" onClick={() => navigate(`/cases/${id}/accuse`)}>
            {active ? 'Make an accusation' : 'See the verdict'}
          </button>
        </div>
      </div>

      <div className="folder-open">
        <motion.div
          className="folder-cover"
          initial={{ rotateX: 0 }}
          animate={{ rotateX: -178 }}
          transition={{ duration: 1, ease: [0.65, 0, 0.35, 1], delay: 0.15 }}
          onAnimationStart={() => playSfx('paper')}
          aria-hidden="true"
        >
          <span>{c.title}</span>
        </motion.div>

        <div className="folder casefile__sheet">
          <div className="folder__tab">Case file</div>
          <header className="casefile__head">
            <h1 className="headline headline--ink">{c.title}</h1>
            <MatchCounter left={c.questionsLeft} max={c.maxQuestions} />
          </header>

          <div className="casefile__grid">
            <section>
              <h2 className="label">The scene</h2>
              <p className="typed"><strong>{c.setting.place}</strong>, {c.setting.time}</p>
              <Typewriter className="typed" text={c.setting.description} speed={14} />
            </section>
            <section className="victim">
              <h2 className="label">The victim</h2>
              <p className="typed"><strong>{c.victim.name}</strong>. {c.victim.description}</p>
              <dl className="facts">
                <dt>Cause of death</dt><dd>{c.victim.causeOfDeath}</dd>
                <dt>Time of death</dt><dd>{c.victim.timeOfDeath}</dd>
                <dt>Found by</dt><dd>{c.victim.foundBy}</dd>
              </dl>
            </section>
          </div>

          {c.publicFacts.length > 0 && (
            <section>
              <h2 className="label">What everyone knows</h2>
              <ul className="typed-list">{c.publicFacts.map((f, i) => <li key={i}>{f}</li>)}</ul>
            </section>
          )}

          <section>
            <h2 className="label">Suspects</h2>
            <p className="muted-ink">{active ? 'Choose someone to question. Watch who starts to sweat.' : 'This case is closed.'}</p>
            <div className="suspect-grid">
              {c.suspects.map((s, i) => (
                <SuspectCard
                  key={s.id}
                  suspect={s}
                  index={i}
                  questioned={asked[s.id] || 0}
                  nerves={c.nerves[s.id]}
                  onClick={() => navigate(`/cases/${id}/suspects/${s.id}`)}
                />
              ))}
            </div>
          </section>

          <section>
            <h2 className="label">Evidence board</h2>
            <p className="muted-ink">
              {c.discoveredClues.filter((cl) => cl.heldBy !== 'scene').length} of {c.cluesTotal} hidden clues found.
              The string shows who let each one slip.
            </p>
            <EvidenceBoard suspects={c.suspects} clues={c.discoveredClues} freshIds={freshIds} cluesTotal={c.cluesTotal} />
          </section>
        </div>
      </div>

      <Notebook caseId={id} clues={c.discoveredClues} initialNotes={c.notes} open={notebookOpen} onClose={() => setNotebookOpen(false)} />
    </Page>
  )
}
