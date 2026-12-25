// Lessons 4.15–4.19: the screen and keyboard. The program is compiled with the learner's compile2 and placed
// with placeDevices, then run on their cpuStep2 in small chunks so the page stays responsive. Each change
// to the screen's words is kept, so the drawing can be replayed point by point; the keyboard writes the
// key word (240) before every step from the typed keys, as runDevices does.
import { useEffect, useRef, useState } from 'react'

const SCREEN = 224, SCREEN_ROWS = 16, KEY = 240, LIMIT = 20000, CHUNK = 400
const DEVICES = '\nscreen = [' + Array(SCREEN_ROWS).fill(0).join(', ') + ']\nkey = [0]'
const ROWS_DEMO = 'screen[0] = 4095\nscreen[2] = 2048 + 1\ny = 4\nwhile y < 16 {\n  screen[y] = 2730\n  y = y + 2\n}'
const PLOT_DEMO = '\ni = 0\nwhile i < 12 {\n  plot(i, i)\n  plot(11 - i, i)\n  i = i + 1\n}'

const keyEvents = text => {
  const events = [{ at: 0, code: 0 }]
  ;[...text].forEach((ch, i) => { events.push({ at: 100 + i * 200, code: ch.charCodeAt(0) }); events.push({ at: 200 + i * 200, code: 0 }) })
  return events
}
const rowsOf = mem => mem.slice(SCREEN, SCREEN + SCREEN_ROWS).map(w => w.toString(2).padStart(12, '0'))

// Lesson 4.19: play the learner's game live. The key word holds the code of the key held down right now
// (arrow keys stand for A and D), and the processor runs a chunk of steps every frame until the game halts.
const ARROWS = { ArrowLeft: 65, ArrowRight: 68 }
const codeOfKey = e => ARROWS[e.key] ?? (e.key.length === 1 ? e.key.toUpperCase().charCodeAt(0) : 0)

function GameMode({ fns }) {
  const [wait, setWait] = useState(10)
  const [state, setState] = useState(null) // { rows, steps, score, miss, halted, error, playing }
  const key = useRef(0)
  const live = useRef(null)
  const screenRef = useRef(null)

  const stop = () => { if (live.current) live.current.stop = true }
  const play = () => {
    stop()
    let asm, words
    try {
      asm = fns.placeDevices(fns.compile2(fns.gameProgram(wait) + DEVICES, ''))
      const r = fns.assembleFor(asm, fns.assembleWith2)
      if (r.error) throw new Error(`line ${r.line}: ${r.error}`)
      words = r.words
    } catch (e) { setState({ error: String(e.message ?? e) }); return }
    const at = fns.symbols(asm)
    const token = { stop: false }
    live.current = token
    let cpu = { pc: 0, a: 0, sp: 0, mem: fns.memory2(words), halted: false }
    let steps = 0
    const show = playing => setState({ rows: rowsOf(cpu.mem), steps, score: cpu.mem[at.score], miss: cpu.mem[at.miss], halted: cpu.halted, playing })
    const frame = () => {
      if (token.stop) { show(false); return }
      for (let n = 0; n < 120 && !cpu.halted; n++) {
        cpu.mem[KEY] = key.current
        cpu = fns.cpuStep2(cpu)
        steps += 1
      }
      show(!cpu.halted)
      if (!cpu.halted) requestAnimationFrame(frame)
    }
    screenRef.current?.focus()
    requestAnimationFrame(frame)
  }
  useEffect(() => stop, [])
  const press = code => { key.current = code }
  const rows = state?.rows ?? Array(SCREEN_ROWS).fill('0'.repeat(12))

  return <div className="fcu-widget">
    <div className="fcu-panel">
      <div className="fcu-toggle-row">
        <button type="button" className="fcu-primary" onClick={play}>{state?.playing ? 'Start again' : 'Play on your machine'}</button>
        {state?.playing && <button type="button" onClick={stop}>Stop</button>}
        <label className="fcu-check">wait loop <input type="range" min={0} max={80} value={wait} onChange={e => setWait(Number(e.target.value))} aria-label="How long the wait loop runs each frame" /> {wait}</label>
      </div>
      {state?.error && <p className="fcu-error" role="alert">{state.error}</p>}
      <div className="fcu-dev-wrap">
        <div ref={screenRef} tabIndex={0} className="fcu-dev-screen" role="img" aria-label={`Game screen. Hold A or the left arrow to move left, D or the right arrow to move right. Score ${state?.score ?? 0}, missed ${state?.miss ?? 0}.`}
          onKeyDown={e => { const c = codeOfKey(e); if (c) { press(c); e.preventDefault() } }}
          onKeyUp={() => press(0)} onBlur={() => press(0)}>
          {rows.map((row, y) => [...row].map((b, x) => <span key={`${y}-${x}`} className={b === '1' ? 'fcu-px fcu-px-on' : 'fcu-px'} />))}
        </div>
        <div className="fcu-dev-side">
          <p><strong>score {state?.score ?? 0}</strong> · missed {state?.miss ?? 0} of 3</p>
          <p className="fcu-muted">{state ? (state.halted ? `Game over: your program halted after ${state.steps} steps.` : state.playing ? `${state.steps} steps so far` : 'Stopped.') : 'Click the screen, then hold A or ← to go left and D or → to go right.'}</p>
          <div className="fcu-toggle-row">
            <button type="button" onPointerDown={() => press(65)} onPointerUp={() => press(0)} onPointerLeave={() => press(0)} aria-label="Hold to move left (key A)">◀ A</button>
            <button type="button" onPointerDown={() => press(68)} onPointerUp={() => press(0)} onPointerLeave={() => press(0)} aria-label="Hold to move right (key D)">D ▶</button>
          </div>
          <p className="fcu-muted">The screen shows words 224 to 239 as the program changes them. The key word, 240, holds the code of the key you are holding, or 0.</p>
        </div>
      </div>
    </div>
  </div>
}

