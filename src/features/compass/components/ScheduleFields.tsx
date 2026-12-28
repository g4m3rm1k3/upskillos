import { DAY_NAMES, daysText, leftText, nearDay, WEEK } from '../dates'
import { finishDay, perDayNeeded } from '../goalPlan'
import type { Track } from '../types'
import { BUTTON, FIELD } from '../ui'

export type Schedule = Pick<Track, 'days' | 'perDay' | 'time' | 'finishBy'>

export function DayPicker({ days, onChange, label }: { days: number[]; onChange: (days: number[]) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {WEEK.map(d => {
        const on = days.includes(d)
        return (
          <button key={d} type="button" aria-pressed={on} aria-label={DAY_NAMES[d]} onClick={() => onChange(on ? days.filter(x => x !== d) : WEEK.filter(x => x === d || days.includes(x)))}
            className={`h-9 w-12 rounded-lg border text-sm font-semibold ${on ? 'border-app-accent bg-app-accent text-app-on-accent' : 'border-app-line-strong bg-app-panel text-app-muted hover:border-app-accent'}`}>
            {DAY_NAMES[d].slice(0, 3)}
          </button>
        )
      })}
    </div>
  )
}

/** When to study, and what that means: the finish date changes as the learner changes the days. */
export default function ScheduleFields({ value, left, steps, today, onChange }: { value: Schedule; left: number; steps: string[]; today: string; onChange: (value: Schedule) => void }) {
  const finish = finishDay(left, value, today)
  const late = value.finishBy && finish && finish > value.finishBy
  const needed = late ? perDayNeeded(left, value.days, today, value.finishBy!) : null
  return (
    <div className="space-y-4">
      <div>
        <p className="mb-1.5 text-sm font-semibold text-app-text">Which days?</p>
        <DayPicker label="Study days" days={value.days} onChange={days => onChange({ ...value, days })} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="text-sm font-semibold text-app-text">Lessons each day
          <input type="number" min={1} max={10} value={value.perDay} onChange={event => onChange({ ...value, perDay: Math.max(1, Math.min(10, Number(event.target.value) || 1)) })} className={`${FIELD} mt-1 font-normal`} />
        </label>
        <label className="text-sm font-semibold text-app-text">Time <span className="font-normal text-app-muted">(optional)</span>
          <input type="time" value={value.time ?? ''} onChange={event => onChange({ ...value, time: event.target.value || undefined })} className={`${FIELD} mt-1 font-normal`} />
          <span className="mt-1 block text-xs font-normal text-app-muted">Puts it on your calendar, with a reminder.</span>
        </label>
        <label className="text-sm font-semibold text-app-text">Finish by <span className="font-normal text-app-muted">(optional)</span>
          <input type="date" min={today} value={value.finishBy ?? ''} onChange={event => onChange({ ...value, finishBy: event.target.value || undefined })} className={`${FIELD} mt-1 font-normal`} />
          <span className="mt-1 block text-xs font-normal text-app-muted">Only if you have a real deadline.</span>
        </label>
      </div>
      <div role="status" className={`rounded-xl border p-3 text-sm ${late ? 'border-app-warn' : 'border-app-line'} bg-app-bg text-app-text`}>
        {!left ? 'You have already done every lesson you chose.'
          : !value.days.length ? 'Choose at least one day.'
            : <>{leftText(left, steps)} left, {value.perDay} each time, {daysText(value.days)}: you finish <strong>{nearDay(finish!, today)}</strong>.</>}
        {late && <span className="mt-1 block text-app-warn">
          That is after your date.{' '}
          {needed ? <>It takes {needed} each study day. <button type="button" disabled={needed > 10} onClick={() => onChange({ ...value, perDay: needed })} className={`${BUTTON.quiet} underline`}>Use {needed} a day</button> or add days, or choose fewer lessons.</> : 'There is no study day before it. Add days or move the date.'}
        </span>}
      </div>
    </div>
  )
}
