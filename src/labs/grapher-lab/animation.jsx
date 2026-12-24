// Plays an animation drawn by the learner's code. In the sandbox, animate(count, draw) records each
// frame's drawing commands; here they are replayed on a real canvas. Only drawing methods and
// drawing properties are replayed, so a recorded frame can do nothing but draw.
import { useEffect, useRef, useState } from 'react'
import { PICTURE } from './runner-core.js'

const METHODS = new Set(['beginPath', 'closePath', 'moveTo', 'lineTo', 'arc', 'arcTo', 'ellipse', 'rect', 'fill', 'stroke', 'fillRect', 'strokeRect', 'clearRect', 'fillText', 'strokeText', 'quadraticCurveTo', 'bezierCurveTo', 'save', 'restore', 'translate', 'rotate', 'scale', 'setLineDash'])
const PROPERTIES = new Set(['fillStyle', 'strokeStyle', 'lineWidth', 'font', 'globalAlpha', 'textAlign', 'textBaseline', 'lineCap', 'lineJoin'])

/** Draw one recorded frame on a 2× canvas, over the theme's background. */
export function replay(canvas, ops, colors) {
  const ctx = canvas.getContext('2d')
  ctx.setTransform(2, 0, 0, 2, 0, 0)
  ctx.globalAlpha = 1
  ctx.setLineDash([])
  ctx.fillStyle = colors?.bg || '#fff'
  ctx.fillRect(0, 0, PICTURE.width, PICTURE.height)
  ctx.font = '12px system-ui, sans-serif'
  for (const op of ops || []) {
    const [name, ...args] = op
    try {
      if (name === 'set') { if (PROPERTIES.has(args[0])) ctx[args[0]] = args[1] }
      else if (METHODS.has(name)) ctx[name](...args)
    } catch { /* a bad argument draws nothing, as on a real canvas */ }
  }
}

/** A canvas with play, pause and a scrubber. `fps` frames a second; loops. */
export default function FramePlayer({ frames, colors, label = 'Animation drawn by your code', fps = 30 }) {
  const canvas = useRef(null)
  const [at, setAt] = useState(0)
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const [playing, setPlaying] = useState(!reduced)
  const count = frames?.length || 0
  useEffect(() => { setAt(0); setPlaying(!reduced) }, [frames, reduced])
  useEffect(() => { if (canvas.current && count) replay(canvas.current, frames[Math.min(at, count - 1)], colors) }, [at, frames, colors, count])
  useEffect(() => {
    if (!playing || count < 2) return
    const timer = setInterval(() => setAt(i => (i + 1) % count), 1000 / fps)
    return () => clearInterval(timer)
  }, [playing, count, fps])
  return <div className="gr-player">
    <canvas ref={canvas} width={PICTURE.width * 2} height={PICTURE.height * 2} role="img" aria-label={`${label}: frame ${at + 1} of ${count}`} />
    <div className="gr-player-bar">
      <button type="button" onClick={() => setPlaying(p => !p)} aria-label={playing ? 'Pause' : 'Play'} disabled={count < 2}>{playing ? '❚❚' : '▶'}</button>
      <input type="range" min={0} max={Math.max(0, count - 1)} value={at} onChange={e => { setPlaying(false); setAt(Number(e.target.value)) }} aria-label="Frame" />
      <span className="gr-muted">{at + 1} / {count}</span>
    </div>
  </div>
}
