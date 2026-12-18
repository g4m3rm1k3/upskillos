// The options of a multiple-choice question, with the right one marked.
// A lesson says which is right by its text (`answer`) or by its position (a number).

import { Button, INPUT, ItemButtons } from './controls.jsx'
import { moveBy, removeAt, replaceAt } from './lists.js'

/** The field that marks the right option, if it does so by position. */
function positionKey(question) {
  return ['answer', 'correct'].find(key => typeof question[key] === 'number')
}

export function rightOption(question) {
  const key = positionKey(question)
  return key ? question[key] : (question.options ?? []).indexOf(question.answer ?? question.correct)
}

/** The question with new options, still marking the option that is now at `right`. */
export function withOptions(question, options, right) {
  const key = positionKey(question)
  if (key) return { ...question, options, [key]: right }
  const answerKey = question.answer === undefined && question.correct !== undefined ? 'correct' : 'answer'
  return { ...question, options, [answerKey]: options[right] ?? '' }
}

export default function Choices({ label, question, onChange }) {
  const options = question.options ?? []
  const right = rightOption(question)
  const follow = (from, to) => (right === from ? to : right === to ? from : right)

  const remove = index => {
    const newRight = right === index ? -1 : right > index ? right - 1 : right
    onChange(withOptions(question, removeAt(options, index), newRight))
  }

  return (
    <fieldset className="min-w-0 space-y-2">
      <legend className="text-xs font-medium text-app-muted">{label}</legend>
      {options.map((option, index) => (
        <div key={index} className="flex items-center gap-2">
          <input
            type="radio"
            aria-label={`Option ${index + 1} is right`}
            checked={right === index}
            onChange={() => onChange(withOptions(question, options, index))}
            className="shrink-0 accent-[var(--app-accent)]"
          />
          <input
            aria-label={`Option ${index + 1}`}
            value={option}
            onChange={event => onChange(withOptions(question, replaceAt(options, index, event.target.value), right))}
            className={INPUT}
          />
          <ItemButtons
            name={`option ${index + 1}`} index={index} count={options.length}
            onMove={by => onChange(withOptions(question, moveBy(options, index, by), follow(index, index + by)))}
            onRemove={() => remove(index)}
          />
        </div>
      ))}
      {right < 0 && <p className="text-xs text-app-warn">Mark the right option.</p>}
      <Button onClick={() => onChange(withOptions(question, [...options, ''], right))}>+ Add option</Button>
    </fieldset>
  )
}
