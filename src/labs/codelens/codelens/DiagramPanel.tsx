import FlowMap from './FlowMap'
import { jsFlow } from './sourceFlow'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { ArrowDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CornerUpLeft, GitBranch, Lightbulb, List, MoreHorizontal, Network, Repeat2 } from 'lucide-react'
import { diagramModel, display, jumps, nextChange, type DiagramModel, type FlowNode } from './diagramModel'
import { refId, visibleVariables } from './tableModel'
import { useCodeLensTheme } from './ThemeContext'
import type { Lang, ClassInfo, ExecutionResult, HeapSnapshot, TraceEvent } from './types'
import './diagrams.css'

export const diagramViews = ['Flowchart', 'Sequence', 'Classes', 'Objects'] as const
export type DiagramView = typeof diagramViews[number]
export interface Comparison { source: string; output: string; visits: Map<string, number>; steps: number }
type Seek = (step: number) => void
interface DiagramProps {
  lang: Lang
  run: ExecutionResult | null
  source: string
  step: number
  stale: boolean
  snapshot: HeapSnapshot | null
  classes: ClassInfo[]
  view: DiagramView
  setView: (view: DiagramView) => void
  seek: Seek
  show: (file: string, line: number) => void
  comparison: Comparison | null
  pin: (value: Comparison | null) => void
  /** How long the marker takes to glide to the next box, in milliseconds. */
  moveMs?: number
}

function location(n: FlowNode) {
  return (n.file ? n.file + ' · ' : '') + 'L' + n.line
}

const kinds = { start: 'Start', end: 'End', decision: 'Decision', action: 'Statement', call: 'Call', return: 'Return', iteration: 'Loop', error: 'Exception' }

export default function DiagramPanel(props: DiagramProps) {
  const { run, source, step, stale, view, setView, show, seek, snapshot, classes } = props
  const { theme: { ui } } = useCodeLensTheme()
  const model = useMemo(() => run && !stale ? diagramModel(run, source) : null, [run, source, stale])
  const pos = model?.positions[step]
  const current = model?.nodes[pos ?? -1]
  const style = {
    '--dg-panel': ui.panelBg, '--dg-card': ui.panelBg2, '--dg-line': ui.borderStrong,
    '--dg-ink': ui.textBright, '--dg-muted': ui.textMuted, '--dg-blue': ui.accentBright,
    '--dg-wash': ui.accentBg, '--dg-green': ui.greenBright, '--dg-gold': ui.amber,
    '--dg-move': (props.moveMs ?? 450) + 'ms',
  } as CSSProperties
  // Map (the routine's shape) or Path (the steps as they ran), and the
  // prediction in progress. Kept here so the one toolbar can offer them.
  const [path, setPath] = useState(false)
  const [challenge, setChallenge] = useState<Challenge | null>(null)
  const routines = useMemo(() => !run ? [] : run.flowRoutines ?? (props.lang === 'js' || props.lang === 'ts' ? jsFlow(source) : []), [run, props.lang, source])
  const mapping = routines.length > 0 && !path
  const flow = view === 'Flowchart' && !!current && !!model && !!run
  const nextQuestion = model ? model.nodes.findIndex(n => n.index > step && n.result !== undefined) : -1
  const predict = () => {
    if (!model) return
    setPath(true)
    const target = model.nodes[nextQuestion]
    const before = model.nodes[nextQuestion - 1]
    const pause = Math.max(0, before?.line === target.line && before.kind === 'action' ? before.index - 1 : target.index - 1)
    setChallenge({ at: nextQuestion, pause })
    seek(pause)
  }
  return <div className="cl-diagram" style={style}>
    <div className="dg-toolbar dg-row">
      <select aria-label="Diagram" value={view} onChange={e => setView(e.target.value as DiagramView)}>
        {diagramViews.map(name => <option key={name}>{name}</option>)}
      </select>
      {current && model && run && <Navigation model={model} events={run.events} step={step} seek={seek}>
        {flow && routines.length > 0 && <button className="dg-icon" aria-label={mapping ? 'Show the path as it ran' : 'Show the map of the routine'}
          title={mapping ? 'Map of the routine. Switch to the path as it ran' : 'Path as it ran. Switch to the map of the routine'}
          onClick={() => setPath(!path)}>{mapping ? <Network size={15}/> : <List size={15}/>}</button>}
        {flow && <button className="dg-icon" aria-label="Predict next decision" title="Predict which way the next decision goes"
          disabled={nextQuestion < 0} onClick={predict}><Lightbulb size={15}/></button>}
      </Navigation>}
    </div>
    {view === 'Classes' ? <Classes classes={classes} show={line => show('', line)} />
      : stale ? <p>The code changed. Run again to update this diagram.</p>
      : !current || !model || !run ? <p>{run?.error?.message ?? 'Press Run to draw the recorded path. Use the arrow keys to follow it one step at a time.'}</p>
      : view === 'Sequence' ? <Sequence model={model} step={step} seek={seek} />
      : view === 'Objects' ? <Objects snapshot={snapshot} />
      : <Flow key={source} {...props} run={run} model={model} pos={pos!} routines={routines} mapping={mapping}
          challenge={challenge} setChallenge={setChallenge} />}
  </div>
}

