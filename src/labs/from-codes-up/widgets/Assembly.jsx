// Stage 3, assembly. Every token, opcode, address and word shown comes from the learner's functions
// (tokens, parseNumber, opcodeOf, assembleLine, symbols, labelOf, assembleWith, assemble, disassemble,
// roundTrip), or the lab's until the lesson passes. The step modes walk the work in the order the
// functions do it: cut, split, filter; digit by digit; look up, read, check, pack; pass 1 then pass 2.
import { useEffect, useMemo, useState } from 'react'
import { StepButtons, useSteps, Examples } from '../steps.jsx'
import { CpuWidget, Tabs } from './Processor.jsx'

const OPS = ['HALT', 'LOAD', 'STORE', 'ADD', 'SUB', 'JUMP', 'JZ', 'LOADI']
const bits = (v, w) => v.toString(2).padStart(w, '0')
const quoted = s => `"${s}"`
const shown = s => s.replace(/ /g, '·')

/** 3.1: a line cut, split and filtered; a number read digit by digit. */
export function TokensWidget({ fns }) {
  const [tab, setTab] = useState('split')
  const [line, setLine] = useState('loop:  JZ done   ; leave when a is 0')
  const [text, setText] = useState('407')
  const cut = line.indexOf(';')
  const code = cut === -1 ? line : line.slice(0, cut)
  const pieces = code.split(' ')
  const t = fns.tokens(line)
  const splitFrames = [
    { row: 0, say: `The line as typed: ${line.length} characters. Spaces are shown as · so you can count them.` },
    { row: 1, say: cut === -1 ? 'No ";" in the line: all of it is code.' : `Cut at the ";" (character ${cut}): everything after it is a comment for people.` },
    { row: 2, say: `split(" ") cuts at every single space: ${pieces.length} pieces, ${pieces.filter(p => p === '').length} of them empty (the gaps between spaces in a row).` },
    { row: 3, say: `Drop the empty pieces: tokens gives ${t.length} word${t.length === 1 ? '' : 's'}.` },
  ]
  const numFrames = useMemo(() => {
    const f = [{ k: -1, value: 0, say: text.length ? 'Start at 0: nothing read yet.' : 'Empty text: there are no digits, so it is not a number.' }]
    let value = 0
    for (let k = 0; k < text.length; k += 1) {
      const digit = '0123456789'.indexOf(text[k])
      if (digit === -1) { f.push({ k, value: null, say: `"${text[k]}" is not in "0123456789": not a number. Stop, and give null.` }); break }
      const next = value * 10 + digit
      f.push({ k, value: next, say: `"${text[k]}" is digit ${digit}. ${value} × 10 moves every digit read so far one place left; + ${digit} puts it in the ones place: ${next}.` })
      value = next
    }
    return f
  }, [text])
  const split = useSteps(splitFrames, line, 1400)
  const num = useSteps(numFrames, text, 1100)
  const steps = tab === 'split' ? split : num
  const result = fns.parseNumber(text)
  const row = r => (tab === 'split' && split.frame.row === r ? 'fcu-row-now' : '')

  return <div className="fcu-widget">
    <Tabs tabs={[['split', 'Split a line'], ['number', 'Read a number']]} value={tab} onChange={setTab} label="What to take apart" />
    <div className="fcu-panel">
      {tab === 'split' ? <>
        <label className="fcu-text-field">A line of assembly <input type="text" value={line} onChange={e => setLine(e.target.value)} spellCheck={false} className="fcu-mono-in" /></label>
        <table className="fcu-values fcu-wide-table" aria-label="The line at each stage of tokens">
          <tbody>
            <tr className={row(0)}><th>the line</th><td className="fcu-left"><span className="fcu-code-part">{shown(code)}</span>{cut !== -1 && <span className="fcu-comment-part">{shown(line.slice(cut))}</span>}</td></tr>
            <tr className={row(1)}><th>before ";"</th><td className="fcu-left"><span className="fcu-code-part">{quoted(shown(code))}</span></td></tr>
            <tr className={row(2)}><th>split(" ")</th><td className="fcu-left fcu-token-row">{pieces.map((p, i) => <span key={i} className={p ? 'fcu-token' : 'fcu-token fcu-token-empty'}>{quoted(p)}</span>)}</td></tr>
            <tr className={row(3)}><th>tokens</th><td className="fcu-left fcu-token-row">{t.length ? t.map((p, i) => <span key={i} className="fcu-token fcu-token-kept">{quoted(p)}</span>) : <span className="fcu-muted">none</span>}</td></tr>
          </tbody>
        </table>
      </> : <>
        <label className="fcu-text-field">Text to read <input type="text" value={text} onChange={e => setText(e.target.value)} spellCheck={false} className="fcu-mono-in" style={{ maxWidth: 160 }} /></label>
        <table className="fcu-values" aria-label="Reading the number one character at a time">
          <thead><tr><th>character</th><th>digit</th><th>value × 10 + digit</th></tr></thead>
          <tbody>{numFrames.slice(1).map((f, j) => <tr key={j} className={num.i === j + 1 ? 'fcu-row-now' : ''} style={{ opacity: num.i > j ? 1 : 0.25 }}>
            <td>{quoted(text[f.k])}</td>
            <td>{f.value === null ? '−1' : '0123456789'.indexOf(text[f.k])}</td>
            <td>{f.value === null ? 'not a digit' : `${numFrames[j].value} × 10 + ${'0123456789'.indexOf(text[f.k])} = ${f.value}`}</td>
          </tr>)}</tbody>
        </table>
        <div className="fcu-readouts"><div><span>text</span><strong>{quoted(text)}</strong></div><div><span>characters</span><strong>{text.length}</strong></div><div><span>parseNumber gives</span><strong>{String(result)}</strong></div></div>
      </>}
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next" /></div>
  </div>
}

