// A step the learner wrote, with today's answer: done, or what stopped it. Any answer can be taken back.
import { useState } from 'react'
import { Undo2 } from 'lucide-react'
import { daysText } from '../dates'
import { formatTime } from '../montyNudge'
import type { ActionOutcome, PlanAction } from '../types'
import { BUTTON, FIELD } from '../ui'

export const cadenceText = (a: PlanAction) => ({
  once: 'once', daily: 'every day', weekdays: 'Monday to Friday', weekly: 'once a week', days: daysText(a.days ?? []),
}[a.cadence] + (a.time ? ` at ${formatTime(a.time)}` : ''))

export default function ActionRow({ action, today, due, onLog }: {
  action: PlanAction
  today: string
  due: boolean
  onLog: (outcome: ActionOutcome | null, text?: string) => void
}) {
  const [asking, setAsking] = useState<'done' | 'blocked' | null>(null)
  const [text, setText] = useState('')
  const answer = action.log.find(l => l.date === today)
  const finished = action.cadence === 'once' && action.status === 'done'

  const send = (outcome: ActionOutcome) => { onLog(outcome, text.trim() || undefined); setAsking(null); setText('') }

  return (
    <li className="rounded-xl border border-app-line bg-app-bg px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="min-w-0 flex-1">
          <p className={`text-sm font-medium ${finished ? 'text-app-muted line-through' : 'text-app-text'}`}>{action.label}</p>
          <p className="text-xs text-app-muted">
            {cadenceText(action)}
            {answer?.outcome === 'done' && !finished && ' · ✓ done today'}
            {answer?.outcome === 'blocked' && ` · couldn’t today${answer.blocker ? `: ${answer.blocker}` : ''}`}
            {answer?.outcome === 'skipped' && ' · skipped today'}
          </p>
        </div>
        {!asking && (answer || finished) && (
          <button type="button" onClick={() => onLog(null)} aria-label={`Undo: ${action.label}`} className={BUTTON.quiet}><Undo2 size={14} aria-hidden /> Undo</button>
        )}
        {!asking && due && !answer && !finished && (
          <>
            <button type="button" onClick={() => (action.requiresNote ? setAsking('done') : send('done'))} aria-label={`Done: ${action.label}`} className={BUTTON.plain}>Done</button>
            <button type="button" onClick={() => setAsking('blocked')} aria-label={`Couldn’t do: ${action.label}`} className={BUTTON.quiet}>Couldn’t</button>
          </>
        )}
      </div>
      {asking && (
        <form className="mt-2 flex flex-wrap gap-2" onSubmit={event => { event.preventDefault(); if (text.trim() || asking === 'blocked') send(asking) }}>
          <input autoFocus value={text} onChange={event => setText(event.target.value)} className={`${FIELD} min-w-48 flex-1`}
            aria-label={asking === 'done' ? action.requiresNote : 'What stopped you? (optional)'} placeholder={asking === 'done' ? action.requiresNote : 'What stopped you? (optional)'} />
          <button type="submit" disabled={asking === 'done' && !text.trim()} className={BUTTON.plain}>Save</button>
          <button type="button" onClick={() => setAsking(null)} className={BUTTON.quiet}>Cancel</button>
        </form>
      )}
      {(action.instructions || action.why || action.fallback) && !finished && (
        <div className="mt-2 space-y-1 border-t border-app-line pt-2 text-xs text-app-muted">
          {action.instructions && <p><strong className="text-app-text">How:</strong> {action.instructions}</p>}
          {action.why && <p><strong className="text-app-text">Why:</strong> {action.why}</p>}
          {action.fallback && <p><strong className="text-app-text">On a hard day:</strong> {action.fallback}</p>}
        </div>
      )}
    </li>
  )
}
