// Lesson 0.2: Morse. A key to hold (a quick tap is a dot, a longer press a dash; a pause ends the letter),
// the decoding tree with the path of the signals so far lit (dot left, dash right), and Send, which steps
// a message through the tree one signal at a time.
import { useEffect, useMemo, useRef, useState } from 'react'
import { StepButtons, useSteps } from '../steps.jsx'

// The standard table, used only to draw the tree. Decoding goes through the decode function in use.
const MORSE = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..' }
const LETTER = Object.fromEntries(Object.entries(MORSE).map(([l, c]) => [c, l]))
const DASH_MS = 220, LETTER_GAP_MS = 750, WORD_GAP_MS = 1800

/** Every node of the tree to depth 4: its code, and where it sits. */
const NODES = (() => {
  const out = [{ code: '', x: 320, y: 24 }]
  for (let d = 1; d <= 4; d++) {
    const count = 2 ** d
    for (let i = 0; i < count; i++) {
      const code = i.toString(2).padStart(d, '0').replace(/0/g, '.').replace(/1/g, '-')
      out.push({ code, x: ((i + 0.5) * 640) / count, y: 24 + d * 50 })
    }
  }
  return out
})()
const at = Object.fromEntries(NODES.map(n => [n.code, n]))

function Tree({ path }) {
  const onPath = code => path.startsWith(code)
  return <svg viewBox="0 0 640 262" className="fcu-tree" role="img" aria-label={path ? `Decoding tree: the signals ${path} lead to ${LETTER[path] ?? 'no letter'}` : 'Decoding tree: dot goes left, dash goes right'}>
    {NODES.filter(n => n.code).map(n => {
      const parent = at[n.code.slice(0, -1)]
      const lit = path && onPath(n.code)
      return <line key={`e${n.code}`} x1={parent.x} y1={parent.y} x2={n.x} y2={n.y} className={lit ? 'fcu-tree-edge fcu-lit' : 'fcu-tree-edge'} />
    })}
    {NODES.map(n => {
      const letter = n.code ? LETTER[n.code] : 'start'
      const lit = path !== null && onPath(n.code) && n.code.length <= path.length
      const here = path === n.code
      return <g key={n.code || 'root'} className={`fcu-tree-node ${lit ? 'fcu-lit' : ''} ${here ? 'fcu-here' : ''} ${letter ? '' : 'fcu-empty'}`}>
        <circle cx={n.x} cy={n.y} r={n.code ? 13 : 20} />
        <text x={n.x} y={n.y + 4.5} textAnchor="middle">{letter || '·'}</text>
      </g>
    })}
    <text x={8} y={254} className="fcu-sym-label">dot (.) → left</text>
    <text x={632} y={254} textAnchor="end" className="fcu-sym-label">dash (−) → right</text>
  </svg>
}

/** A tone while the lamp is on, if sound is switched on. */
function useTone(on, enabled) {
  const ctx = useRef(null)
  const osc = useRef(null)
  useEffect(() => {
    if (!enabled || !on) return
    try {
      ctx.current ??= new (window.AudioContext || window.webkitAudioContext)()
      const o = ctx.current.createOscillator(), g = ctx.current.createGain()
      o.frequency.value = 620; g.gain.value = 0.08
      o.connect(g).connect(ctx.current.destination); o.start()
      osc.current = o
    } catch { /* no audio available */ }
    return () => { try { osc.current?.stop() } catch { /* already stopped */ } osc.current = null }
  }, [on, enabled])
}