const LINE_EXAMPLES = ['JZ 9', 'STORE 15 ; save a', 'HALT', 'LOD 3', 'ADD', 'JUMP 16']

/** 3.2: one line becomes one word, or an error. */
export function AsmLineWidget({ fns }) {
  const [line, setLine] = useState('JZ 9')
  const t = fns.tokens(line)
  const op = t.length ? fns.opcodeOf(t[0]) : -1
  const arg = fns.parseNumber(t[1] ?? '')
  const r = fns.assembleLine(line)
  const frames = useMemo(() => {
    const f = [{ part: 'tok', say: t.length ? `tokens: ${t.map(quoted).join(', ')}.` : 'No tokens: a blank or comment line. assembleLine gives null and no word is made.' }]
    if (!t.length) return f
    f.push({ part: 'op', say: op === -1 ? `${quoted(t[0])} is not in the table: opcodeOf gives −1. Stop with an error.` : `${t[0].toUpperCase()} is at position ${op} of the table, so its opcode is ${op} (${bits(op, 4)}).` })
    if (op <= 0) { if (op === 0) f.push({ part: 'word', say: 'HALT takes no argument: the word is 0.' }); return f }
    f.push({ part: 'arg', say: arg === null ? `${quoted(t[1] ?? '')} is not a number. Stop with an error.` : `The argument ${quoted(t[1])} reads as ${arg} (${arg.toString(2)}).` })
    if (arg === null) return f
    f.push({ part: 'arg', say: arg > 15 ? `${arg} needs ${arg.toString(2).length} bits; the low half has 4 (0 to 15). Stop with an error.` : `${arg} fits in 4 bits: ${bits(arg, 4)}.` })
    if (arg > 15) return f
    f.push({ part: 'word', say: `${op} × 16 = ${op * 16} puts ${bits(op, 4)} in the top 4 bits; + ${arg} fills the low 4: ${op * 16 + arg}.` })
    return f
  }, [line]) // eslint-disable-line react-hooks/exhaustive-deps
  const steps = useSteps(frames, line, 1300)
  const part = steps.frame.part
  const on = p => (part === p ? 'fcu-hl fcu-hl-on' : 'fcu-hl')

  return <div className="fcu-widget">
    <div className="fcu-panel">
      <label className="fcu-text-field">An instruction <input type="text" value={line} onChange={e => setLine(e.target.value)} spellCheck={false} className="fcu-mono-in" /></label>
      <div className="fcu-examples" aria-label="Examples">{LINE_EXAMPLES.map(x => <button key={x} type="button" className={line === x ? 'fcu-on' : ''} onClick={() => setLine(x)}>{x}</button>)}</div>
      <div className="fcu-asm-line">
        <div className={`fcu-asm-box ${on('tok')}`}><span className="fcu-input-label">tokens</span><div className="fcu-token-row">{t.length ? t.map((p, i) => <span key={i} className="fcu-token fcu-token-kept">{quoted(p)}</span>) : <span className="fcu-muted">none</span>}</div></div>
        <table className={`fcu-values ${on('op')}`} aria-label="The opcode table: name to opcode">
          <caption>opcode table (OPS)</caption>
          <tbody>{OPS.map((name, k) => <tr key={name} className={k === op ? 'fcu-row-now' : ''}><td>{k}</td><td className="fcu-bitstr">{bits(k, 4)}</td><td className="fcu-asm">{name}</td></tr>)}</tbody>
        </table>
        <div className={`fcu-asm-box ${on('arg')}`}><span className="fcu-input-label">argument</span><strong className="fcu-mono">{op > 0 ? (arg === null ? 'not a number' : `${arg} = ${arg.toString(2)}`) : '—'}</strong></div>
      </div>
      <div className={`fcu-word-halves ${on('word')}`} aria-label="The word">
        {r?.word !== undefined ? <>
          <span className="fcu-half fcu-half-op"><small>opcode</small>{bits(r.word >> 4, 4)}</span>
          <span className="fcu-half"><small>argument</small>{bits(r.word & 15, 4)}</span>
          <span className="fcu-half-eq">= {r.word}</span>
        </> : r?.error ? <p className="fcu-feedback fcu-fail" role="status">{r.error}</p> : <span className="fcu-muted">no word (blank or comment line)</span>}
      </div>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next" /></div>
  </div>
}

