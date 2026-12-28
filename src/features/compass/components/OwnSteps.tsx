import { Plus, Trash2 } from 'lucide-react'
import type { ActionCadence, PlanAction } from '../types'
import { newAction } from '../useCompass'
import { BUTTON, FIELD } from '../ui'
import { DayPicker } from './ScheduleFields'

const CADENCES: [ActionCadence, string][] = [['once', 'Once'], ['daily', 'Every day'], ['weekdays', 'Monday to Friday'], ['days', 'On days I choose'], ['weekly', 'Once a week']]

/** Steps in the learner's own words, for anything the app has no lesson for. */
export default function OwnSteps({ actions, onChange }: { actions: PlanAction[]; onChange: (actions: PlanAction[]) => void }) {
  const update = (id: string, patch: Partial<PlanAction>) => onChange(actions.map(a => (a.id === id ? { ...a, ...patch } : a)))
  return (
    <div className="space-y-2">
      {actions.map((a, i) => (
        <div key={a.id} className="space-y-2 rounded-xl border border-app-line bg-app-bg p-3">
          <div className="flex flex-wrap gap-2">
            <input value={a.label} onChange={event => update(a.id, { label: event.target.value })} aria-label={`Step ${i + 1}`} placeholder="What exactly will you do? “Write one page”, not “write more”" className={`${FIELD} min-w-56 flex-1`} />
            <select value={a.cadence} aria-label={`How often: step ${i + 1}`} className={`${FIELD} w-auto`}
              onChange={event => {
                const cadence = event.target.value as ActionCadence
                update(a.id, { cadence, days: cadence === 'days' ? a.days ?? [1, 3, 5] : undefined, status: cadence === 'once' ? 'pending' : 'active' })
              }}>
              {CADENCES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
            {a.cadence !== 'once' && <input type="time" value={a.time ?? ''} onChange={event => update(a.id, { time: event.target.value || undefined })} aria-label={`Time for step ${i + 1} (optional)`} title="Time (optional)" className={`${FIELD} w-auto`} />}
            <button type="button" onClick={() => onChange(actions.filter(x => x.id !== a.id))} aria-label={`Remove step ${i + 1}`} className={BUTTON.quiet}><Trash2 size={15} aria-hidden /></button>
          </div>
          {a.cadence === 'days' && <DayPicker label={`Days for step ${i + 1}`} days={a.days ?? []} onChange={days => update(a.id, { days })} />}
        </div>
      ))}
      <button type="button" onClick={() => onChange([...actions, newAction()])} className={BUTTON.plain}><Plus size={15} aria-hidden /> Add a step</button>
    </div>
  )
}