interface Challenge { at: number; pause: number; answer?: boolean }

/**
 * Scroll a pane to a position over a set time, easing in and out, so the eye
 * can follow the diagram moving. With reduced motion asked for, it jumps.
 */
export function glide(pane: HTMLElement, to: number, ms: number) {
  const target = Math.max(0, Math.min(to, pane.scrollHeight - pane.clientHeight))
  const from = pane.scrollTop
  const run = pane as HTMLElement & { glide?: number }
  if (run.glide) cancelAnimationFrame(run.glide)
  if (Math.abs(target - from) < 1) return
  if (ms <= 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) { pane.scrollTop = target; return }
  const start = performance.now()
  const frame = (now: number) => {
    const t = Math.min(1, (now - start) / ms)
    const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
    pane.scrollTop = from + (target - from) * eased
    run.glide = t < 1 ? requestAnimationFrame(frame) : 0
  }
  run.glide = requestAnimationFrame(frame)
}

/** A small menu that closes on Escape or a click outside it. */
function More({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const close = (e: Event) => {
      const el = ref.current
      if (!el?.open) return
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !el.contains(e.target as Node)) {
        el.open = false
        if (e instanceof KeyboardEvent) el.querySelector('summary')?.focus()
      }
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', close) }
  }, [])
  return <details ref={ref} className="dg-more">
    <summary className="dg-icon" aria-label={label} title={label}><MoreHorizontal size={15}/></summary>
    <div className="dg-menu">{children}</div>
  </details>
}

