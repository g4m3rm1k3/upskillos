// A fixed flow chart of one function, stepped one block at a time. The chart never moves or rewords:
// the running block lights up in its colour, the path taken stays lit, and values change only in the
// panel beside it.
import { useMemo, useState } from 'react'
import { FLOWS } from './flows.js'
import { Examples, StepButtons, useArrowKeys, useSteps } from './steps.jsx'

const KIND_LABEL = { data: 'data', check: 'question', refuse: 'refused', done: 'result' }

function Lines({ text, x, y, size = 13 }) {
  const lines = text.split('\n')
  const top = y - ((lines.length - 1) * (size + 3)) / 2
  return <text x={x} y={top} textAnchor="middle" dominantBaseline="middle" fontSize={size}>
    {lines.map((line, i) => <tspan key={i} x={x} y={top + i * (size + 3)}>{line}</tspan>)}
  </text>
}

function Block({ id, block, state }) {
  const cls = `fcu-blk fcu-k-${block.kind} fcu-${state}`
  if (block.box) {
    const [x, y, w, h] = block.box
    return <g className={cls} data-blk={id}><rect x={x} y={y} width={w} height={h} rx={9} /><Lines text={block.text} x={x + w / 2} y={y + h / 2} /></g>
  }
  const [cx, cy, hw, hh] = block.diamond
  return <g className={cls} data-blk={id}><polygon points={`${cx},${cy - hh} ${cx + hw},${cy} ${cx},${cy + hh} ${cx - hw},${cy}`} /><Lines text={block.text} x={cx} y={cy} size={12.5} /></g>
}

export default function FlowStepper({ flowId, say }) {
  const flow = FLOWS[flowId]
  const [example, setExample] = useState(0)
  const frames = useMemo(() => flow.trace(flow.examples[example].input), [flow, example])
  const steps = useSteps(frames, `${flowId}:${example}`)
  const ref = useArrowKeys(steps)
  const lit = new Set(frames.slice(0, steps.i + 1).flatMap(f => [].concat(f.via ?? [])))
  const seen = new Set(frames.slice(0, steps.i + 1).map(f => f.at))
  const frame = steps.frame
  const markerId = `fcu-arrow-${flowId}`
  return <section className="fcu-card fcu-flow" ref={ref} tabIndex={-1} aria-label={`Flow chart of ${flow.title}`}>
    <header className="fcu-card-head">
      <div><div className="fcu-eyebrow">Step through the code</div><h3><code>{flow.title}</code></h3></div>
      <ul className="fcu-key" aria-label="Colour key">{Object.entries(KIND_LABEL).map(([k, label]) => <li key={k}><i className={`fcu-k-${k}`} />{label}</li>)}</ul>
    </header>
    {say && <p className="fcu-muted">{say.split('`').map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))}</p>}
    <div className="fcu-flow-body">
      <svg viewBox={`0 0 ${flow.width} ${flow.height}`} className="fcu-flow-svg" role="img" aria-label={`${flow.title}: now at "${flow.blocks[frame.at].text.replace(/\n/g, ' ')}"`}>
        <defs>
          {['dim', 'lit'].map(k => <marker key={k} id={`${markerId}-${k}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" className={`fcu-arrowhead-${k}`} /></marker>)}
        </defs>
        {Object.entries(flow.edges).map(([id, edge]) => {
          const on = lit.has(id)
          return <g key={id} className={on ? 'fcu-edge fcu-edge-lit' : 'fcu-edge'}>
            <polyline points={edge.points.map(p => p.join(',')).join(' ')} markerEnd={`url(#${markerId}-${on ? 'lit' : 'dim'})`} />
            {edge.label && <text x={edge.at[0]} y={edge.at[1]} fontSize={11.5}>{edge.label}</text>}
          </g>
        })}
        {Object.entries(flow.blocks).map(([id, block]) => <Block key={id} id={id} block={block} state={id === frame.at ? 'now' : seen.has(id) ? 'seen' : 'idle'} />)}
      </svg>
      <div className="fcu-flow-panel">
        <Examples examples={flow.examples} value={example} onChange={setExample} label="Input to step through" />
        <table className="fcu-vars"><caption>Values now</caption><tbody>
          {Object.entries(frame.vars).map(([name, value]) => <tr key={name}><th scope="row"><code>{name}</code></th><td><code>{String(value)}</code></td></tr>)}
        </tbody></table>
        <p className={`fcu-step-say fcu-k-${flow.blocks[frame.at].kind}-text`} aria-live="polite">{frame.say}</p>
        <StepButtons steps={steps} />
      </div>
    </div>
  </section>
}
