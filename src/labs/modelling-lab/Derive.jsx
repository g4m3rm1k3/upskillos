import { useEffect, useId, useRef, useState } from 'react'
import { DERIVE, sentence } from './lessons/temperatureDerive.js'
import { readNumber } from './lessons/temperatureProblems.js'

const minus = (value) => String(value).replace('-', '−')
const near = (a, b) => Math.abs(a - b) <= Math.abs(b) * 0.004

/** What is typed next: a number of the calculation, or what comes out of it. */
function wanted(line, part) {
  const [ask, number, why] = line.parts[part] ?? [null, line.result, line.because]
  return { ask, number, why, result: part === line.parts.length }
}

/** The calculation as far as it has been typed, with a gap for what comes next. */
function Equation({ line, part }) {
  const cell = (i, value) => <span key={i} className={i < part ? 'ok' : i === part ? 'now' : 'gap'}>{i < part ? minus(value) : i === part ? '?' : '\u00a0'}</span>
  return (
    <div className="ml-equation" aria-hidden="true">
      {line.parts.map(([, number], i) => <span key={i} className="pair">{i > 0 && <b>{line.op}</b>}{cell(i, number)}</span>)}
      <b>=</b>{cell(line.parts.length, line.result)} <i>{line.unit}</i>
    </div>
  )
}

/**
 * The calculation you've just read, built again one value at a time. Each value turns green and
 * says why it's there before the next is asked for. The first time, the numbers to type are given.
 * "Once more, from memory" asks for the same ones without showing them.
 */
export function Derive({ derive, done, onFinish }) {
  const [at, setAt] = useState(() => (done ? { line: derive.lines.length, part: 0 } : { line: 0, part: 0 }))
  const [memory, setMemory] = useState(false)
  const [given, setGiven] = useState('')
  const [wrong, setWrong] = useState(null)
  const [shown, setShown] = useState(false)
  const field = useRef(null), started = useRef(false), id = useId()
  useEffect(() => { if (started.current) field.current?.focus() }, [at])

  const now = derive.lines[at.line], next = now && wanted(now, at.part)
  const reveal = next && (shown || (!memory && !next.result))
  const submit = (event) => {
    event.preventDefault()
    const value = readNumber(given)
    if (value === null || !near(value, next.number)) {
      setWrong(value === null ? 'Type a number, such as 12.5.'
        : reveal ? `Not quite. Type ${minus(next.number)}.`
          : next.result && near(-value, next.number) ? 'The size is right, but look at the order. Are you taking away more than you have, or less?'
            : next.result ? 'Not that. Type the calculation above into your calculator, from left to right.' : `Not that one. We need ${next.ask}.`)
      return
    }
    started.current = true
    setGiven(''); setWrong(null); setShown(false)
    if (!next.result) { setAt({ line: at.line, part: at.part + 1 }); return }
    setAt({ line: at.line + 1, part: 0 })
    if (at.line + 1 === derive.lines.length) onFinish()
  }
  const again = () => { started.current = true; setMemory(true); setAt({ line: 0, part: 0 }) }

  return (
    <section className="ml-derive" aria-label="Now you do it">
      <h2>Now you do it</h2>
      <p>{derive.intro} {memory ? 'This time the numbers aren\'t shown. Look back up if you need one.' : 'One value at a time: type it, and press Enter.'}</p>
      <ol>
        {derive.lines.slice(0, at.line + 1).map((line, i) => {
          const filled = i < at.line ? line.parts.length + 1 : at.part
          return (
            <li key={i}>
              <p className="goal">{line.goal}</p>
              <Equation line={line} part={filled} />
              <ul>
                {Array.from({ length: filled }, (_, k) => { const w = wanted(line, k); return <li key={k}><strong>✓ {minus(w.number)}{w.result && ` ${line.unit}`}</strong> {w.why}</li> })}
              </ul>
              {i === at.line && (
                <form onSubmit={submit} role="status">
                  <label htmlFor={id}>{next.result ? <>Now work it out: <strong>{line.parts.map(([, n]) => minus(n)).join(` ${line.op} `)}</strong></> : <>Type {next.ask}{reveal && <>: <strong>{minus(next.number)}</strong></>}</>}</label>
                  <div className="ml-type">
                    <input ref={field} id={id} type="text" autoComplete="off" value={given} onChange={(event) => { setGiven(event.target.value); setWrong(null) }} />
                    <button type="submit" disabled={given.trim() === ''}>Enter</button>
                    {!reveal && <button type="button" className="ml-link" onClick={() => { setShown(true); field.current?.focus() }}>Show me</button>}
                  </div>
                  {next.result && shown && <p className="ml-note">It comes to <strong>{minus(next.number)}</strong>. Type that.</p>}
                  {wrong && <p className="ml-say bad">{wrong}</p>}
                </form>
              )}
            </li>
          )
        })}
      </ol>
      {!now && <div className="ml-next"><span className="ml-say ok">That's all of it, and you typed every value. It's in the glossary too.</span>
        <button type="button" onClick={again}>Once more, from memory</button></div>}
    </section>
  )
}

/** The learner's finished working, for the glossary. */
export const OwnWorking = ({ id }) => (
  <div className="ml-own"><strong>You worked this out:</strong><ul>{DERIVE[id].lines.map((line, i) => <li key={i}><strong>{sentence(line)}</strong><br />{line.because}</li>)}</ul></div>
)
