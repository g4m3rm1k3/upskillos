import { X, Zap } from 'lucide-react'
import type { Nudge } from '../montyNudge'
import { BUTTON } from '../ui'

export default function MontyNudgeToast({ nudge, onDismiss, onSnooze, onAct }: { nudge: Nudge; onDismiss: () => void; onSnooze: () => void; onAct?: () => void }) {
  return (
    <div role="status" className="w-80 rounded-2xl border border-app-line-strong bg-app-panel p-4 shadow-xl">
      <div className="flex items-start gap-3">
        <Zap size={16} aria-hidden className="mt-0.5 shrink-0 text-app-accent" />
        <p className="flex-1 text-sm text-app-text">{nudge.message}</p>
        <button type="button" onClick={onDismiss} aria-label="Dismiss" className={BUTTON.quiet}><X size={14} aria-hidden /></button>
      </div>
      {onAct && (
        <div className="mt-3 flex justify-end gap-2">
          <button type="button" onClick={onSnooze} className={BUTTON.quiet}>In 30 minutes</button>
          <button type="button" onClick={onAct} className={BUTTON.main}>{nudge.stepId ? 'Start' : nudge.kind === 'blocked-streak' ? 'Change it' : 'Show me'}</button>
        </div>
      )}
    </div>
  )
}
