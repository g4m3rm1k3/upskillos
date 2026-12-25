// Stepping through a sequence of frames: shared by the code flow charts and every widget's mechanism mode.
// The buttons sit at the bottom of their panel and never move; the message grows into the space above.
import { useEffect, useRef, useState } from 'react'

/** Step state over `frames`. Resets to the first frame when `key` changes. */
export function useSteps(frames, key, ms = 900) {
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(false)
  const last = frames.length - 1
  useEffect(() => { setI(0); setPlaying(false) }, [key])
  useEffect(() => {
    if (!playing) return
    if (i >= last) { setPlaying(false); return }
    const t = setTimeout(() => setI(n => Math.min(n + 1, last)), ms)
    return () => clearTimeout(t)
  }, [playing, i, last, ms])
  const at = Math.min(i, Math.max(0, last))
  return {
    i: at, frame: frames[at], last,
    next: () => setI(n => Math.min(n + 1, last)),
    back: () => setI(n => Math.max(n - 1, 0)),
    reset: () => { setI(0); setPlaying(false) },
    toEnd: () => { setI(last); setPlaying(false) },
    play: () => { if (at >= last) setI(0); setPlaying(p => !p) },
    playing,
  }
}

/** Start · Back · Step · Play, with the position. Arrow keys step when the panel has focus. */
export function StepButtons({ steps, label = 'Step' }) {
  return <div className="fcu-step-buttons">
    <button type="button" onClick={steps.reset} disabled={steps.i === 0 && !steps.playing} aria-label="Back to the start">⏮</button>
    <button type="button" onClick={steps.back} disabled={steps.i === 0} aria-label="One step back">◀ Back</button>
    <button type="button" className="fcu-primary" onClick={steps.next} disabled={steps.i >= steps.last}>{label} ▶</button>
    <button type="button" onClick={steps.play} aria-pressed={steps.playing}>{steps.playing ? '❚❚ Pause' : '▶▶ Play'}</button>
    <span className="fcu-step-count" aria-live="off">{steps.i + 1} / {steps.last + 1}</span>
  </div>
}

/** Arrow-key stepping for a focused container. */
export function useArrowKeys(steps) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const onKey = e => {
      if (e.target.closest('input, textarea, select')) return
      if (e.key === 'ArrowRight') { e.preventDefault(); steps.next() }
      if (e.key === 'ArrowLeft') { e.preventDefault(); steps.back() }
    }
    el.addEventListener('keydown', onKey)
    return () => el.removeEventListener('keydown', onKey)
  })
  return ref
}

/** Chooser between a widget's or chart's examples. */
export function Examples({ examples, value, onChange, label = 'Example' }) {
  return <div className="fcu-examples" role="radiogroup" aria-label={label}>
    {examples.map((ex, i) => <button key={ex.label} type="button" role="radio" aria-checked={value === i} className={value === i ? 'fcu-on' : ''} onClick={() => onChange(i)}>{ex.label}</button>)}
  </div>
}
