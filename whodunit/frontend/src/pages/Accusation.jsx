import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { casesApi } from '../api/whodunit'
import { useCaseClock } from '../hooks/useCaseClock'
import { playSfx } from '../hooks/useSound'
import Page from '../components/Page'
import SuspectCard from '../components/SuspectCard'
import SketchPortrait from '../components/SketchPortrait'
import Stamp from '../components/Stamp'
import Typewriter from '../components/Typewriter'
import ErrorNote from '../components/ErrorNote'
import CaseTimer from '../components/CaseTimer'
import Stars from '../components/Stars'
import ScoreBreakdown from '../components/ScoreBreakdown'
import RankBadge from '../components/RankBadge'

/** Builds one verdict shape from either a fresh API response or a closed case loaded later. */
function verdictFrom(c, response) {
  const r = c.result
  return {
    outcome: response?.outcome ?? c.status,
    accusedId: response ? response.accusedId : r?.accusedSuspectId,
    culpritId: response?.culpritId ?? c.solution?.culpritId,
    culpritName: response?.culpritName ?? c.solution?.culpritName,
    reveal: response?.reveal ?? r?.reveal ?? '',
    questionsUsed: response?.questionsUsed ?? r?.questionsUsed ?? 0,
    secondsLeft: response?.secondsLeft ?? r?.secondsLeft ?? 0,
    breakdown: response?.breakdown ?? r?.breakdown,
    cluesFound: r?.cluesFound ?? c.discoveredClues.filter((cl) => cl.heldBy !== 'scene').length,
    cluesTotal: r?.cluesTotal ?? c.cluesTotal,
    careerBefore: response?.careerBefore ?? null,
    careerAfter: response?.careerAfter ?? null,
    replay: !response
  }
}

