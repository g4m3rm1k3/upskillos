// One step of a learning path or a goal: how far it is, and a way in.

import { findStep } from './learningPaths.ts'

const STATUS = {
  complete: { symbol: '✓', label: 'Complete', color: 'text-app-ok' },
  known: { symbol: '✓', label: 'You know this', color: 'text-app-ok' },
  started: { symbol: '◐', label: 'Started', color: 'text-app-accent' },
  new: { symbol: '○', label: 'Not started', color: 'text-app-muted' },
}

export default function StepRow({ stepId, status, isNext, onOpen, onKnown }) {
  const step = findStep(stepId)
  const { symbol, label, color } = STATUS[status]
  return (
    <li className={`flex items-center gap-3 rounded-lg px-3 py-2 ${isNext ? 'bg-app-accent-soft' : 'hover:bg-app-sunk'}`}>
      <span role="img" aria-label={label} title={label} className={`w-5 shrink-0 text-center ${color}`}>{symbol}</span>
      <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left">
        <span className="block text-app-text">{step.title}</span>
        <span className="block text-xs text-app-muted">{step.from}{isNext && ' · Next'}</span>
      </button>
      {status !== 'complete' && (
        <label className="flex shrink-0 items-center gap-2 text-xs text-app-muted">
          <input type="checkbox" aria-label={`I know ${step.title}`} checked={status === 'known'} onChange={event => onKnown(event.target.checked)} />
          <span className="max-sm:hidden">{step.kind === 'lab' || step.kind === 'project' ? 'Done' : 'I know this'}</span>
        </label>
      )}
    </li>
  )
}
