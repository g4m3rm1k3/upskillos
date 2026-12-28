// Which chapters and lessons of the chosen material belong to the goal. Finished ones say so.
import { useEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { findStep } from '../../../paths/learningPaths.ts'
import type { StepStatus } from '../../../paths/pathProgress.ts'
import { count } from '../dates'
import { isBig } from '../goalPlan'
import { stagesOf, type MaterialStage } from '../goalSources'
import type { TrackSource } from '../types'
import { BUTTON } from '../ui'

function Check({ label, state, onChange, children }: { label: string; state: 'all' | 'some' | 'none'; onChange: (on: boolean) => void; children: React.ReactNode }) {
  const box = useRef<HTMLInputElement>(null)
  useEffect(() => { if (box.current) box.current.indeterminate = state === 'some' }, [state])
  return (
    <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5">
      <input ref={box} type="checkbox" aria-label={label} checked={state === 'all'} onChange={() => onChange(state !== 'all')} className="mt-1 accent-app-accent" />
      <span className="min-w-0">{children}</span>
    </label>
  )
}

export default function StagePicker({ sources, chosen, sittings, statusOf, onChange, onSittings }: {
  sources: TrackSource[]
  chosen: Set<string>
  sittings: Record<string, number>
  statusOf: (stepId: string) => StepStatus
  onChange: (chosen: Set<string>) => void
  onSittings: (stepId: string, n: number) => void
}) {
  const stages = sources.flatMap(stagesOf)
  const all = stages.flatMap(s => s.steps)
  const set = (steps: string[], on: boolean) => {
    const next = new Set(chosen)
    for (const id of steps) on ? next.add(id) : next.delete(id)
    onChange(next)
  }
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <p className="flex-1 text-sm text-app-muted">{count(all.filter(id => chosen.has(id)).length, 'lesson')} chosen. Untick what you don’t need; you can change this later.</p>
        <button type="button" onClick={() => set(all, true)} className={BUTTON.quiet}>Choose all</button>
        <button type="button" onClick={() => set(all, false)} className={BUTTON.quiet}>Clear</button>
      </div>
      <ul className="max-h-96 space-y-1 overflow-y-auto rounded-xl border border-app-line bg-app-bg p-2">
        {stages.map(stage => <Stage key={stage.key} {...{ stage, chosen, sittings, statusOf, set, onSittings }} />)}
      </ul>
    </div>
  )
}

function Stage({ stage, chosen, sittings, statusOf, set, onSittings }: {
  stage: MaterialStage
  chosen: Set<string>
  sittings: Record<string, number>
  statusOf: (stepId: string) => StepStatus
  set: (steps: string[], on: boolean) => void
  onSittings: (stepId: string, n: number) => void
}) {
  const [open, setOpen] = useState(false)
  const picked = stage.steps.filter(id => chosen.has(id)).length
  const done = stage.steps.filter(id => ['complete', 'known'].includes(statusOf(id))).length
  const big = stage.steps.filter(id => isBig(id) && chosen.has(id))
  return (
    <li className="rounded-lg px-2 py-1.5 hover:bg-app-sunk">
      <div className="flex items-start gap-2">
        <Check label={stage.title} state={picked === stage.steps.length ? 'all' : picked ? 'some' : 'none'} onChange={on => set(stage.steps, on)}>
          <span className="block text-sm font-semibold text-app-text">{stage.title}{stage.optional && <span className="font-normal text-app-muted"> (optional)</span>}</span>
          <span className="block text-xs text-app-muted">{count(stage.steps.length, 'lesson')}{done > 0 && ` · ${done} already done`}{stage.why && ` · ${stage.why}`}</span>
        </Check>
        {stage.steps.length > 1 && (
          <button type="button" aria-expanded={open} aria-label={`${open ? 'Hide' : 'Show'} the lessons of ${stage.title}`} onClick={() => setOpen(!open)} className={BUTTON.quiet}>
            {open ? <ChevronDown size={16} aria-hidden /> : <ChevronRight size={16} aria-hidden />}
          </button>
        )}
      </div>
      {open && (
        <ul className="ml-6 mt-1 space-y-1">
          {stage.steps.map(id => (
            <li key={id} className="flex">
              <Check label={findStep(id)?.title ?? id} state={chosen.has(id) ? 'all' : 'none'} onChange={on => set([id], on)}>
                <span className="text-sm text-app-text">{findStep(id)?.title}</span>
                {['complete', 'known'].includes(statusOf(id)) && <span className="text-xs text-app-ok"> ✓ done</span>}
              </Check>
            </li>
          ))}
        </ul>
      )}
      {big.map(id => (
        <label key={id} className="ml-6 mt-1 flex flex-wrap items-center gap-2 text-xs text-app-muted">
          {stage.steps.length > 1 && `${findStep(id)?.title}: `}Too big for one sitting. About how many?
          <input type="number" min={1} max={200} value={sittings[id] ?? 5} onChange={event => onSittings(id, Math.max(1, Math.min(200, Number(event.target.value) || 1)))}
            aria-label={`Sittings for ${findStep(id)?.title}`} className="w-16 rounded border border-app-line-strong bg-app-panel px-2 py-1 text-app-text" />
        </label>
      ))}
    </li>
  )
}
