import React, { useState } from 'react'
import Markdown from '../qmaze-lab/Markdown.jsx'
import { Choice, Predict } from './Blocks.jsx'

// Try it, as data: a lead paragraph, then steps shown one at a time. A step is
//   { md }                      text (shown with the next question)
//   { figure: Component, props } a picture or a toy to play with (shown with the next question)
//   { choice } / { predict }    a question with its `teach` ("What you need to know"); answering it
//                               (right, or "Show me the answer") unlocks the next step
//   { task: Component, props }  an interactive task that calls onDone when finished
// The whole sequence calls onDone when its last question or task is done.
// How far each sequence has got. Each finished step is saved in the lesson's record as a solved
// check (its question's id, or try-task-<n> for a task), so a reload reopens Try it where the
// learner was; the WeakMap covers a step finished before the record has saved.
const reachedSoFar = new WeakMap()

export default function TrySequence({ spec, onDone, solved = [], onSolved }) {
  const groups = []
  let pending = []
  for (const step of spec.steps) {
    pending.push(step)
    if (step.choice || step.predict || step.task) { groups.push(pending); pending = [] }
  }
  if (pending.length) groups.push(pending)
  const stepId = k => {
    const q = groups[k].find(step => step.choice || step.predict || step.task)
    return q ? (q.choice?.id ?? q.predict?.id ?? `try-task-${k}`) : null
  }
  const savedReach = () => { let k = 0; while (k < groups.length && stepId(k) && solved.includes(stepId(k))) k++; return k }
  const [reached, setReachedState] = useState(() => Math.max(reachedSoFar.get(spec) ?? 0, savedReach()))
  const setReached = n => { reachedSoFar.set(spec, n); setReachedState(n) }
  const advance = k => {
    const id = stepId(k)
    if (id && onSolved && !solved.includes(id)) onSolved(id)
    const next = Math.max(reached, k + 1)
    setReached(next)
    if (next >= groups.length) onDone()
  }
  return (
    <div className="mlf-try">
      {spec.lead && <div className="mlf-lead"><Markdown>{spec.lead}</Markdown></div>}
      {groups.slice(0, reached + 1).map((group, k) => (
        <div key={k} className="mlf-try-task">
          {group.map((step, i) => {
            if (step.md) return <div key={i} className="mlf-md"><Markdown>{step.md}</Markdown></div>
            if (step.figure) { const F = step.figure; return <F key={i} {...(step.props ?? {})} /> }
            if (step.choice) return <Choice key={i} spec={step.choice} done={solved.includes(step.choice.id)} onDone={() => advance(k)} />
            if (step.predict) return <Predict key={i} spec={step.predict} done={solved.includes(step.predict.id)} onDone={() => advance(k)} />
            if (step.task) { const T = step.task; return <T key={i} {...(step.props ?? {})} onDone={() => advance(k)} /> }
            return null
          })}
        </div>
      ))}
    </div>
  )
}

// Every question in a Try sequence (for the content tests).
export const tryQuestions = spec => (spec?.steps ?? []).flatMap(s => (s.choice ? [s.choice] : s.predict ? [s.predict] : []))
