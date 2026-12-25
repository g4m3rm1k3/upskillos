// Lesson 0.4: measuring. Letter counts of any text, the sending time of Morse against the 5-slot code, a
// timing diagram of a word stepped unit by unit, every way an ungapped run of signals can be read, and a
// prefix-free test on any table typed in.
import { useMemo, useState } from 'react'
import { StepButtons, useSteps } from '../steps.jsx'

const MORSE = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..' }
const SAMPLE = 'It was the best of times, it was the worst of times, it was the age of wisdom, it was the age of foolishness.'

/** The timing of a word as segments: { kind, units, label }. */
function segments(encoded) {
  const groups = encoded.split(' ')
  const out = []
  groups.forEach((g, i) => {
    if (g === '/') { out.push({ on: false, units: 7, label: 'word gap 7' }); return }
    ;[...g].forEach((s, j) => {
      out.push({ on: true, units: s === '.' ? 1 : 3, label: s === '.' ? 'dot 1' : 'dash 3' })
      if (j < g.length - 1) out.push({ on: false, units: 1, label: 'gap 1' })
    })
    if (groups[i + 1] !== undefined && groups[i + 1] !== '/') out.push({ on: false, units: 3, label: 'letter gap 3' })
  })
  return out
}

/** Every way to cut a gapless run of signals into letters. Capped, since the count grows fast. */
function readings(run, cap = 60) {
  const out = []
  const walk = (rest, sofar) => {
    if (out.length >= cap) return
    if (!rest) { out.push(sofar); return }
    for (let k = 1; k <= Math.min(4, rest.length); k++) {
      const letter = Object.keys(MORSE).find(l => MORSE[l] === rest.slice(0, k))
      if (letter) walk(rest.slice(k), sofar + letter)
    }
  }
  walk(run, '')
  return out
}

function parseTable(text) {
  const table = {}
  for (const part of text.split(/[\s,]+/).filter(Boolean)) {
    const [k, v] = part.split('=')
    if (k && v !== undefined) table[k] = v
  }
  return table
}

function TimingStepper({ fns }) {
  const [word, setWord] = useState('PARIS')
  const encoded = fns.encode(word)
  const segs = useMemo(() => segments(encoded), [encoded])
  const total = segs.reduce((n, s) => n + s.units, 0)
  const frames = useMemo(() => {
    const out = [{ upto: 0, sum: 0, say: `${word.toUpperCase()} is ${encoded}. Step through it: each segment adds its units.` }]
    let sum = 0
    segs.forEach((s, i) => { sum += s.units; out.push({ upto: i + 1, sum, say: `${s.on ? 'Signal' : 'Silence'}: ${s.label} unit${s.units > 1 ? 's' : ''}. Total so far ${sum}.` }) })
    out.push({ upto: segs.length, sum, say: `${sum} units in all. morseUnits("${word}") says ${fns.morseUnits(word)}.` })
    return out
  }, [segs, word, encoded, fns])
  const steps = useSteps(frames, encoded, 500)
  const f = steps.frame
  const u = Math.max(6, Math.min(14, 600 / Math.max(total, 1)))
  const width = total * u + 20
  let x = 10
  return <div className="fcu-panel">
    <div className="fcu-send-head"><label>Timing of: <input value={word} onChange={e => setWord(e.target.value.replace(/[^a-z ]/gi, '').slice(0, 12))} aria-label="Word to time" /></label><code className="fcu-encoded">{encoded}</code></div>
    <div className="fcu-hscroll"><svg viewBox={`0 0 ${width} 92`} width={width} className="fcu-timing" role="img" aria-label={`Timing diagram: ${total} units`}>
      {segs.map((s, i) => {
        const x0 = x, w = s.units * u
        x += w
        const done = i < f.upto
        return <g key={i} className={done ? 'fcu-seg fcu-done' : 'fcu-seg'}>
          <rect x={x0} y={s.on ? 14 : 44} width={w} height={s.on ? 30 : 2} className={s.on ? 'fcu-seg-on' : 'fcu-seg-off'} />
          {w >= 22 && <text x={x0 + w / 2} y={70} textAnchor="middle" className="fcu-sym-small">{s.units}</text>}
        </g>
      })}
      <text x={10} y={88} className="fcu-sym-label">units →</text>
    </svg></div>
    <p className="fcu-big-num">running total <strong>{f.sum}</strong> of {total}</p>
    <div className="fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{f.say}</p><StepButtons steps={steps} label="Next segment" /></div>
  </div>
}

