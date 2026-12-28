import { useState } from 'react'
import { Practice, Prose, Question, Working } from './Problem.jsx'
import { GLOSSARY, HELP } from './lessons/temperatureGlossary.js'
import { KINDS, mark } from './lessons/temperatureProblems.js'
import { allDone, kindsOf } from './progress.js'

export function shuffle(list, random = Math.random) {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]] }
  return out
}

/** Every kind of problem in the lesson, mixed, so you also have to see which idea it needs. */
export function ProblemSet({ lesson, progress, update, lookUp }) {
  const [order] = useState(() => shuffle(kindsOf(lesson)))
  const left = order.filter(kind => !progress.set[kind]).length
  return (
    <>
      <h1>Problem set</h1>
      <Prose>{'These are the same kinds of problem you practised, in mixed order. Nothing says which idea a problem needs: seeing that is half of the work. Use a pencil. The words above each problem open the glossary beside it, and using that is fine. "I\'m stuck" shows the working, and then you get another one to solve on your own.'}</Prose>
      <p className="ml-count">{left === 0 ? 'All solved.' : `${order.length - left} of ${order.length} solved alone`}</p>
      {order.map((kind, i) => <Practice key={kind} kind={kind} title={`Problem ${i + 1}`} words={<p className="ml-words">Look up: {HELP[kind].map(id => <button key={id} type="button" className="ml-link" onClick={() => lookUp(id)}>{GLOSSARY.find(entry => entry.id === id).term}</button>)}</p>} done={progress.set[kind]} onDone={(k) => update(p => ({ ...p, set: { ...p.set, [k]: true } }))} />)}
    </>
  )
}

/**
 * The test on a lesson. It's taken in the lesson after it, so there has been time to forget:
 * `lesson` and `progress` are the earlier lesson's. One question of each kind, no notes, one try.
 */
export function Test({ lesson, progress, update, running, setRunning }) {
  const kinds = kindsOf(lesson)
  const [sheet, setSheet] = useState([])
  const [answers, setAnswers] = useState([])
  const [given, setGiven] = useState('')
  const [fixed, setFixed] = useState({})
  const stepOf = (kind) => lesson.steps.find(step => step.problems.includes(kind))
  const passed = allDone(kinds, progress.test)
  const missed = progress.missed.filter(kind => kinds.includes(kind) && !progress.test[kind])

  const start = (which) => {
    setSheet(shuffle(which).map(kind => ({ kind, problem: KINDS[kind].make(Math.random) })))
    setAnswers([]); setGiven(''); setFixed({}); setRunning(true)
  }
  const [unread, setUnread] = useState(null)
  const submit = () => {
    const { kind, problem } = sheet[answers.length], result = mark(problem, given)
    if (result.unread) { setUnread(result.say); return }
    const next = [...answers, { kind, given, ...result }]
    setAnswers(next); setGiven(''); setUnread(null)
    if (next.length < sheet.length) return
    setRunning(false)
    update(p => ({ ...p, test: { ...p.test, ...Object.fromEntries(next.filter(a => a.right).map(a => [a.kind, true])) }, missed: next.filter(a => !a.right).map(a => a.kind) }))
  }

  if (running && sheet[answers.length]) return (
    <>
      <h1>Test</h1>
      <p className="ml-count">Question {answers.length + 1} of {sheet.length}. The lesson is put away until you finish.</p>
      <section className="ml-problem" key={answers.length}>
        <Question problem={sheet[answers.length].problem} given={given} setGiven={(v) => { setGiven(v); setUnread(null) }} onSubmit={submit} button={answers.length + 1 < sheet.length ? 'Answer, next question' : 'Answer and finish'} />
        <div role="status">{unread && <p className="ml-say bad">{unread}</p>}</div>
      </section>
      <button type="button" onClick={() => setRunning(false)}>Stop the test</button>
    </>
  )

  return (
    <>
      <h1>Test on the last lesson: {lesson.title}</h1>
      {answers.length > 0 && answers.length === sheet.length && (
        <>
          <p className="ml-count">{answers.filter(a => a.right).length} of {answers.length} right</p>
          <div className="ml-results">
            {answers.map((a, i) => (
              <details key={i}><summary><span className={`ml-tag ${a.right ? 'ok' : 'bad'}`}>{a.right ? '✓ right' : '✗ missed'}</span> {stepOf(a.kind).title}</summary>
                <Prose>{sheet[i].problem.ask}</Prose>
                <p>You answered <strong>{a.given}</strong>{!a.right && <>. The answer is <strong>{String(sheet[i].problem.answer).replace('-', '−')} {sheet[i].problem.unit}</strong></>}.</p>
                {a.say && <p className="ml-say bad">{a.say}</p>}
                <Working steps={sheet[i].problem.steps} />
              </details>
            ))}
          </div>
        </>
      )}
      {passed ? (
        <><p className="ml-say ok">You got every kind of problem right without notes. That lesson has stuck.</p>
          <button type="button" onClick={() => start(kinds)}>Take the whole test again</button></>
      ) : missed.length > 0 ? (
        <>
          <h2>{missed.length === 1 ? 'One idea to go back to' : `${missed.length} ideas to go back to`}</h2>
          <Prose>{'Missing one means the lesson hasn\'t done its job there yet. So here is each idea explained another way, with a new problem. Solve them, then answer new questions on just these.'}</Prose>
          {missed.map(kind => (
            <section key={kind} className="ml-again">
              <h3>{stepOf(kind).title}</h3>
              <Prose>{stepOf(kind).again}</Prose>
              <Practice kind={kind} title="Try it now" done={fixed[kind]} onDone={(k) => setFixed(f => ({ ...f, [k]: true }))} />
            </section>
          ))}
          <button type="button" className="ml-primary" disabled={!allDone(missed, fixed)} onClick={() => start(missed)}>Test me on {missed.length === 1 ? 'this' : 'these'} again</button>
          {!allDone(missed, fixed) && <p className="ml-note">Solve {missed.length === 1 ? 'the problem' : 'each problem'} above without help first.</p>}
        </>
      ) : (
        <>
          <Prose>{`${kinds.length} questions, one of each kind, one try each. The lesson is hidden while you work, and nothing tells you whether an answer was right until the end. Pencil and calculator are fine.\n\nEvery kind has to be right in the end. If you miss some, you get those ideas explained another way and only those questions again, with new numbers.`}</Prose>
          <button type="button" className="ml-primary" onClick={() => start(kinds.filter(kind => !progress.test[kind]))}>Start the test</button>
        </>
      )}
    </>
  )
}
