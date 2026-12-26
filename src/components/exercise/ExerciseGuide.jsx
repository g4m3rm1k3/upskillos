// The help beside a lab exercise's editor: what the learner needs to know before writing, one hint at a
// time, and, once they have run an attempt of their own, the answer with the reason it works.
//
// `tried`: they have run an attempt; `passed`: the last run passed; `solved`: they have ever passed it.
// guide: { need: [{ say, js?, python?, matlab? }], hints: [string], why: string }
// `say`, hints and `why` may hold `code` in backticks. Render it with a key that names the exercise and
// its language, so the hints start again on the next one.
import React, { useEffect, useRef, useState } from 'react'
import './exercise.css'

/** Text with `code` in it. */
export function Say({ children }) {
  return String(children).split('`').map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))
}

export default function ExerciseGuide({ guide, lang, answer, tried, passed, solved, onUseAnswer }) {
  const [open, setOpen] = useState(!solved)
  const [hints, setHints] = useState(0)
  const [answerShown, setAnswerShown] = useState(false)
  const canSee = tried || solved
  // A passing run folds the help away: its reason is shown with the result, and the editor gets the room.
  useEffect(() => { if (passed) setOpen(false) }, [passed])
  const show = act => { act(); setOpen(true) }
  // What was just asked for appears below the notes, so bring it into view.
  const newest = useRef(null)
  useEffect(() => { newest.current?.scrollIntoView?.({ block: 'nearest' }) }, [hints, answerShown])
  return (
    <section className="ex-guide" aria-label="Help for this exercise">
      <div className="ex-bar">
        <button type="button" className="ex-title" aria-expanded={open} onClick={() => setOpen(o => !o)}>
          <span aria-hidden="true">{open ? '▾' : '▸'}</span> What you need to know
        </button>
        <button type="button" disabled={hints >= guide.hints.length} onClick={() => show(() => setHints(n => n + 1))}>
          {hints >= guide.hints.length ? 'No more hints' : `Hint ${hints + 1} of ${guide.hints.length}`}
        </button>
        <button type="button" disabled={!canSee} aria-pressed={answerShown}
          title={canSee ? undefined : 'Fill in the blanks and press Run once. Then you can compare with the answer.'}
          onClick={() => (answerShown ? setAnswerShown(false) : show(() => setAnswerShown(true)))}>
          {!canSee ? 'Answer: after your first try' : answerShown ? 'Hide the answer' : 'Show the answer'}
        </button>
      </div>
      {open && (
        <div className="ex-body" tabIndex={0} role="region" aria-label="What you need to know">
          <ul className="ex-need">
            {guide.need.map((item, i) => (
              <li key={i}>
                <p><Say>{item.say}</Say></p>
                {item[lang] && <pre>{item[lang]}</pre>}
              </li>
            ))}
          </ul>
          {hints > 0 && (
            <ol className="ex-hints" aria-label="Hints" aria-live="polite">
              {guide.hints.slice(0, hints).map((h, i) => <li key={i} ref={i === hints - 1 && !answerShown ? newest : null}><Say>{h}</Say></li>)}
            </ol>
          )}
          {answerShown && (
            <div className="ex-answer" ref={newest}>
              <h4>One right answer</h4>
              <pre>{answer}</pre>
              <button type="button" onClick={onUseAnswer}>Put it in the editor</button>
            </div>
          )}
          {answerShown && (
            <div className="ex-why"><h4>Why it works</h4><p><Say>{guide.why}</Say></p></div>
          )}
        </div>
      )}
    </section>
  )
}

/** What a run found: the error, or every check with what the learner's code gave, and what it printed. */
export function RunReport({ result, running, idle, why, children }) {
  if (running) return <p className="ex-note">Running…</p>
  if (!result) return <div className="ex-note">{idle}</div>
  const { error, testResult, output } = result
  return (
    <div className="ex-report" role="status">
      {error && <div className={result.unfinished ? 'ex-verdict' : 'ex-verdict is-bad'}>{error}</div>}
      {testResult && (
        <>
          <div className={`ex-verdict ${testResult.ok ? 'is-good' : 'is-bad'}`}>
            {testResult.ok ? '✓ Solved: every check passes' : `${testResult.checks.filter(c => c.pass).length} of ${testResult.checks.length} checks pass`}
          </div>
          <ul className="ex-checks">
            {testResult.checks.map((c, i) => (
              <li key={i} className={c.pass ? 'is-good' : 'is-bad'}>
                <span aria-hidden="true">{c.pass ? '✓' : '✗'}</span>
                <div>
                  <code>{c.label}</code>
                  {!c.pass && c.got !== undefined && <p>Yours gave <code>{c.got}</code></p>}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      {testResult?.ok && why && <div className="ex-why"><h4>Why it works</h4><p><Say>{why}</Say></p></div>}
      {output?.length > 0 && <div className="ex-printed"><h4>Printed</h4><pre>{output.join('\n')}</pre></div>}
      {testResult && children}
    </div>
  )
}
