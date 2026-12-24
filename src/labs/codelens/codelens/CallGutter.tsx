import { useLayoutEffect, useState } from 'react'
import type { editor } from 'monaco-editor'
import { useCodeLensTheme } from './ThemeContext'
import type { CallLink } from './callLinks'

// The connectors sit in a narrow strip between the line numbers and the code.
// Each call is a line from the caller (hollow circle) to the function it
// entered (filled circle). Calls whose lines don't overlap on screen share a
// lane, so most programs need one or two lanes. When more calls overlap than
// there are lanes, they share the last lane and the circles, spread within the
// row and coloured by call depth, tell them apart.
const LANE = 2.5
const MAX_LANES = 4
const SHOWN = 6
const EDGE = 4 // room for the circles at the code side

/** The strip's width for a run. It stays the same while stepping, so the code never shifts sideways. */
export function gutterWidth(links: CallLink[]): number {
  // The most calls that are open at once, which is the most lanes a step can need.
  const marks = links.flatMap(l => [[l.start, 1], [l.end, -1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1])
  let open = 0, most = 0
  for (const [, change] of marks) most = Math.max(most, open += change)
  return EDGE + 2 + Math.min(MAX_LANES, SHOWN, most) * LANE
}

interface Placed { link: CallLink, a: number, b: number, lane: number }

/** Give each line the lane nearest the code whose other lines it doesn't touch. */
export function packLanes(spans: { link: CallLink, a: number, b: number }[]): Placed[] {
  const placed: Placed[] = []
  for (const span of spans) {
    const top = Math.min(span.a, span.b) - 3, bottom = Math.max(span.a, span.b) + 3
    let lane = 0
    while (lane < MAX_LANES - 1 && placed.some(p => p.lane === lane && Math.min(p.a, p.b) < bottom && Math.max(p.a, p.b) > top)) lane++
    placed.push({ ...span, lane })
  }
  return placed
}

export default function CallGutter({ ed, links, step, file, width }: {
  ed: editor.IStandaloneCodeEditor
  links: CallLink[]
  step: number
  file: string | null
  width: number
}) {
  const { theme: { ui } } = useCodeLensTheme()
  const [, update] = useState(0)
  useLayoutEffect(() => {
    let frame = 0
    const refresh = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => update(t => t + 1))
    }
    const listeners = [ed.onDidScrollChange(refresh), ed.onDidLayoutChange(refresh), ed.onDidChangeModelContent(refresh), ed.onDidContentSizeChange(refresh)]
    return () => { cancelAnimationFrame(frame); listeners.forEach(l => l.dispose()) }
  }, [ed])
  const active = links.filter(l => l.start <= step && step < l.end && (file === null || l.to.file === file || l.from.file === file))
  if (!active.length || !ed.getModel()) return null
  const colors = [ui.accentBright, ui.amber, ui.greenBright, ui.pink, ui.purple, ui.cyan]
  const info = ed.getLayoutInfo()
  const mid = (line: number) => {
    const point = ed.getScrolledVisiblePosition({ lineNumber: line, column: 1 })
    return point ? point.top + point.height / 2 : ed.getTopForLineNumber(line) - ed.getScrollTop() + 9
  }
  const visible = active.slice(-SHOWN)
  const names = visible.map(l => [l.name, 'from', l.from.file, 'line', l.from.line, 'to', l.to.file, 'line', l.to.line].filter(Boolean).join(' '))
  const right = width - 2.5
  const spans = visible.map(link => {
    const y = (end: 'from' | 'to') => {
      const loc = link[end]
      if (file && loc.file !== file) return -8
      // Circles that land on one row sit side by side in it, even for recursion.
      const peers = visible.filter(peer => peer[end].line === loc.line && (!file || peer[end].file === loc.file))
      const spacing = Math.min(3.5, 12 / Math.max(1, peers.length - 1))
      return mid(loc.line) + (peers.indexOf(link) - (peers.length - 1) / 2) * spacing
    }
    const a = y('from'), b = y('to')
    // A call to a function on the same line still gets a short visible loop.
    return a === b ? { link, a: a - 3, b: b + 3 } : { link, a, b }
  })
  return <svg role="img" aria-label={'Active calls: ' + names.join(', ')} width={width} height={info.height}
    style={{ position: 'absolute', top: 0, left: info.decorationsLeft, pointerEvents: 'none', zIndex: 4, overflow: 'hidden' }}>
    {packLanes(spans).map(({ link, a, b, lane }) => {
      const color = colors[link.depth % colors.length]
      const x = right - EDGE - lane * LANE
      const d = `M${right} ${a} H${x} V${b} H${right}`
      return <g key={link.start} stroke={color} strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" fill="none">
        {/* A halo in the editor's colour keeps crossing lines apart. */}
        <path d={d} stroke={ui.panelBg} strokeWidth={2.4}/>
        <path d={d}/>
        <circle cx={right} cy={a} r={1.6} fill={ui.panelBg}/>
        <circle cx={right} cy={b} r={1.6} fill={color}/>
      </g>
    })}
  </svg>
}
