// One lesson, top to bottom: the whiteboard that opens it, the widget to play with, a prediction, the code
// to type (its comments carry the reasoning), a flow chart to step through, a turn of your own, a quick
// check whose every answer says why, and the limit that is the next lesson's question.
import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import Prism from '../../utils/prism.js'
import FlowStepper from './FlowStepper.jsx'
import { Widget } from './widgets/index.jsx'
import { fileOf } from './project.js'
import Maths from './Maths.jsx'
import Walk from './Walk.jsx'
import { mathsFor } from './maths.js'

// Plain Markdown with the lab's own compact styles (the app's article renderer is sized for full pages).
export const Md = ({ children }) => <div className="fcu-prose"><ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown></div>
/** Markdown inside a heading or a line: bold and code, without the paragraph around it. */
const MdLine = ({ children }) => <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ p: ({ children: inner }) => <>{inner}</> }}>{children}</ReactMarkdown>

const highlight = line => Prism.highlight(line, Prism.languages.javascript, 'javascript')

/** Read-only code with line numbers. Comments are styled to be read, not skimmed past. */
export function Code({ code, label }) {
  const lines = code.trim().split('\n')
  return <pre className="fcu-code" aria-label={label}>{lines.map((line, i) => <span key={i} className="fcu-line"><span className="fcu-ln" aria-hidden="true">{i + 1}</span><span dangerouslySetInnerHTML={{ __html: highlight(line) || ' ' }} /></span>)}</pre>
}

/** Names a piece of code defines: functions, and constants written in capitals. */
const definedNames = code => [...code.matchAll(/^(?:function\s+([A-Za-z_$][\w$]*)|const\s+([A-Z_][A-Z0-9_]*)\b)/gm)].map(m => m[1] || m[2])
const hasName = (file, name) => new RegExp(`^(?:function\\s+${name}\\s*\\(|const\\s+${name}\\b)`, 'm').test(file)

function Piece({ piece, n, total, file, home }) {
  const names = definedNames(piece.code)
  const typed = names.length > 0 && names.every(name => hasName(file, name))
  return <div className="fcu-piece">
    <div className="fcu-piece-head">
      <span className="fcu-piece-num">{n} of {total}</span>
      <span>Type this at the end of <strong>{home}</strong></span>
      <span className={typed ? 'fcu-typed fcu-yes' : 'fcu-typed'}>{typed ? `✓ ${names.join(', ')} in your project` : `${names.join(', ')} not in your project yet`}</span>
    </div>
    {piece.note && <div className="fcu-note"><Md>{piece.note}</Md></div>}
    <Code code={piece.code} label={`Code to type: ${names.join(', ')}`} />
  </div>
}

/** The options' display order: fixed for each question (from its text), so the right answer isn't always first. */
function orderOf(item) {
  const score = text => { let h = 7; for (const ch of item.q + text) h = (h * 31 + ch.charCodeAt(0)) % 100003; return h }
  return item.options.map((_, i) => i).sort((x, y) => score(item.options[x]) - score(item.options[y]))
}

function Quiz({ items, saved, onPick }) {
  return <section className="fcu-card"><div className="fcu-eyebrow">Check yourself</div>
    {items.map((item, qi) => {
      const picks = saved?.[qi] ?? []
      const right = picks.includes(item.answer)
      return <fieldset key={qi} className="fcu-quiz"><legend>{item.q}</legend>
        <div className="fcu-options">{orderOf(item).map(oi => {
          const option = item.options[oi]
          const state = right && oi === item.answer ? 'fcu-right' : picks.includes(oi) ? 'fcu-wrong' : ''
          return <button key={oi} type="button" className={`fcu-option ${state}`} aria-pressed={picks.includes(oi)} disabled={right && oi !== item.answer} onClick={() => onPick(qi, oi)}>{option}</button>
        })}</div>
        {right ? <p className="fcu-feedback fcu-pass" role="status"><strong>{picks.length === 1 ? 'Right.' : 'Right, on another try.'}</strong> {item.why}</p>
          : picks.length > 0 && <p className="fcu-feedback" role="status"><strong>Not that one.</strong> Think it through and pick again.</p>}
      </fieldset>
    })}
  </section>
}

// Your turn is where the learner writes code nobody showed them, so the hint waits for a first attempt
// (a run of the checks that fails) and the solution for three, or for their own passing version.
const SOLUTION_AFTER = 3

