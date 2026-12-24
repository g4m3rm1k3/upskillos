import { useEffect, useMemo, useRef, useState } from 'react'
import type { DiagramModel } from './diagramModel'
import { layoutFlow, rowFor, type Routine } from './sourceFlow'
import { glide } from './DiagramPanel'

// A stable map of one routine. Only the visits up to the current clock
// position are coloured. Unexecuted statements still navigate to source.
export default function FlowMap({ routines, model, step, seek, show, moveMs = 450 }: {
  routines: Routine[]
  model: DiagramModel
  step: number
  seek: (index: number) => void
  show: (file: string, line: number) => void
  moveMs?: number
}) {
  const [chosen, setChosen] = useState(-1)
  const scroll = useRef<HTMLDivElement>(null)
  const pos = model.positions[step]
  const current = model.nodes[pos]
  const line = current.line
  const routine = routines[chosen] ?? routines.find(r => r.name !== 'Program' && line >= r.line && line <= r.end) ?? routines[0]
  const rows = useMemo(() => layoutFlow(routine.body), [routine])
  const matching = useMemo(() => {
    const matches = new Map<number, number[]>()
    for (const [i, r] of rows.entries()) {
      if (!matches.has(r.line)) matches.set(r.line, [])
      matches.get(r.line)!.push(i)
    }
    return model.nodes.map(n => {
      const possible = matches.get(n.line)
      if (!possible) return -1
      return possible.length === 1 ? possible[0] : rowFor(rows, n)
    })
  }, [rows, model])
  const visits = new Map<number, number[]>()
  const outcomes = new Map<number, boolean>()
  for (let i = 0; i <= pos; i++) {
    const n = model.nodes[i]
    const at = matching[i]
    if (at < 0) continue
    if (!visits.has(at)) visits.set(at, [])
    if (n.kind === 'action' || n.kind === 'iteration' || n.kind === 'decision') {
      const indices = visits.get(at)!
      if (n.kind === 'decision' && matching[i-1] === at && model.nodes[i-1]?.kind === 'action') indices.pop()
      if (n.kind !== 'iteration' || model.nodes[i-1]?.kind !== 'decision') indices.push(n.index)
    }
    if (n.result !== undefined) outcomes.set(at, n.result)
  }
  const active = matching[pos]
  const height = 92
  useEffect(() => {
    const pane = scroll.current
    if (!pane || active < 0) return
    // Keep the current box in the middle part of the pane, gliding there.
    const y = active * height
    if (y < pane.scrollTop + pane.clientHeight * 0.15 || y + height > pane.scrollTop + pane.clientHeight * 0.85)
      glide(pane, y - pane.clientHeight / 2 + height / 2, moveMs)
  }, [active, routine])
  return <>
    <div className="dg-row dg-routines">
      <select aria-label="Flowchart function" value={chosen} onChange={e => setChosen(Number(e.target.value))}>
        <option value={-1}>Follow execution</option>
        {routines.map((r,i) => <option key={i} value={i}>{r.name} · L{r.line}</option>)}
      </select>
      <strong>{routine.name}</strong>
    </div>
    <div className="dg-scroll" ref={scroll}>
      {!rows.length ? <p>Use Path for a routine this large.</p> : <div className="dg-map" style={{ height: rows.length * height + 45 }}>
        <svg width="100%" height={rows.length * height + 45} style={{ position: 'absolute', inset: 0 }} aria-hidden>
          {rows.flatMap((row, i) => {
            const y = i * height + 32
            const decision = row.alternate !== undefined
            return [row.next, row.alternate].map((target, j) => {
              if (target === undefined) return null
              const direct = target === i + 1
              const backwards = target <= i
              const side = backwards ? (3 + i % 4 * 3) + '%' : (97 - i % 4 * 3) + '%'
              const x = backwards ? '16%' : '84%'
              const to = target * height + (target === rows.length ? 15 : 32)
              const taken = outcomes.get(i)
              const lit = decision && taken !== undefined && taken === (j === 0) && !(i === active && current.result === undefined)
              const color = lit ? 'var(--dg-green)' : 'var(--dg-muted)'
              return <g key={i + '-' + j} stroke={color} strokeWidth={lit ? 2.5 : 1.4} fill="none">
                {direct ? <>
                  <line x1="50%" x2="50%" y1={y+29} y2={y+58}/>
                  <svg x="50%" y={y+49} width="1" height="1" overflow="visible"><path d="M-4 3 L0 9 L4 3"/></svg>
                </> : <>
                  <line x1={x} x2={side} y1={y+9} y2={y+9}/>
                  <line x1={side} x2={side} y1={y+9} y2={to-6}/>
                  <line x1={side} x2={x} y1={to-6} y2={to-6}/>
                  <svg x={x} y={to-6} width="1" height="1" overflow="visible"><path d={backwards ? 'M-6 -4 L0 0 L-6 4' : 'M6 -4 L0 0 L6 4'}/></svg>
                </>}
                {decision && <text x={direct ? '57%' : backwards ? '8%' : '92%'} y={direct ? y+46 : y+4} stroke="none" fontSize="11" textAnchor="middle"
                  fill={lit ? color : 'var(--dg-muted)'}>{j ? 'False' : 'True'}</text>}
              </g>
            })
          })}
        </svg>
        {rows.map((r, i) => {
          const past = visits.get(i) ?? []
          const decision = r.alternate !== undefined
          const target = past.at(-1)
          return <button key={i} style={{ top: i * height + 2 }} aria-current={i === active ? 'step' : undefined}
            className={decision ? 'dg-test' : ''} data-seen={past.length > 0}
            title={r.text + (target == null ? ' · Show source' : ' · Go to most recent visit')}
            onClick={() => { if (target != null) seek(target); show('', r.line) }}>
            <small>{decision ? '◇ ' : ''}L{r.line} · {r.kind === 'if' ? 'Decision' : r.kind === 'loop' ? 'Loop' : r.kind === 'action' ? 'Statement' : r.kind}
              {i === active && current.result !== undefined && decision && (current.result ? ' · True' : ' · False')}
              {past.length > 1 ? ' ×' + past.length : ''}{i === active ? ' · Now' : ''}</small>
            <code>{r.text}</code>
          </button>
        })}
        {/* The marker glides from box to box (its top moves with a transition), up again for a loop. */}
        {active >= 0 && <div key={routine.name + routine.line} className={'dg-cursor' + (rows[active]?.alternate !== undefined ? ' dg-cursor-test' : '')}
          style={{ top: active * height + 2 }} aria-hidden />}
        <div className="dg-exit">{routine.name === 'Program' ? 'End' : 'Exit function'}</div>
      </div>}
    </div>
  </>
}
