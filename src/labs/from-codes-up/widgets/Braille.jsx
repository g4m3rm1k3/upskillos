// Lesson 0.3: Braille. A cell to raise dots in, each dot's value, the sum written in binary, the Unicode
// character and the letter; a step mode that adds the raised dots one at a time; the three rows of the
// alphabet showing the rule (row 2 adds dot 3, row 3 adds dots 3 and 6, W breaks it); and text to Braille.
import { useMemo, useState } from 'react'
import { StepButtons, useSteps } from '../steps.jsx'

// Dot n sits in column (n - 1) / 3 and row (n - 1) % 3: 1 2 3 down the left, 4 5 6 down the right.
const PLACE = n => ({ col: n > 3 ? 1 : 0, row: (n - 1) % 3 })
const ROWS = ['abcdefghij', 'klmnopqrst', 'uvxyzw']

function MiniCell({ dots, mark = [], size = 9 }) {
  const gap = size * 1.9
  return <svg viewBox={`0 0 ${gap * 2} ${gap * 3}`} width={gap * 2} height={gap * 3} aria-hidden="true">
    {[1, 2, 3, 4, 5, 6].map(n => {
      const { col, row } = PLACE(n)
      const on = dots.includes(n)
      return <circle key={n} cx={gap * col + gap / 2} cy={gap * row + gap / 2} r={size / 2.2} className={on ? (mark.includes(n) ? 'fcu-bdot fcu-on fcu-mark' : 'fcu-bdot fcu-on') : 'fcu-bdot'} />
    })}
  </svg>
}

export default function BrailleWidget({ fns }) {
  const [raised, setRaised] = useState([1, 2, 5])
  const [text, setText] = useState('hello world')
  const dots = [...raised].sort()
  const toggle = n => setRaised(r => (r.includes(n) ? r.filter(d => d !== n) : [...r, n]))
  const n = dots.reduce((sum, d) => sum + 2 ** (d - 1), 0)
  const char = fns.brailleChar(dots)
  const letter = fns.cellToLetter ? fns.cellToLetter(dots) : '?'
  const frames = useMemo(() => {
    const out = [{ sum: 0, d: null, say: `Raised: ${dots.length ? dots.join(', ') : 'none'}. Start from 0 and add each raised dot's value.` }]
    let sum = 0
    for (const d of dots) {
      sum += 2 ** (d - 1)
      out.push({ sum, d, say: `Dot ${d} is worth 2 ** ${d - 1} = ${2 ** (d - 1)}. Running total ${sum}: binary ${sum.toString(2).padStart(6, '0')}.` })
    }
    out.push({ sum, d: null, done: true, say: `Cell number ${sum}: the character ${sum} places after the empty cell 0x2800, which is ${fns.brailleChar(dots)}. That's ${letter === '?' ? 'no letter' : `the letter ${letter}`}.` })
    return out
  }, [dots.join(','), fns, letter]) // eslint-disable-line react-hooks/exhaustive-deps
  const steps = useSteps(frames, dots.join(','), 900)
  const f = steps.frame
  const counted = new Set(frames.slice(1, steps.i + 1).map(fr => fr.d).filter(Boolean))
  const bits = f.sum.toString(2).padStart(6, '0')

  return <div className="fcu-widget fcu-braillew">
    <div className="fcu-widget-row">
      <div className="fcu-panel fcu-bigcell-wrap">
        <div className="fcu-bigcell" role="group" aria-label="Braille cell: press dots to raise them">
          {[1, 2, 3, 4, 5, 6].map(d => {
            const { col, row } = PLACE(d)
            return <button key={d} type="button" style={{ gridColumn: col + 1, gridRow: row + 1 }} aria-pressed={raised.includes(d)} aria-label={`Dot ${d}`}
              className={`fcu-bigdot ${raised.includes(d) ? 'fcu-on' : ''} ${f.d === d ? 'fcu-now' : ''}`} onClick={() => toggle(d)}>{d}</button>
          })}
        </div>
        <div className="fcu-cell-out"><span className="fcu-brl">{char}</span><span>letter: <strong>{letter}</strong></span></div>
      </div>
      <div className="fcu-panel">
        <table className="fcu-values"><caption>Each dot's value doubles</caption>
          <thead><tr><th scope="col">dot</th>{[6, 5, 4, 3, 2, 1].map(d => <th key={d} scope="col">{d}</th>)}</tr></thead>
          <tbody>
            <tr><th scope="row">value</th>{[6, 5, 4, 3, 2, 1].map(d => <td key={d} className={counted.has(d) ? 'fcu-counted' : dots.includes(d) ? 'fcu-raised' : ''}>{2 ** (d - 1)}</td>)}</tr>
            <tr><th scope="row">binary</th>{bits.split('').map((b, i) => <td key={i} className={b === '1' ? 'fcu-bit-on' : 'fcu-bit-off'}>{b}</td>)}</tr>
          </tbody>
        </table>
        <p className="fcu-big-num">total <strong>{f.sum}</strong>{f.done || steps.i === steps.last ? <> → <code>0x{(0x2800 + n).toString(16).toUpperCase()}</code> → <span className="fcu-brl">{char}</span></> : null}</p>
        <div className="fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{f.say}</p><StepButtons steps={steps} label="Add next dot" /></div>
      </div>
    </div>
    <div className="fcu-panel">
      <div className="fcu-eyebrow">The rule behind the alphabet</div>
      {ROWS.map((row, r) => <div key={row} className="fcu-brow">
        <span className="fcu-brow-label">{r === 0 ? 'a–j: top two rows only' : r === 1 ? 'k–t: a–j + dot 3' : 'u–z: a–e + dots 3, 6'}</span>
        <div className="fcu-brow-cells">{row.split('').map(l => {
          const ds = fns.brailleDots(l)
          const exception = l === 'w'
          return <button key={l} type="button" className={exception ? 'fcu-bcell fcu-exception' : 'fcu-bcell'} onClick={() => setRaised(ds)} title={exception ? 'W: added later, breaks the rule' : `Load ${l} into the cell`}>
            <MiniCell dots={ds} mark={exception ? [] : r === 1 ? [3] : r === 2 ? [3, 6] : []} /><span>{l}{exception ? '*' : ''}</span>
          </button>
        })}</div>
      </div>)}
      <p className="fcu-muted">* W came later (French had no W in 1829), so it doesn't follow the rule. Click any cell to load it above.</p>
    </div>
    <div className="fcu-panel">
      <label>Text: <input value={text} onChange={e => setText(e.target.value.slice(0, 40))} aria-label="Text to show in Braille" /></label>
      <p className="fcu-brl fcu-brl-line" aria-label={`toBraille gives ${fns.toBraille(text)}`}>{fns.toBraille(text)}</p>
    </div>
  </div>
}