export default function Lesson({ step, index, count, passed, file, fns, onLearner, saved, setSaved, maths, setMaths, onMathsFound, walk, setWalk, tries = 0, onNext, nextTitle }) {
  const [solution, setSolution] = useState(false)
  const section = mathsFor(step.id)
  return <article className="fcu-lesson">
    <header className="fcu-lesson-head">
      <div className="fcu-meta"><span className="fcu-chip">{step.stage}</span><span>Lesson {step.num} · {index + 1} of {count}</span><span>about {step.minutes} min</span>{passed && <span className="fcu-earned">✓ Passed</span>}</div>
      <h1>{step.title}</h1>
      <p className="fcu-makes"><span>You'll build</span> {step.makes}</p>
    </header>

    {step.walk && <Walk steps={step.walk} saved={walk} setSaved={setWalk} />}
    {step.walk && <div className="fcu-eyebrow fcu-insum">In short</div>}
    {step.board.map((note, i) => <div key={i} className="fcu-wb"><Md>{note}</Md></div>)}

    <section className="fcu-card fcu-play">
      <header className="fcu-card-head"><div><div className="fcu-eyebrow">Play first</div></div>
        <span className={onLearner ? 'fcu-source fcu-yes' : 'fcu-source'} title={onLearner ? 'This widget is running the functions in your project.' : 'This widget runs the lab\'s own code until your project, as it is now, passes this lesson\'s checks.'}>{onLearner ? '● Running on your code' : '○ Running on the lab\'s code: pass the checks to run it on yours'}</span>
      </header>
      <Md>{step.play.say}</Md>
      <Widget name={step.play.widget} fns={fns} />
    </section>

    <section className="fcu-card fcu-predict"><div className="fcu-eyebrow">Predict, before you build</div><Md>{step.predict.q}</Md>
      <details><summary>Compare your answer</summary><Md>{step.predict.a}</Md></details>
    </section>

    {section && <Maths section={section} saved={maths} setSaved={setMaths} onFinished={onMathsFound} />}

    <section className="fcu-card fcu-build"><div className="fcu-eyebrow">Build it · type every line</div>
      <p className="fcu-muted">Type it yourself into <strong>{fileOf(step)}</strong> on the right; don't paste. Read each comment as you type its line: the comments are the explanation. Press <kbd>Ctrl</kbd>+<kbd>Enter</kbd> in the editor to run the checks.</p>
      {step.pieces.map((piece, i) => <div key={i}>
        <Piece piece={piece} n={i + 1} total={step.pieces.length} file={file} home={fileOf(step)} />
        {step.flow.after === i && <FlowStepper flowId={step.flow.id} say={step.flow.say} />}
      </div>)}
    </section>

    <section className="fcu-card fcu-turn"><div className="fcu-eyebrow">Your turn</div><h2><MdLine>{step.turn.task}</MdLine></h2>
      {step.turn.know && <div className="fcu-know"><strong>You'll need:</strong> <Md>{step.turn.know}</Md></div>}
      <ul className="fcu-needs">{step.turn.needs.map((need, i) => <li key={i}><Md>{need.replaceAll('codes.js', fileOf(step))}</Md></li>)}</ul>
      {passed || tries >= 1 ? <details><summary>Hint</summary><Md>{step.turn.hint}</Md></details>
        : <p className="fcu-muted fcu-locked">Hint: write your attempt and run the checks first. If any fail, the hint opens here.</p>}
      {passed || tries >= SOLUTION_AFTER ? <details open={solution} onToggle={e => setSolution(e.currentTarget.open)}><summary>{passed ? 'Solution: compare it with yours' : 'Solution: compare it with your attempt'}</summary><Code code={step.turn.solution} label="Solution" /></details>
        : <p className="fcu-muted fcu-locked">Solution: opens after {SOLUTION_AFTER} runs of the checks that don't all pass{tries ? ` (${tries} so far)` : ''}, or as soon as yours passes.</p>}
      <p className="fcu-muted">The checks on the right test this too. When they all pass, the lesson is done.</p>
    </section>

    <Quiz items={step.quiz} saved={saved} onPick={(qi, oi) => setSaved(qi, oi)} />

    <section className="fcu-card fcu-limit"><div className="fcu-eyebrow">The limit</div><Md>{step.limit}</Md>
      {onNext && <button type="button" className="fcu-primary" onClick={onNext}>Next: {nextTitle} →</button>}
    </section>
  </article>
}