const PROGRAMS = {
  countdown: `        LOADI 5      ; start at 5
        STORE 15
loop:   LOAD 15      ; the count
        JZ done      ; stop at 0
        SUB one
        STORE 15
        JUMP loop
done:   HALT
one:    DATA 1`,
  'add two': `      LOAD x
      ADD y
      STORE 15   ; the sum
      HALT
x:    DATA 20
y:    DATA 22`,
  'triangle 5': `loop:  LOAD n       ; numbers left to add?
       JZ done
       LOAD 15
       ADD n
       STORE 15     ; total = total + n
       LOAD n
       SUB one
       STORE n      ; n = n - 1
       JUMP loop
done:  HALT
n:     DATA 5
one:   DATA 1`,
  'with a mistake': `start:  LOADI 3
        STORE 15
        JUMP strat   ; misspelled label`,
}

/** The listing: for each line, its label, address and word, with the learner's own functions. */
function listingOf(fns, text) {
  const table = fns.symbols(text)
  let address = 0
  return { table, rows: text.split('\n').map(line => {
    const t = fns.tokens(line)
    const label = t.length ? fns.labelOf(t[0]) : null
    const rest = label === null ? t : t.slice(1)
    if (!rest.length) return { line, label, address: null }
    const r = fns.assembleWith(rest, table)
    return { line, label, address: address++, ...r }
  }) }
}