export default function DevicesWidget({ fns }) {
  if (fns.gameProgram) return <GameMode fns={fns} />
  return <DevicesRun fns={fns} />
}

function DevicesRun({ fns }) {
  const start = fns.graphProgram ? null : fns.readLineTally ? fns.readLineTally().trim() : fns.plotTally ? (fns.plotTally() + PLOT_DEMO).trim() : ROWS_DEMO
  const [src, setSrc] = useState(start ?? '')
  const [f, setF] = useState('x * x / 9')
  const [typed, setTyped] = useState('HI')
  const [run, setRun] = useState(null) // { frames, steps, halted, done, error, out }
  const [at, setAt] = useState(0)
  const cancel = useRef(null)
  const program = fns.graphProgram ? fns.graphProgram(f).trim() : src

  const go = () => {
    if (cancel.current) cancel.current.stop = true
    const token = { stop: false }
    cancel.current = token
    let asm, words, size
    try {
      const lib = fns.library ? fns.library() : ''
      const compiled = fns.compile2(program + DEVICES, lib)
      size = fns.symbols(compiled).screen
      asm = fns.placeDevices(compiled)
      const r = fns.assembleFor(asm, fns.assembleWith2)
      if (r.error) throw new Error(`line ${r.line}: ${r.error}`)
      words = r.words
    } catch (e) { setRun({ error: String(e.message ?? e), frames: [] }); return }
    const keys = fns.typing && !fns.graphProgram ? keyEvents(typed + '\n') : [{ at: 0, code: 0 }]
    const outAt = fns.symbols(asm).out
    let cpu = { pc: 0, a: 0, sp: 0, mem: fns.memory2(words), halted: false }
    let steps = 0
    const frames = [{ step: 0, rows: rowsOf(cpu.mem) }]
    const tick = () => {
      if (token.stop) return
      const end = Math.min(LIMIT, steps + CHUNK)
      while (!cpu.halted && steps < end) {
        const held = keys.filter(k => k.at <= steps)
        cpu.mem[KEY] = held[held.length - 1].code
        const before = cpu.mem.slice(SCREEN, SCREEN + SCREEN_ROWS).join()
        cpu = fns.cpuStep2(cpu)
        steps += 1
        if (cpu.mem.slice(SCREEN, SCREEN + SCREEN_ROWS).join() !== before) frames.push({ step: steps, rows: rowsOf(cpu.mem) })
      }
      const done = cpu.halted || steps >= LIMIT
      let out = null
      if (outAt !== undefined) {
        const codes = []
        for (let i = outAt; i < outAt + 16 && cpu.mem[i]; i++) codes.push(cpu.mem[i])
        out = String.fromCharCode(...codes).trimEnd()
      }
      setRun({ frames: [...frames], steps, halted: cpu.halted, done, key: cpu.mem[KEY], words: size, out })
      setAt(frames.length - 1)
      if (!done) setTimeout(tick, 0)
    }
    setRun({ frames, steps: 0, done: false })
    setTimeout(tick, 0)
  }
  useEffect(() => () => { if (cancel.current) cancel.current.stop = true }, [])

  const frame = run?.frames?.[Math.min(at, (run?.frames?.length ?? 1) - 1)]
  return <div className="fcu-widget">
    <div className="fcu-panel">
      {fns.graphProgram
        ? <div className="fcu-toggle-row">
          <label className="fcu-check">y = <input className="fcu-mono-in" value={f} onChange={e => setF(e.target.value)} spellCheck={false} style={{ width: 160 }} aria-label="The function of x to draw" /></label>
          {['x * x / 9', '15 - x', 'x / 2 + 3', 'x * 3 / 2'].map(g => <button key={g} type="button" onClick={() => setF(g)}>{g}</button>)}
        </div>
        : <label className="fcu-text-field">Tally 2 program (the lists screen and key are added for you) <textarea value={src} onChange={e => setSrc(e.target.value)} rows={Math.min(14, Math.max(6, src.split('\n').length + 1))} spellCheck={false} className="fcu-mono-in fcu-asm-editor" /></label>}
      <div className="fcu-toggle-row">
        {fns.typing && !fns.graphProgram && <label className="fcu-check">keys to type (Enter is added): <input className="fcu-mono-in" value={typed} onChange={e => setTyped(e.target.value.slice(0, 8))} style={{ width: 110 }} /></label>}
        <button type="button" className="fcu-primary" onClick={go}>Run on your machine</button>
        {run && !run.error && <span className="fcu-muted">{run.done ? (run.halted ? `halted after ${run.steps} steps` : `stopped at ${LIMIT} steps (still waiting?)`) : `running… ${run.steps} steps`}{run.words ? ` · program and data: ${run.words} of the 224 words below the screen` : ''}</span>}
      </div>
      {run?.error && <p className="fcu-error" role="alert">{run.error}</p>}
      <div className="fcu-dev-wrap">
        <div className="fcu-dev-screen" role="img" aria-label={frame ? `Screen: ${frame.rows.map(r => r.replace(/1/g, '#').replace(/0/g, '.')).join(' / ')}` : 'Screen, empty'}>
          {(frame?.rows ?? Array(SCREEN_ROWS).fill('0'.repeat(12))).map((row, y) => [...row].map((b, x) => <span key={`${y}-${x}`} className={b === '1' ? 'fcu-px fcu-px-on' : 'fcu-px'} />))}
        </div>
        <div className="fcu-dev-side">
          {run?.frames?.length > 1 && <label className="fcu-check">screen change <input type="range" min={0} max={run.frames.length - 1} value={Math.min(at, run.frames.length - 1)} onChange={e => setAt(Number(e.target.value))} aria-label="Replay the screen changes" /> {Math.min(at, run.frames.length - 1)} of {run.frames.length - 1}</label>}
          {frame && <p className="fcu-muted">at step {frame.step}</p>}
          {run?.done && <p className="fcu-muted">key word (240) at the end: {run.key}</p>}
          {run?.out != null && run.done && <p>out = <code>"{run.out}"</code></p>}
          <p className="fcu-muted">Words 224 to 239 are the 16 rows; each row's 12 bits are its pixels, the top bit on the left.</p>
        </div>
      </div>
    </div>
  </div>
}