function Navigation({ model, events, step, seek, children }: { model: DiagramModel; events: TraceEvent[]; step: number; seek: Seek; children?: ReactNode }) {
  const [watch, setWatch] = useState('')
  const targets = useMemo(() => jumps(model, events, step), [model, events, step])
  const variables = visibleVariables(events[step])
  const tracking = variables.some(([key]) => key === watch) ? watch : ''
  const change = tracking ? nextChange(events, step, tracking) : -1
  const pos = model.positions[step]
  const node = model.nodes[pos]
  return <>
    <span className="dg-group">
      <button className="dg-icon" aria-label="Previous visit to this node" title="Previous visit to this node" disabled={node.previous === undefined}
        onClick={() => seek(node.previous!)}><ChevronsLeft size={15}/></button>
      <button className="dg-icon" aria-label="Previous diagram node" title="Previous node" disabled={!pos}
        onClick={() => seek(model.nodes[pos - 1].index)}><ChevronLeft size={15}/></button>
      <span className="dg-count" title="Node in the recorded path">{pos + 1}<small>/{model.nodes.length}</small></span>
      <button className="dg-icon" aria-label="Next diagram node" title="Next node" disabled={!model.nodes[pos + 1]}
        onClick={() => seek(model.nodes[pos + 1].index)}><ChevronRight size={15}/></button>
      <button className="dg-icon" aria-label="Next visit to this node" title="Next visit to this node" disabled={node.next === undefined}
        onClick={() => seek(node.next!)}><ChevronsRight size={15}/></button>
    </span>
    <select aria-label="Jump through execution" value="" onChange={e => { const at = targets[e.target.value]; if (at >= 0) seek(at) }}>
      <option disabled value="">Jump to…</option>
      {Object.entries(targets).map(([label, target]) => <option key={label} disabled={target < 0}>{label}</option>)}
    </select>
    {children}
    {!!variables.length && <More label="Track a value">
      <label>Stop when this value changes
        <select value={tracking} aria-label="Track a variable" onChange={e => setWatch(e.target.value)}>
          <option value="">Choose a value…</option>
          {variables.map(([key, value]) => <option key={key} value={key}>{key} = {display(value)}</option>)}
        </select>
      </label>
      <button disabled={!tracking || change < 0} onClick={() => seek(change)}>{tracking && change < 0 ? 'It doesn\'t change again' : 'Next change'}</button>
    </More>}
  </>
}