export default function Accusation() {
  const { id } = useParams()
  const location = useLocation()
  const onExpire = useCaseClock(id)
  const [c, setC] = useState(null)
  const [selected, setSelected] = useState(null)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [response, setResponse] = useState(location.state?.verdict ?? null)

  useEffect(() => {
    casesApi.get(id).then(setC).catch((e) => setError(e.message))
  }, [id, response])

  useEffect(() => {
    if (location.state?.verdict) setResponse(location.state.verdict)
  }, [location.state])

  const accuse = async () => {
    setBusy(true)
    setError('')
    try {
      setResponse(await casesApi.accuse(id, selected))
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
      setConfirming(false)
    }
  }

  if (!c) return <Page>{error ? <ErrorNote message={error} /> : <div className="folder folder--loading" />}</Page>

  if (c.status !== 'Active' && c.solution) {
    return <Verdict c={c} v={verdictFrom(c, response)} />
  }
  if (response) return <Page><div className="folder folder--loading" /></Page> // refreshing after the verdict

  const nameOf = (sid) => c.suspects.find((s) => s.id === sid)?.name ?? ''

  return (
    <Page className="accuse">
      <div className="casefile__bar">
        <Link to={`/cases/${id}`} className="btn-link">Back to the case file</Link>
        <CaseTimer secondsLeft={c.secondsLeft} limit={c.timeLimitSeconds} onExpire={onExpire} />
      </div>
      <h1 className="headline">Who did it?</h1>
      <p className="lede">You only get one accusation. Circle your suspect.</p>

      <div className="suspect-grid suspect-grid--dark">
        {c.suspects.map((s, i) => (
          <SuspectCard key={s.id} suspect={s} index={i} nerves={c.nerves[s.id]} selected={selected === s.id}
            onClick={() => { setSelected(s.id); playSfx('key') }} disabled={busy} />
        ))}
      </div>

      <ErrorNote message={error} />

      <AnimatePresence mode="wait">
        {busy ? (
          <motion.p key="busy" className="accuse__busy" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            The room goes quiet. Everyone turns to look at {nameOf(selected)}…
          </motion.p>
        ) : confirming ? (
          <motion.div key="confirm" className="accuse__confirm" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <p>Accuse {nameOf(selected)} of murder? This closes the case.</p>
            <button className="btn btn--evidence" onClick={accuse}>Accuse {nameOf(selected).split(' ')[0]}</button>
            <button className="btn-link" onClick={() => setConfirming(false)}>Not yet</button>
          </motion.div>
        ) : (
          <motion.div key="pick" className="accuse__confirm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button className="btn btn--evidence" disabled={!selected} onClick={() => setConfirming(true)}>
              {selected ? `Accuse ${nameOf(selected).split(' ')[0]}` : 'Circle a suspect first'}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </Page>
  )
}

function Verdict({ c, v }) {
  const [revealDone, setRevealDone] = useState(v.replay || !v.reveal.trim())
  const culprit = c.suspects.find((s) => s.id === v.culpritId)
  const accusedName = c.suspects.find((s) => s.id === v.accusedId)?.name
  const cold = v.outcome === 'Cold'
  const solved = v.outcome === 'Solved'
  const promoted = v.careerBefore && v.careerAfter && v.careerBefore.rank !== v.careerAfter.rank

  useEffect(() => {
    if (v.replay) return
    playSfx(cold ? 'cold' : 'reveal')
    const t1 = setTimeout(() => playSfx('stamp'), 450)
    const t2 = promoted ? setTimeout(() => playSfx('rankup'), 3600) : null
    return () => { clearTimeout(t1); if (t2) clearTimeout(t2) }
  }, [v.replay, cold, promoted])

  const headline = solved ? 'You got them.' : cold ? 'The trail went cold.' : 'The killer walks free.'
  const stampText = solved ? 'Guilty' : cold ? 'Gone cold' : 'Wrong suspect'
  const paragraphs = v.reveal.split(/\n\s*\n/).filter(Boolean)

  return (
    <Page className={`verdict ${cold ? 'verdict--cold' : ''}`}>
      {cold && <div className={`frost ${v.replay ? 'frost--still' : ''}`} aria-hidden="true" />}
      <motion.div
        className="folder verdict__sheet"
        initial={v.replay ? false : { x: 0 }}
        animate={v.replay ? undefined : { x: [0, -8, 7, -4, 2, 0] }}
        transition={{ delay: 0.45, duration: 0.4 }}
      >
        <div className="folder__tab">Verdict</div>

        <div className="verdict__top">
          <div className="verdict__photo">
            {culprit && <SketchPortrait suspect={culprit} size={190} nerves={solved ? 95 : 15} draw={!v.replay} />}
            <Stamp text={stampText} tone={solved ? 'evidence' : 'ink'} delay={v.replay ? 0 : 0.25} />
          </div>
          <div className="verdict__summary">
            <h1 className="headline headline--ink">{headline}</h1>
            <p className="typed">
              {cold
                ? <>The clock ran out before you named anyone. The killer was <strong>{v.culpritName}</strong>.</>
                : <>You accused <strong>{accusedName}</strong>. The killer was <strong>{v.culpritName}</strong>.</>}
            </p>
            {v.breakdown && (
              <div className="rating">
                <Stars count={v.breakdown.stars} animate={!v.replay} />
                <span className="rating__title">{v.breakdown.rating}</span>
                <span className="rating__score">{v.breakdown.total} <small>out of {v.breakdown.max}</small></span>
              </div>
            )}
          </div>
        </div>

        {v.breakdown && (
          <ScoreBreakdown
            breakdown={v.breakdown}
            cluesFound={v.cluesFound}
            cluesTotal={v.cluesTotal}
            questionsUsed={v.questionsUsed}
            maxQuestions={c.maxQuestions}
            secondsLeft={v.secondsLeft}
            animate={!v.replay}
          />
        )}

        {v.careerAfter && (
          <div className="career">
            <AnimatePresence>
              {promoted && (
                <motion.p className="career__promo" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 3.6 }}>
                  Promoted to {v.careerAfter.rank}
                </motion.p>
              )}
            </AnimatePresence>
            <RankBadge career={v.careerAfter} from={v.careerBefore} animate />
          </div>
        )}

        <div className="reveal">
          {paragraphs.map((para, i) =>
            v.replay
              ? <p key={i} className="typed">{para}</p>
              : <RevealParagraph key={i} index={i} text={para} last={i === paragraphs.length - 1} onDone={() => setRevealDone(true)} />
          )}
        </div>

        <AnimatePresence>
          {revealDone && (
            <motion.div className="verdict__actions" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <Link to={`/cases/${c.id}`} className="btn btn--ghost-ink">Review the case file</Link>
              <Link to="/" className="btn btn--ink">Take another case</Link>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </Page>
  )
}

/** Paragraphs type one after another, after the score has been tallied. */
function RevealParagraph({ text, index, last, onDone }) {
  const [start, setStart] = useState(false)
  useEffect(() => {
    if (index === 0) {
      const t = setTimeout(() => setStart(true), 3800)
      return () => clearTimeout(t)
    }
    const onPrev = (e) => e.detail === index - 1 && setStart(true)
    window.addEventListener('reveal:para', onPrev)
    return () => window.removeEventListener('reveal:para', onPrev)
  }, [index])

  if (!start) return null
  return (
    <Typewriter
      className="typed"
      text={text}
      speed={16}
      sound
      onDone={() => {
        window.dispatchEvent(new CustomEvent('reveal:para', { detail: index }))
        if (last) onDone()
      }}
    />
  )
}
