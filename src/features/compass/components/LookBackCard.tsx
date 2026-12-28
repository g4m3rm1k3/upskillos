// A look at how a goal is going: once a week, or sooner after three missed days. It says what really
// happened and changes the plan with one click.
import { useState } from 'react'
import { count, daysText, nearDay } from '../dates'
import { adjustTrack, finishDay, type GoalView } from '../goalPlan'
import type { ReviewChoice } from '../types'
import { BUTTON, FIELD } from '../ui'

export default function LookBackCard({ goal, today, onSave }: {
  goal: GoalView
  today: string
  onSave: (review: { planned: number; kept: number; finished: number; choice: ReviewChoice; note?: string }) => void
}) {
  const [note, setNote] = useState('')
  const { lookBack: back, plan, left } = goal
  if (!back) return null
  const save = (choice: ReviewChoice) => onSave({ planned: back.planned, kept: back.kept, finished: back.finished, choice, note: note.trim() || undefined })

  const change = (choice: 'lighter' | 'more') => {
    if (!plan.track?.steps.length) return null
    const next = adjustTrack(plan.track, choice)
    const finish = finishDay(left, next, today)
    if (next === plan.track || !finish) return null
    return `${daysText(next.days)}${next.perDay > 1 ? `, ${next.perDay} a day` : ''}. Finish ${nearDay(finish, today)}.`
  }
  const lighter = change('lighter')
  const more = back.kept === back.planned ? change('more') : null
  const heading = back.reason === 'missed' ? 'It has been a few days' : 'How it went'

  return (
    <section aria-label={`${heading}: ${plan.title}`} className="rounded-xl border border-app-accent bg-app-accent-soft p-4">
      <h3 className="font-bold text-app-heading">{heading}</h3>
      <p className="mt-1 text-sm text-app-text">
        Since {nearDay(back.from, today)}, you kept {back.kept} of {count(back.planned, 'planned day')}
        {back.finished > 0 && ` and finished ${count(back.finished, 'lesson')}`}.
        {back.reason === 'missed' && (plan.track ? ' Nothing has piled up: the next lesson is where you left it. Only the finish date moved.' : ' Nothing has piled up. Today is a good day to start again, or to change the plan.')}
      </p>
      <label className="mt-3 block text-sm text-app-text">
        {back.kept < back.planned ? 'What got in the way?' : 'What helped?'} <span className="text-app-muted">(optional, only for you)</span>
        <input value={note} onChange={event => setNote(event.target.value)} className={`${FIELD} mt-1`} />
      </label>
      <div className="mt-3 flex flex-wrap items-start gap-2">
        <button type="button" onClick={() => save('keep')} className={BUTTON.main}>Keep this plan</button>
        {lighter && <Change label="Make it lighter" result={lighter} onClick={() => save('lighter')} />}
        {more && <Change label="Do a bit more" result={more} onClick={() => save('more')} />}
        <button type="button" onClick={() => save('pause')} className={BUTTON.plain}>Pause this goal</button>
      </div>
    </section>
  )
}

function Change({ label, result, onClick }: { label: string; result: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="max-w-64 rounded-lg border border-app-line-strong bg-app-panel px-3 py-2 text-left text-sm font-semibold text-app-text hover:border-app-accent">
      {label}<span className="block text-xs font-normal text-app-muted">{result}</span>
    </button>
  )
}