function Flow({ run, model, pos, step, seek, show, source, comparison, pin, routines, mapping, challenge, setChallenge, moveMs = 450 }: DiagramProps & {
  run: ExecutionResult; model: DiagramModel; pos: number; routines: NonNullable<ExecutionResult['flowRoutines']>; mapping: boolean
  challenge: Challenge | null; setChallenge: (c: Challenge | null) => void
}) {
  const marker = useRef<HTMLDivElement>(null)
  const current = model.nodes[pos]
  const question = challenge && model.nodes[challenge.at]
  const asking = question && challenge?.answer === undefined && step === challenge?.pause
  const answered = question && challenge?.answer !== undefined && step === question.index
  const first = Math.max(0, pos - 12)
  const end = step === run.events.length - 1
  useEffect(() => {
    const el = marker.current
    if (el && el.parentElement) {
      const pane = el.parentElement
      const top = el.offsetTop
      if (top < pane.scrollTop || top + el.offsetHeight > pane.scrollTop + pane.clientHeight * 0.8) {
        glide(pane, top - pane.clientHeight * 0.4, moveMs)
      }
    }
  }, [pos, asking, answered, mapping])
  function summary(): Comparison {
    const visits = new Map<string, number>()
    for (const node of model.nodes) {
      if (node.kind !== 'decision' || node.result === undefined) continue
      const key = location(node) + ' · ' + node.label + ' → ' + node.result
      visits.set(key, (visits.get(key) ?? 0) + 1)
    }
    return { source, visits, steps: run.events.length, output: run.output.join('\n').slice(0, 1000) }
  }
  const prior = comparison?.source === source ? comparison : null
  const now = end && prior ? summary() : null
  const canPin = !run.files && !run.error && end
  const notes = asking || answered || (prior && !end) || (now && prior) || canPin
  return <>
    {notes && <div className="dg-tools">
      {canPin && <div className="dg-row"><button onClick={() => pin(prior ? null : summary())}>{prior ? 'Clear comparison' : 'Pin run to compare'}</button></div>}
      {asking && <div className="dg-quiz">
        <strong>Which way will the program go?</strong><code>{question.label}</code>
        <div className="dg-row">{[true, false].map(answer => <button key={String(answer)} onClick={() => {
          setChallenge({ ...challenge!, answer })
          seek(question.index)
        }}>{String(answer)}</button>)}<button onClick={() => setChallenge(null)}>Cancel</button></div>
      </div>}
      {answered && <div role="status">{challenge!.answer === question.result ? 'Correct.' : 'Check the condition.'} {question.label} evaluated to {String(question.result)}. Follow the highlighted branch below.</div>}
      {prior && !end && <small>Run pinned. Jump to the end to compare.</small>}
      {now && prior && <details><summary>Compare with pinned run · {prior.steps} → {now.steps} events</summary>
        <p>Change the input and run the same code again to compare decisions and output.</p>
        {[...new Set([...prior.visits.keys(), ...now.visits.keys()])].filter(k => now.visits.get(k) !== prior.visits.get(k)).slice(0, 30).map(k =>
          <div key={k}>{k} · {prior.visits.get(k) ?? 0} → {now.visits.get(k) ?? 0} times</div>)}
        <code>Before · {prior.output || 'No output'}</code><code>Now · {now.output || 'No output'}</code>
      </details>}
    </div>}
    {routines.length === 0 && <div className="dg-note">Recorded path: this language's code can't be mapped yet, so only the steps that ran are drawn.</div>}
    {mapping ? <FlowMap routines={routines} model={model} step={step} seek={seek} show={show} moveMs={moveMs} /> : <div className="dg-flow">
      {first > 0 && <button onClick={() => seek(model.nodes[first - 1].index)}>Earlier nodes</button>}
      {model.nodes.slice(first, pos + 1).map(n => {
        const active = current === n
        return <div className="dg-stop" key={n.index} ref={active ? marker : null}>
          {n !== model.nodes[0] && <ArrowDown aria-hidden size={18}/>}
          <button className={'dg-node dg-' + n.kind} aria-current={active ? 'step' : undefined}
            onClick={() => { seek(n.index); if (n.line) show(n.file, n.line) }}>
            <span className="dg-caption">
              {n.kind === 'decision' ? <GitBranch size={14}/> : n.kind === 'iteration' ? <Repeat2 size={14}/> : null}
              {kinds[n.kind]} {n.line > 0 && ' · ' + location(n)}
              {n.visit > 1 && <span><CornerUpLeft size={12}/> Visit {n.visit}</span>}
              {active && <b>Now</b>}
            </span>
            <code>{n.label}</code>
          </button>
          {n.kind === 'decision' && <div className="dg-branches">
            {[true, false].map(yes => {
              const target = yes ? n.yes : n.no
              const taken = n.result === yes
              return <button key={String(yes)} data-taken={taken} disabled={!target}
                onClick={() => target && show(n.file, target)}>
                <strong>{taken && '✓ '}{yes ? 'True' : 'False'}</strong>
                {target && <code>L{target} · {model.lineAt(n.file, target)}</code>}
              </button>
            })}
          </div>}
        </div>
      })}
      {end && current.kind !== 'end' && <p>{run.error?.message || run.limit?.message || (run.status === 'completed' ? 'End of run' : 'End of recorded steps')}</p>}
      {!end && !asking && <button onClick={() => seek(model.nodes[pos + 1]?.index ?? run.events.length - 1)}>Continue ↓</button>}
    </div>}
  </>
}