/** 3.3 and 3.5: write assembly, watch both passes, run the result. */
function AsmWidget({ fns, start }) {
  const [text, setText] = useState(PROGRAMS[start])
  const [tab, setTab] = useState('listing')
  const { table, rows } = useMemo(() => listingOf(fns, text), [fns, text])
  const result = fns.assemble(text)
  const tooLong = result.words && result.words.length > 16
  const frames = useMemo(() => {
    const f = [{ pass: 1, line: -1, say: 'Pass 1 reads every line only to count: which address each word will have, and which label names it.' }]
    rows.forEach((r, i) => {
      f.push({ pass: 1, line: i, say: r.address === null ? (r.label !== null ? `Line ${i + 1}: label ${r.label} only.` : `Line ${i + 1}: blank or comment, no address.`) : `Line ${i + 1} will be word ${r.address}${r.label !== null ? `, so ${r.label} → ${r.address} goes in the table` : ''}.` })
    })
    f.push({ pass: 2, line: -1, say: `The table is complete: ${Object.entries(table).map(([k, v]) => `${k} → ${v}`).join(', ') || 'no labels'}. Pass 2 assembles each line, looking names up.` })
    for (let i = 0; i < rows.length; i += 1) {
      const r = rows[i]
      if (r.address === null) continue
      const used = fns.tokens(r.line).find(w => w in table && !w.endsWith(':'))
      f.push({ pass: 2, line: i, say: r.error ? `Line ${i + 1}: ${r.error}. The assembler stops here.` : `Line ${i + 1}: ${used ? `${used} is ${table[used]} in the table, so ` : ''}word ${r.address} = ${r.word} (${bits(r.word, 8)}).` })
      if (r.error) break
    }
    return f
  }, [rows, table, fns])
  const steps = useSteps(frames, text, 1000)
  const fr = tab === 'passes' ? steps.frame : { pass: 3, line: rows.length }
  const showAddr = i => fr.pass > 1 || i <= fr.line
  const showWord = i => fr.pass > 2 || (fr.pass === 2 && i <= fr.line)
  const tableShown = fr.pass === 1 ? Object.fromEntries(rows.filter((r, i) => i <= fr.line && r.label !== null).map(r => [r.label, table[r.label]])) : table

  return <div className="fcu-widget">
    <div className="fcu-toggle-row">
      <Tabs tabs={[['listing', 'Listing'], ['passes', 'Step through the passes'], ['run', 'Run on the processor']]} value={tab} onChange={setTab} label="View" />
      <div className="fcu-examples" aria-label="Load a program">{Object.keys(PROGRAMS).map(p => <button key={p} type="button" className={text === PROGRAMS[p] ? 'fcu-on' : ''} onClick={() => setText(PROGRAMS[p])}>{p}</button>)}</div>
    </div>
    {tab !== 'run' ? <div className="fcu-panel fcu-asm-grid">
      <label className="fcu-text-field">Your program
        <textarea value={text} onChange={e => setText(e.target.value)} rows={Math.max(8, text.split('\n').length + 1)} spellCheck={false} className="fcu-mono-in fcu-asm-editor" />
      </label>
      <div>
        <table className="fcu-values fcu-listing" aria-label="Listing: each line, its address and its word">
          <thead><tr><th>line</th><th>source</th><th>addr</th><th>word</th><th>bits</th></tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i} className={r.error && showWord(i) ? 'fcu-row-err' : tab === 'passes' && fr.line === i ? 'fcu-row-now' : ''}>
            <td>{i + 1}</td>
            <td className="fcu-asm fcu-src">{r.line.trim() || ' '}</td>
            <td>{r.address !== null && showAddr(i) ? r.address : ''}</td>
            <td>{r.address !== null && showWord(i) ? (r.error ? '✗' : r.word) : ''}</td>
            <td className="fcu-bitstr">{r.word !== undefined && showWord(i) ? <><b>{bits(r.word, 8).slice(0, 4)}</b> {bits(r.word, 8).slice(4)}</> : ''}</td>
          </tr>)}</tbody>
        </table>
        <p className="fcu-input-label">symbol table</p>
        <div className="fcu-token-row">{Object.keys(tableShown).length ? Object.entries(tableShown).map(([k, v]) => <span key={k} className="fcu-token fcu-token-kept">{k} → {v}</span>) : <span className="fcu-muted">empty</span>}</div>
        {tab === 'listing' && (result.error ? <p className="fcu-feedback fcu-fail" role="status">Line {result.line}: {result.error}</p>
          : tooLong ? <p className="fcu-feedback fcu-fail" role="status">{result.words.length} words: memory holds 16.</p>
            : <p className="fcu-feedback fcu-pass" role="status">{result.words.length} words: {result.words.join(', ')}</p>)}
      </div>
    </div> : result.error || tooLong
      ? <p className="fcu-feedback fcu-fail" role="status">{result.error ? `Line ${result.line}: ${result.error}. Fix it in the listing first.` : 'The program needs more than 16 words.'}</p>
      : <CpuWidget key={result.words.join()} fns={fns} program={fns.toMemory(result.words)} />}
    {tab === 'passes' && <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite"><strong>Pass {fr.pass}.</strong> {steps.frame.say}</p><StepButtons steps={steps} label="Next" /></div>}
  </div>
}

export const AsmEditWidget = ({ fns }) => <AsmWidget fns={fns} start="countdown" />
export const AsmRunWidget = ({ fns }) => <AsmWidget fns={fns} start="triangle 5" />

const WORD_EXAMPLES = [{ label: 'a program', input: [117, 47, 31, 103, 72, 47, 82, 0, 1, 0, 0, 0, 0, 0, 0, 0] }, { label: 'odd words', input: [82, 200, 5, 0, 255, 16, 128, 31, 0, 0, 0, 0, 0, 0, 0, 0] }]

