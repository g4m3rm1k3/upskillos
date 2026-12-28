import { useState } from 'react'
import { PLANNED, SUBJECTS, UNITS } from './coursePlan.js'
import { LESSONS } from './lessons/index.js'
import { stepDone } from './progress.js'

const written = (id) => LESSONS.find(lesson => lesson.id === id)
const numberOf = (id) => PLANNED.findIndex(lesson => lesson.id === id) + 1

/** The whole course, unit by unit: what is written, how far you are in it, and what is still to come. */
export function CourseMap({ current, all, open }) {
  const [subject, setSubject] = useState(null)
  const next = PLANNED.find(lesson => !written(lesson.id))
  const units = UNITS.map((unit, i) => ({ ...unit, number: i + 1, shown: unit.lessons.filter(lesson => !subject || lesson.subjects.includes(subject)) })).filter(unit => unit.shown.length > 0)
  return (
    <>
      <p className="ml-place">Course map</p>
      <h1>From a cup of tea to a whole machine</h1>
      <p className="ml-note">{PLANNED.length} lessons in {UNITS.length} units, and {LESSONS.length} of them are ready. The others are planned, and are written in this order, so that nothing is needed before it has been taught. The plan can still grow when a lesson turns out to need one more step before it.</p>
      <div className="ml-subjects" role="group" aria-label="Show one subject">
        <button type="button" aria-pressed={!subject} onClick={() => setSubject(null)}>Everything</button>
        {Object.entries(SUBJECTS).map(([id, name]) => <button key={id} type="button" aria-pressed={subject === id} onClick={() => setSubject(subject === id ? null : id)}>{name} <small>{PLANNED.filter(lesson => lesson.subjects.includes(id)).length}</small></button>)}
      </div>
      {units.map(unit => (
        <details key={`${unit.id}/${subject}`} className="ml-unit" open={Boolean(subject) || unit.lessons.some(lesson => lesson.id === current || lesson.id === next?.id)}>
          <summary><span className="ml-mark">{unit.number}</span><span><strong>{unit.title}</strong><small>{unit.goal}</small></span><em>{unit.lessons.filter(lesson => written(lesson.id)).length} of {unit.lessons.length} ready</em></summary>
          <p className="ml-note">Tools: {unit.tools}.</p>
          <ol>
            {unit.shown.map(lesson => {
              const ready = written(lesson.id), steps = ready?.steps.filter(step => stepDone(step, all[lesson.id])).length
              return (
                <li key={lesson.id} className={ready ? '' : 'later'}>
                  <span className="ml-unit-number">{numberOf(lesson.id)}</span>
                  <div><strong>{lesson.title}</strong><p>{lesson.what}</p><small>{lesson.subjects.map(id => SUBJECTS[id]).join(' · ')}</small></div>
                  {ready
                    ? <div className="ml-unit-state"><button type="button" aria-label={`Open ${lesson.title}`} onClick={() => open(lesson.id)}>Open</button><small>{steps} / {ready.steps.length} steps</small></div>
                    : <span className="ml-soon">{lesson.id === next?.id ? 'Next to be written' : 'Coming soon'}</span>}
                </li>
              )
            })}
          </ol>
        </details>
      ))}
    </>
  )
}