export default function ShorterWidget({ fns }) {
  const [text, setText] = useState(SAMPLE)
  const [run, setRun] = useState('....')
  const [tableText, setTableText] = useState('A=0 B=10 C=11')
  const counts = fns.countLetters(text)
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1])
  const max = sorted[0]?.[1] ?? 1
  const morse = fns.morseUnits(text), fixed = fns.fixedUnits(text)
  const longest = Math.max(morse, fixed, 1)
  const reads = readings(run.replace(/[^.-]/g, ''))
  const table = parseTable(tableText)
  const free = Object.keys(table).length ? fns.isPrefixFree(table) : null
  const clash = Object.keys(table).length && fns.firstClash ? fns.firstClash(table) : null
  return <div className="fcu-widget">
    <div className="fcu-panel">
      <label className="fcu-block-label">Text to measure
        <textarea rows={3} value={text} onChange={e => setText(e.target.value.slice(0, 2000))} />
      </label>
      <div className="fcu-freq" role="img" aria-label={`Letter counts: ${sorted.slice(0, 6).map(([l, c]) => `${l} ${c}`).join(', ')}`}>
        {sorted.map(([l, c]) => <div key={l} className="fcu-freq-col">
          <i style={{ height: `${(c / max) * 100}%` }} /><span className="fcu-freq-l">{l}</span><span className="fcu-freq-m">{MORSE[l]}</span>
        </div>)}
      </div>
      <p className="fcu-muted">From <code>countLetters</code>. Under each letter, its Morse code: the common letters on the left got the short codes.</p>
      <div className="fcu-compare">
        <div><span>Morse, with its gaps (<code>morseUnits</code>)</span><div className="fcu-hbar"><i style={{ width: `${(morse / longest) * 100}%` }} className="fcu-k-check-fill" /></div><strong>{morse} units</strong></div>
        <div><span>5-slot code, no gaps (<code>fixedUnits</code>)</span><div className="fcu-hbar"><i style={{ width: `${(fixed / longest) * 100}%` }} className="fcu-k-data-fill" /></div><strong>{fixed} units</strong></div>
      </div>
    </div>
    <TimingStepper fns={fns} />
    <div className="fcu-widget-row">
      <div className="fcu-panel">
        <label className="fcu-block-label">Signals with no gaps
          <input value={run} onChange={e => setRun(e.target.value.replace(/[^.-]/g, '').slice(0, 12))} aria-label="Dots and dashes with no gaps" />
        </label>
        <p><strong>{reads.length >= 60 ? '60+' : reads.length}</strong> way{reads.length === 1 ? '' : 's'} to read it:</p>
        <p className="fcu-readings">{reads.slice(0, 60).join(' · ') || 'none'}</p>
        <p className="fcu-muted">This is why Morse needs gaps: E (.) is the start of I (..), which starts S (...).</p>
      </div>
      <div className="fcu-panel">
        <label className="fcu-block-label">A code to test (symbol=code, separated by spaces)
          <input value={tableText} onChange={e => setTableText(e.target.value.slice(0, 120))} aria-label="Code table to test" />
        </label>
        {free === null ? <p className="fcu-muted">Type a table such as A=0 B=10 C=11.</p>
          : <p className={free ? 'fcu-feedback fcu-pass' : 'fcu-feedback fcu-fail'}><code>isPrefixFree</code> → <strong>{String(free)}</strong>. {free ? 'No code starts another: it can be read without gaps.' : clash ? `${clash[1]} (${table[clash[1]]}) starts with ${clash[0]} (${table[clash[0]]}).` : ''}</p>}
      </div>
    </div>
  </div>
}