function KeyPanel({ fns, sound }) {
  const [down, setDown] = useState(false)
  const [group, setGroup] = useState('')
  const [text, setText] = useState('')
  const [last, setLast] = useState(null)
  const pressedAt = useRef(0)
  const groupRef = useRef('')
  const timers = useRef([])
  useTone(down, sound)
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = [] }
  useEffect(() => clear, [])
  const press = () => { if (down) return; clear(); pressedAt.current = performance.now(); setDown(true) }
  const release = () => {
    if (!down) return
    setDown(false)
    const ms = performance.now() - pressedAt.current
    const signal = ms < DASH_MS ? '.' : '-'
    setLast({ signal, ms: Math.round(ms) })
    const next = groupRef.current + signal
    groupRef.current = next
    setGroup(next)
    // A pause ends the letter; a longer pause ends the word. A new press clears both timers.
    timers.current.push(setTimeout(() => {
      setText(t => t + fns.decode(next))
      groupRef.current = ''
      setGroup('')
      timers.current.push(setTimeout(() => setText(t => (t.endsWith(' ') || !t ? t : t + ' ')), WORD_GAP_MS - LETTER_GAP_MS))
    }, LETTER_GAP_MS))
  }
  return <div className="fcu-keypanel">
    <div className="fcu-key-row">
      <button type="button" className={down ? 'fcu-morse-key fcu-down' : 'fcu-morse-key'} aria-label="Morse key: hold to send a signal"
        onPointerDown={e => { e.currentTarget.setPointerCapture?.(e.pointerId); press() }} onPointerUp={release} onPointerCancel={release}
        onKeyDown={e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press() } }}
        onKeyUp={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); release() } }}>
        <span className="fcu-key-knob" />KEY
      </button>
      <svg viewBox="0 0 60 60" className="fcu-minilamp" aria-hidden="true">{down && <circle cx="30" cy="30" r="28" className="fcu-glow" />}<circle cx="30" cy="30" r="16" className={down ? 'fcu-lamp fcu-lit' : 'fcu-lamp'} /></svg>
      <div className="fcu-key-read">
        <div>This letter so far: <code className="fcu-group">{group || '—'}</code> {group && <span className="fcu-muted">→ {LETTER[group] ?? 'no letter yet'}</span>}</div>
        <div className="fcu-muted">{last ? `Last press ${last.ms} ms: ${last.signal === '.' ? 'a dot' : 'a dash'} (under ${DASH_MS} ms is a dot)` : `Hold the key (or focus it and hold Space). Pause ${LETTER_GAP_MS} ms to end a letter.`}</div>
        <div className="fcu-decoded">Decoded by <code>decode</code>: <strong>{text || '—'}</strong> {text && <button type="button" onClick={() => { clear(); setText(''); groupRef.current = ''; setGroup('') }}>Clear</button>}</div>
      </div>
    </div>
    <Tree path={group} />
  </div>
}

function SendPanel({ fns }) {
  const [text, setText] = useState('SOS')
  const encoded = fns.encode(text)
  const frames = useMemo(() => {
    const out = [{ path: '', lamp: false, say: `encode("${text}") gives ${encoded || 'nothing'}. Step through it signal by signal.`, sent: '' }]
    let sent = ''
    for (const group of encoded.split(' ').filter(Boolean)) {
      if (group === '/') { sent += ' '; out.push({ path: '', lamp: false, say: 'A word gap: 7 units of darkness.', sent }); continue }
      let path = ''
      for (const s of group) {
        path += s
        out.push({ path, lamp: true, say: `${s === '.' ? 'Dot: a short flash' : 'Dash: a long flash'}. In the tree, go ${s === '.' ? 'left' : 'right'}: now at ${LETTER[path] ?? 'a spot with no letter'}.`, sent })
      }
      sent += LETTER[group] ?? '?'
      out.push({ path: group, lamp: false, say: `A letter gap: the receiver stops at ${LETTER[group] ?? '?'} and writes it down.`, sent })
    }
    return out
  }, [text, encoded])
  const steps = useSteps(frames, text, 600)
  const f = steps.frame
  return <div className="fcu-sendpanel">
    <div className="fcu-send-head">
      <label>Send: <input value={text} onChange={e => setText(e.target.value.slice(0, 16))} aria-label="Text to send in Morse" /></label>
      <code className="fcu-encoded">{encoded}</code>
    </div>
    <div className="fcu-send-body">
      <svg viewBox="0 0 60 60" className="fcu-minilamp" aria-hidden="true">{f.lamp && <circle cx="30" cy="30" r="28" className="fcu-glow" />}<circle cx="30" cy="30" r="16" className={f.lamp ? 'fcu-lamp fcu-lit' : 'fcu-lamp'} /></svg>
      <span>Received: <strong>{f.sent || '—'}</strong></span>
    </div>
    <Tree path={f.path} />
    <div className="fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{f.say}</p><StepButtons steps={steps} label="Next signal" /></div>
  </div>
}

export default function MorseWidget({ fns }) {
  const [mode, setMode] = useState('key')
  const [sound, setSound] = useState(false)
  return <div className="fcu-widget">
    <div className="fcu-tabs" role="tablist" aria-label="Morse widget">
      <button type="button" role="tab" aria-selected={mode === 'key'} onClick={() => setMode('key')}>Key it yourself</button>
      <button type="button" role="tab" aria-selected={mode === 'send'} onClick={() => setMode('send')}>Step through a message</button>
      <label className="fcu-check"><input type="checkbox" checked={sound} onChange={e => setSound(e.target.checked)} /> Sound</label>
    </div>
    {mode === 'key' ? <KeyPanel fns={fns} sound={sound} /> : <SendPanel fns={fns} />}
  </div>
}
