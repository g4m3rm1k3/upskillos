// A sprint as a guided walk: a list of stages, each one kind (message, classify, choose, fd, build,
// sql, prove, injection, practice), done in order. The content is in curriculum/guided/; this file runs it.
//
// The database belongs to the lab and reaches the stages as `db`:
//   reset(sql)  empties it to the sprint's starting state and runs sql;  run(sql)  runs sql on it;
//   query(sql, params)  runs one statement with bound parameters;  handle()  the sql.js database.
// Each stage starts from `base`: the sprint's starting SQL plus what earlier stages applied
// (the tables the learner built, the SQL they wrote), so a reload rebuilds the same database.
import { useEffect, useRef } from 'react'
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react'
import ErdCanvas from '../ErdCanvas.jsx'
import { ChooseStage, ClassifyStage, MessageStage } from './stages/TalkStages.jsx'
import { BuildStage, InjectionStage, ProveStage, SqlStage } from './stages/DbStages.jsx'
import { FdStage } from './stages/FdStage.jsx'
import { PracticeStage } from './stages/PracticeStage.jsx'

const KINDS = {
  message: MessageStage,
  classify: ClassifyStage,
  choose: ChooseStage,
  build: BuildStage,
  sql: SqlStage,
  prove: ProveStage,
  injection: InjectionStage,
  fd: FdStage,
  practice: PracticeStage,
}

export function isStageDone(stage, answers) {
  return stage.kind === 'message' || Boolean(answers?.done)
}

export default function GuidedSprint({ sprint, saved, onSave, db, schema, onComplete, onRescue, nextSprint, onNextSprint }) {
  const state = { current: 0, reached: 0, stages: {}, ...saved }
  const { stages } = sprint
  const index = Math.min(state.current, stages.length - 1)
  const stage = stages[index]
  const answersOf = i => state.stages[stages[i].id] || {}
  const done = i => isStageDone(stages[i], answersOf(i))

  const base = [sprint.seedSql || '', ...stages.slice(0, index).map((s, i) => answersOf(i).applied || '')].filter(Boolean).join('\n')

  function saveStage(patch) {
    const nextStages = { ...state.stages, [stage.id]: { ...answersOf(index), ...patch } }
    const next = { ...state, stages: nextStages }
    onSave(next)
    if (stages.every(s => isStageDone(s, nextStages[s.id]))) onComplete?.()
  }

  function go(i) {
    const target = Math.max(0, Math.min(stages.length - 1, i))
    onSave({ ...state, current: target, reached: Math.max(state.reached, target) })
  }

  const Stage = KINDS[stage.kind]
  const last = index === stages.length - 1

  // A new stage starts at its top (the stage list, then the task statement), so nothing is missed. Not on first
  // load: the learner may be returning to where they were.
  const top = useRef(null)
  const shown = useRef(index)
  useEffect(() => {
    if (shown.current === index) return
    shown.current = index
    // Scroll only the lab's own scrolling panel, so the page around the lab window stays put.
    const el = top.current
    let box = el?.parentElement
    while (box && !(/(auto|scroll)/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight)) box = box.parentElement
    const off = box ? el.getBoundingClientRect().top - box.getBoundingClientRect().top - 8 : 0
    if (off < 0) box.scrollTop += off // only upwards: a stage list already in view stays where it is
  }, [index])

  return (
    <div className="db-guided">
      <section className="db-hero">
        <div className="db-eyebrow">Sprint {sprint.number} · {sprint.company}</div>
        <h1>{sprint.headline}</h1>
        {index === 0 && sprint.intro && <p className="db-briefing">{sprint.intro}</p>}
      </section>

      <nav className="db-gstages" aria-label="Stages of this sprint" ref={top}>
        {stages.map((s, i) => (
          <button
            key={s.id}
            type="button"
            className={`db-gstage ${i === index ? 'active' : ''} ${done(i) && i !== index ? 'done' : ''}`}
            aria-current={i === index ? 'step' : undefined}
            disabled={i > state.reached}
            onClick={() => go(i)}
          >
            {done(i) && i !== index ? <CheckCircle2 size={12} /> : <span>{i + 1}</span>} {s.label}
          </button>
        ))}
      </nav>

      <section className="db-panel db-gbody" aria-label={stage.label}>
        <Stage
          key={`${sprint.id}-${stage.id}`}
          stage={stage}
          answers={answersOf(index)}
          save={saveStage}
          requirements={sprint.requirements || []}
          db={db}
          base={base}
          onRescue={onRescue}
        />
      </section>

      {stage.diagram && schema?.tables?.length > 0 && (
        <section className="db-panel" aria-label="Live diagram">
          <ErdCanvas schema={schema} />
        </section>
      )}

      <footer className="db-lesson-footer">
        <button type="button" className="db-btn-ghost" disabled={index === 0} onClick={() => go(index - 1)}>
          <ArrowLeft size={14} /> Back
        </button>
        {!last && (
          <button type="button" className="db-btn-primary db-btn-lg" disabled={!done(index)} onClick={() => go(index + 1)}>
            Next: {stages[index + 1].label} <ArrowRight size={15} />
          </button>
        )}
        {last && nextSprint && (
          <button type="button" className="db-btn-primary db-btn-lg" disabled={!done(index)} onClick={onNextSprint}>
            Start Sprint {nextSprint.number}: {nextSprint.title} <ArrowRight size={15} />
          </button>
        )}
      </footer>
    </div>
  )
}
