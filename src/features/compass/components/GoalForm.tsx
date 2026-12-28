// Makes a goal, or changes one: what you want to be able to do, which lessons get you there, and when.
import { useState } from 'react'
import { localDay } from '../../../utils/localDate'
import { unitsLeft } from '../goalPlan'
import { getMaterial, orderedSteps, stagesOf, suggestedSittings } from '../goalSources'
import type { Plan, TrackSource } from '../types'
import type { GoalDraft } from '../useCompass'
import { useStepFacts } from '../useGoals'
import { BUTTON, CARD, FIELD, HEADING } from '../ui'
import MaterialPicker from './MaterialPicker'
import OwnSteps from './OwnSteps'
import ScheduleFields, { type Schedule } from './ScheduleFields'
import StagePicker from './StagePicker'

const stepsFor = (source: TrackSource) => stagesOf(source).filter(s => !s.optional).flatMap(s => s.steps)

function Section({ n, title, hint, children }: { n: number; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className={`${CARD} p-5`}>
      <h2 className={HEADING}><span className="mr-2 text-app-muted">{n}.</span>{title}</h2>
      {hint && <p className="mt-0.5 text-sm text-app-muted">{hint}</p>}
      <div className="mt-3">{children}</div>
    </section>
  )
}

export default function GoalForm({ plan, startTitle = '', startSource, onSave, onCancel }: {
  plan?: Plan
  startTitle?: string
  startSource?: TrackSource
  onSave: (draft: GoalDraft) => void
  onCancel: () => void
}) {
  const facts = useStepFacts()
  const today = localDay()
  const [title, setTitle] = useState(plan?.title ?? startTitle)
  const [sources, setSources] = useState<TrackSource[]>(plan?.track?.sources ?? (startSource ? [startSource] : []))
  const [chosen, setChosen] = useState(() => new Set(plan?.track?.steps ?? (startSource ? stepsFor(startSource) : [])))
  const [sittings, setSittings] = useState<Record<string, number>>(plan?.track?.sittings ?? {})
  const [schedule, setSchedule] = useState<Schedule>({ days: plan?.track?.days ?? [1, 3, 5], perDay: plan?.track?.perDay ?? 1, time: plan?.track?.time, finishBy: plan?.track?.finishBy })
  const [actions, setActions] = useState(plan?.actions ?? [])
  const [why, setWhy] = useState(plan?.why ?? '')
  const [hardDay, setHardDay] = useState(plan?.hardDay ?? '')
  const [reward, setReward] = useState(plan?.reward ?? '')
  const [tried, setTried] = useState(false)

  const changeSources = (next: TrackSource[]) => {
    const added = next.filter(s => !sources.some(o => o.kind === s.kind && o.id === s.id))
    setSources(next)
    // Lessons of what was removed go; what is added starts fully chosen, except its optional stages.
    const still = new Set(next.flatMap(stagesOf).flatMap(s => s.steps))
    setChosen(new Set([...[...chosen].filter(id => still.has(id)), ...added.flatMap(stepsFor)]))
  }

  const steps = orderedSteps(sources, chosen)
  const sized = Object.fromEntries(steps.filter(id => /^(lab|series|project):/.test(id)).map(id => [id, sittings[id] ?? suggestedSittings(id)]))
  const track = steps.length ? { sources, steps, sittings: sized, ...schedule } : undefined
  const left = track ? unitsLeft({ ...(plan ?? { id: '', createdAt: '', status: 'active' as const }), title, actions, track }, facts) : 0
  const written = actions.filter(a => a.label.trim())
  const name = title.trim() || (sources[0] && getMaterial(sources[0])?.title) || ''
  const problem = !name ? 'Say what you want to be able to do.'
    : !steps.length && !written.length ? 'Choose some lessons, or write a step of your own.'
      : steps.length && !schedule.days.length ? 'Choose at least one study day.'
        : written.some(a => a.cadence === 'days' && !a.days?.length) ? 'One of your own steps has no days chosen.' : null

  const save = () => {
    if (problem) { setTried(true); return }
    onSave({
      title: name, track, why: why.trim() || undefined, hardDay: hardDay.trim() || undefined, reward: reward.trim() || undefined,
      actions: written.map(a => ({ ...a, label: a.label.trim() })),
    })
  }

  return (
    <form className="mx-auto max-w-3xl space-y-4" onSubmit={event => { event.preventDefault(); save() }}>
      <h1 className="text-2xl font-extrabold tracking-tight text-app-text">{plan ? 'Change this goal' : 'New goal'}</h1>

      <Section n={1} title="What do you want to be able to do?">
        <input autoFocus value={title} onChange={event => setTitle(event.target.value)} aria-label="Your goal" placeholder="For example: write my own machine learning model" className={`${FIELD} py-3 text-base`} />
      </Section>

      <Section n={2} title="What will you learn from?" hint="Real lessons from UpSkillOS. Add one or more, or skip this for a goal that isn’t about lessons.">
        <MaterialPicker title={title} sources={sources} onChange={changeSources} />
        {sources.length > 0 && (
          <div className="mt-5">
            <StagePicker sources={sources} chosen={chosen} sittings={sized} statusOf={facts.statusOf} onChange={setChosen} onSittings={(id, n) => setSittings({ ...sittings, [id]: n })} />
          </div>
        )}
      </Section>

      {steps.length > 0 && (
        <Section n={3} title="When will you study?" hint="Pick days you can really keep. If you miss one, nothing piles up: only the finish date moves.">
          <ScheduleFields value={schedule} left={left} steps={steps} today={today} onChange={setSchedule} />
        </Section>
      )}

      <Section n={steps.length ? 4 : 3} title={steps.length ? 'Your own steps (optional)' : 'Your own steps'} hint="Anything the lessons don’t cover: a project of yours, a habit, a phone call. For training, log the sessions in RPG Workout.">
        <OwnSteps actions={actions} onChange={setActions} />
      </Section>

      <Section n={steps.length ? 5 : 4} title="For the days it is hard (optional)">
        <div className="space-y-3">
          <label className="block text-sm font-semibold text-app-text">Why does this matter to you?
            <input value={why} onChange={event => setWhy(event.target.value)} className={`${FIELD} mt-1 font-normal`} />
          </label>
          <label className="block text-sm font-semibold text-app-text">On a day when a whole lesson is too much, I will…
            <input value={hardDay} onChange={event => setHardDay(event.target.value)} placeholder="read the first section, or answer one question" className={`${FIELD} mt-1 font-normal`} />
          </label>
          <label className="block text-sm font-semibold text-app-text">When I finish, I will…
            <input value={reward} onChange={event => setReward(event.target.value)} className={`${FIELD} mt-1 font-normal`} />
          </label>
        </div>
      </Section>

      <div className="sticky bottom-16 z-10 flex flex-wrap items-center gap-3 rounded-xl border border-app-line bg-app-panel p-3 shadow-lg">
        <p role="alert" className="min-w-0 flex-1 text-sm text-app-error">{tried && problem}</p>
        <button type="button" onClick={onCancel} className={BUTTON.plain}>Cancel</button>
        <button type="submit" className={BUTTON.main}>{plan ? 'Save changes' : 'Start this goal'}</button>
      </div>
    </form>
  )
}