function Sequence({ model, step, seek }: { model: DiagramModel; step: number; seek: Seek }) {
  const seen = model.messages.filter(m => m.index <= step)
  const rows = seen.slice(-18)
  const names = [...new Set(rows.flatMap(n => [n.caller!, n.callee!]))]
  if (!rows.length) return <p>No recorded calls yet. Step into a function or move the timeline forward.</p>
  const x = (s: string) => names.indexOf(s) * 145 + 73
  const width = Math.max(300, names.length * 145 + 60)
  const height = rows.length * 64 + 58
  return <div className="dg-scroll">
    <p>Calls and dashed returns · {seen.length - rows.length + 1}–{seen.length} of {seen.length}</p>
    <svg width={width} height={height} style={{ minWidth: width }} aria-label="Call sequence">
      {names.map(name => <g key={name}>
        <rect x={x(name)-68} y={4} width={136} height={30} rx={7} fill="var(--dg-card)" stroke="var(--dg-line)" />
        <text x={x(name)} y={24}>{name.slice(0, 18)}<title>{name}</title></text>
        <path d={'M' + x(name) + ' 34 V' + height} stroke="var(--dg-line)" strokeDasharray="5 3"/>
      </g>)}
      {rows.map((n, i) => {
        const ret = n.kind === 'return'
        const from = x(ret ? n.callee! : n.caller!)
        const to = x(ret ? n.caller! : n.callee!)
        const y = i * 64 + 70
        const self = from === to
        const tip = self ? y + 20 : y
        const tail = to + (from < to ? -8 : 8)
        const color = n.index === step ? 'var(--dg-gold)' : ret ? 'var(--dg-green)' : 'var(--dg-blue)'
        const text = ret ? 'return ' + (n.detail ?? '') : n.label
        return <g key={n.index} role="button" tabIndex={0} aria-label={n.label} onClick={() => seek(n.index)}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); seek(n.index) } }}>
          <title>{n.label}</title>
          <rect x={0} width={width} y={y-30} height={60} fill="transparent"/>
          <path d={self ? 'M' + from + ' ' + y + ' h52 v20 h-52' : 'M' + from + ' ' + y + ' H' + to} fill="none" stroke={color} strokeWidth={2} strokeDasharray={ret ? '5 3' : undefined}/>
          <path d={`M${tail} ${tip-4} L${to} ${tip} L${tail} ${tip+4}`} stroke={color} fill="none" strokeWidth={2}/>
          <text x={(from+to)/2 + (self ? 30 : 0)} y={y-8}>{text.length > 20 ? text.slice(0,19) + '…' : text}</text>
        </g>
      })}
    </svg>
  </div>
}

function Classes({ classes, show }: { classes: ClassInfo[]; show: (line: number) => void }) {
  if (!classes.length) return <p>No class declarations available for this file. Try a JavaScript, TypeScript or Python class, or follow the recorded flow instead.</p>
  return <div className="dg-scroll">
    <p>Source declarations · select a class or method to find its definition.</p>
    {classes.map((c, i) => <div key={i} className="dg-class">
      {c.superclass && <div className="dg-base">{c.superclass}<div>△<br/>│</div></div>}
      <strong><button onClick={() => show(c.line ?? 1)}>{c.name}</button></strong>
      <div>{c.methods.length ? c.methods.map((m, j) => <button key={j} onClick={() => show(m.line ?? c.line ?? 1)}>{m.static ? 'static ' : ''}{m.name}()</button>) : 'No methods listed'}</div>
    </div>)}
  </div>
}

function Objects({ snapshot }: { snapshot: HeapSnapshot | null }) {
  const [selected, setSelected] = useState<number | null>(null)
  if (!snapshot?.objects.size) return <p>No objects recorded at this step. Advance to an allocation or use Values for local variables.</p>
  const objects = [...snapshot.objects.values()]
  const current = selected !== null && snapshot.objects.has(selected) ? snapshot.objects.get(selected)! : objects.at(-1)!
  return <div className="dg-scroll">
    <label>Inspect object <select value={current.id} onChange={e => setSelected(Number(e.target.value))}>
      {objects.map(o => <option key={o.id} value={o.id}>#{o.id} · {o.names?.join(', ') || o.type}</option>)}
    </select></label>
    <div className="dg-class">
      <strong><u>{current.names?.join(', ') || '#' + current.id} : {current.type}</u></strong>
      <div>{!current.properties.size && 'No recorded fields'}
        {[...current.properties].map(([key, value]) => {
          const id = refId(value)
          const target = id !== null && snapshot.objects.get(id)
          return target ? <button key={key} onClick={() => setSelected(target.id)}>{key} → #{target.id} : {target.type}</button>
            : <code key={key}>{key} = {display(value)}</code>
        })}
      </div>
    </div>
  </div>
}
