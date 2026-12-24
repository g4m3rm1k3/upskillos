import { useLayoutEffect, useState } from 'react'
import type { editor } from 'monaco-editor'
import { useCodeLensTheme } from './ThemeContext'
import type { CallLink } from './callLinks'

export const gutterWidth = 22

export default function CallGutter({ ed, links, step, file }: {
  ed: editor.IStandaloneCodeEditor
  links: CallLink[]
  step: number
  file: string | null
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
  const visible = active.slice(-6)
  const names = visible.map(l => [l.name, 'from', l.from.file, 'line', l.from.line, 'to', l.to.file, 'line', l.to.line].filter(Boolean).join(' '))
  const right = gutterWidth - 3
  const paths = visible.map((link, i) => {
    const y = (end: 'from' | 'to') => {
      const loc = link[end]
      if (file && loc.file !== file) return -8
      // Spread the circles within one line, even for recursive calls.
      const peers = visible.filter(peer => peer[end].line === loc.line)
      const spacing = Math.min(4.5, 13 / Math.max(1, peers.length - 1))
      return mid(loc.line) + (peers.indexOf(link) - (peers.length - 1) / 2) * spacing
    }
    const from = y('from')
    const to = y('to')
    const same = from === to
    return { link, x: 14.5 - i * 2.6, a: from - (same ? 4 : 0), b: to + (same ? 4 : 0) }
  })
  return <svg role="img" aria-label={'Active calls: ' + names.join(', ')} width={gutterWidth} height={info.height}
    style={{ position: 'absolute', top: 0, left: info.decorationsLeft, pointerEvents: 'none', zIndex: 4, overflow: 'hidden' }}>
    {paths.map(({ link, x, a, b }, i) => {
      const color = colors[link.depth % colors.length]
      // Bridge crossings with a small arc instead of a junction. Nearby
      // parallel lines share one bridge so the gutter stays narrow.
      const horizontal = (y: number) => {
        const crossed = paths.slice(0, i).filter(p => y > Math.min(p.a,p.b) + 2 && y < Math.max(p.a,p.b) - 2)
        if (!crossed.length) return `M${x} ${y} H${right}`
        const start = crossed[crossed.length-1].x - 1.3
        const end = crossed[0].x + 1.3
        return `M${x} ${y} H${start} A${(end-start)/2} 1.9 0 0 1 ${end} ${y} H${right}`
      }
      const d = `M${x} ${a} V${b} ${horizontal(a)} ${horizontal(b)}`
      return <g key={link.start} stroke={color} strokeWidth={1.4} strokeLinecap="round" fill="none">
        <path d={d} stroke={ui.panelBg} strokeWidth={2.5}/>
        <path d={d}/>
        <circle cx={right} cy={a} r={1.8} fill={ui.panelBg}/>
        <circle cx={right} cy={b} r={1.8} fill={color}/>
      </g>
    })}
  </svg>
}
