// A question in a lesson. A wrong choice says why it is wrong; the ✓ comes only from the learner's own
// right answer, never from "Show the answer".
import { useState } from 'react'
import Markdown from '../qmaze-lab/Markdown.jsx'

const readNumber = text => /^\d+$/.test(text.replace(/[\s,]/g, '')) ? Number(text.replace(/[\s,]/g, '')) : NaN

/** The options in a fixed order that doesn't give the right one away. */
function mixed(options, id) {
  const score = text => [...(id + text)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 100003, 7)
  return [...options].sort((a, b) => score(a.text) - score(b.text))
}

export default function Ask({ ask, solved, onSolved }) {
  const [given, setGiven] = useState('')
  const [tried, setTried] = useState([])
  const [shown, setShown] = useState(false)
  const [message, setMessage] = useState('')
  const right = o => o.right
  const done = solved || shown
  const answer = ask.options ? ask.options.find(right).text : ask.answer.toLocaleString('en')

  function choose(option) {
    if (option.right) { setMessage(''); onSolved() } else { setTried([...tried, option.text]); setMessage(option.why) }
  }
  function submit(event) {
    event.preventDefault()
    const number = readNumber(given)
    if (Number.isNaN(number)) return setMessage('Type a whole number.')
    if (number === ask.answer) { setMessage(''); onSolved() } else { setTried([...tried, given]); setMessage(`Not ${number}. ${ask.hint}`) }
  }
  return <section className={`bb-card bb-ask ${solved ? 'done' : ''}`}>
    <p className="bb-eyebrow">{solved ? '✓ Question' : 'Question'}</p>
    <div className="bb-q"><Markdown>{ask.question}</Markdown></div>
    {ask.options
      ? <div className="bb-options">{mixed(ask.options, ask.id).map(o => <button key={o.text} type="button" disabled={done || tried.includes(o.text)} className={done && o.right ? 'right' : tried.includes(o.text) ? 'wrong' : ''} onClick={() => choose(o)}>{o.text}</button>)}</div>
      : !done && <form onSubmit={submit}><input value={given} inputMode="numeric" autoComplete="off" onChange={e => { setGiven(e.target.value); setMessage('') }} aria-label="Your answer, a number" /><button type="submit" className="bb-primary" disabled={!given.trim()}>Check</button></form>}
    <div role="status">
      {!done && message && <p className="bb-no"><Markdown inline>{message}</Markdown></p>}
      {done && <p className={solved ? 'bb-yes' : 'bb-no'}><strong>{solved ? 'Right' : 'The answer is'}{solved && ask.options ? '.' : `: ${answer}.`}</strong> <Markdown inline>{ask.why}</Markdown></p>}
    </div>
    {!done && ask.options && <p className="bb-quiet">Stuck? {ask.hint}</p>}
    {!done && tried.length >= 2 && <button type="button" className="bb-link" onClick={() => setShown(true)}>Show the answer (no ✓)</button>}
    {shown && !solved && <button type="button" className="bb-link" onClick={() => { setShown(false); setTried([]); setGiven(''); setMessage('') }}>Try it again</button>}
  </section>
}