/** 3.4: memory words read back as text, one word stepped through, and the round trip over all 256. */
export function DisasmWidget({ fns }) {
  const [ex, setEx] = useState(0)
  const [mem, setMem] = useState(WORD_EXAMPLES[0].input)
  const [pick, setPick] = useState(1)
  const [checked, setChecked] = useState(-1)
  const [results, setResults] = useState([])
  const word = mem[pick]
  const hi = word >> 4, lo = word & 15, name = OPS[hi]
  const frames = [
    { say: `Word ${pick} is ${word}: ${bits(word, 8).slice(0, 4)} ${bits(word, 8).slice(4)}. Top half ${hi}, low half ${lo}.` },
    { say: name ? `Opcode ${hi} is ${name}.` : `Opcode ${hi}: OPS names only 0 to 7. Not an instruction.` },
    ...(name === 'HALT' ? [{ say: word === 0 ? 'HALT, and the word is 0.' : `HALT with argument ${lo} is nothing the assembler makes.` }] : []),
    { say: `disassemble gives ${quoted(fns.disassemble(word))}. ${fns.disassemble(word).startsWith('DATA') ? 'DATA keeps the exact number, so it assembles back to the same word.' : 'Labels and comments it once had are gone: they never reached memory.'}` },
  ]
  const steps = useSteps(frames, `${pick}:${word}`, 1300)
  useEffect(() => {
    if (checked < 0 || checked >= 256) return
    const t = setTimeout(() => {
      const next = []
      for (let w = checked; w < Math.min(256, checked + 16); w += 1) next.push(fns.roundTrip([w]))
      setResults(r => [...r, ...next])
      setChecked(c => c + 16)
    }, 60)
    return () => clearTimeout(t)
  }, [checked, fns])
  const all = checked >= 256 ? fns.roundTrip(Array.from({ length: 256 }, (_, w) => w)) : null
  const edit = (k, v) => setMem(m => m.map((w, j) => (j === k ? Math.max(0, Math.min(255, v)) : w)))

  return <div className="fcu-widget">
    <div className="fcu-panel">
      <Examples examples={WORD_EXAMPLES} value={ex} onChange={i => { setEx(i); setMem(WORD_EXAMPLES[i].input) }} label="Memory to read" />
      <div className="fcu-cpu">
        <div className="fcu-memtable">
          <table className="fcu-values" aria-label="Memory words and what disassemble makes of them">
            <thead><tr><th>#</th><th>word</th><th>bits</th><th>disassemble</th></tr></thead>
            <tbody>{mem.map((w, k) => <tr key={k} className={k === pick ? 'fcu-row-now' : ''} onClick={() => setPick(k)}>
              <td><button type="button" className="fcu-link-btn" onClick={() => setPick(k)} aria-label={`Step through word ${k}`}>{k}</button></td>
              <td><input type="number" min={0} max={255} value={w} aria-label={`word ${k}`} onChange={e => edit(k, Number(e.target.value) || 0)} className="fcu-word-in" /></td>
              <td className="fcu-bitstr"><b>{bits(w, 8).slice(0, 4)}</b> {bits(w, 8).slice(4)}</td>
              <td className="fcu-asm">{fns.disassemble(w)}</td>
            </tr>)}</tbody>
          </table>
        </div>
        <div>
          <p className="fcu-input-label">round trip: disassemble, then assemble again</p>
          <button type="button" className="fcu-primary" onClick={() => { setResults([]); setChecked(0) }} disabled={checked >= 0 && checked < 256}>Try every word, 0 to 255</button>
          <div className="fcu-rt-grid" role="img" aria-label={`Round trip results: ${results.filter(Boolean).length} of ${results.length} words came back the same`}>
            {Array.from({ length: 256 }, (_, w) => <span key={w} title={`${w}: ${fns.disassemble(w)}`} className={w >= results.length ? '' : results[w] ? 'fcu-rt-ok' : 'fcu-rt-bad'} />)}
          </div>
          <p className="fcu-muted">{results.length === 0 ? 'Each square is one word: green if it comes back as itself.' : `${results.filter(Boolean).length} of ${results.length} words came back as themselves.`}{all !== null && <> roundTrip of all 256 at once: <strong>{String(all)}</strong>.</>}</p>
        </div>
      </div>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next" /></div>
  </div>
}
