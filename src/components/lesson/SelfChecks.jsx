// "Think it through": the learner writes an answer, then compares it with the lesson's.

import { useState } from 'react'
import { useProgress } from '../../hooks/useProgress.js'
import MarkdownProse from '../math/MarkdownProse.jsx'
import { masteryGoals, selfChecks, SELF_CHECK_KINDS } from './selfChecks'

const BUTTON = 'rounded-lg border px-3 py-1.5 text-sm transition disabled:cursor-not-allowed disabled:opacity-40'
const MAIN = `${BUTTON} border-app-accent bg-app-accent text-app-on-accent`
const PLAIN = `${BUTTON} border-app-line-strong bg-app-panel text-app-text hover:border-app-accent`
const MARKS = { known: { symbol: '✓', label: 'got it' }, again: { symbol: '↻', label: 'come back to this' } }

function Code({ children }) {
  return <pre className="overflow-x-auto rounded-lg bg-app-sunk p-3 text-sm text-app-text"><code>{children}</code></pre>
}

function Answer({ parts }) {
  return (
    <div className="space-y-3 rounded-lg border border-app-line bg-app-accent-soft p-4">
      {parts.map(({ label, text, isCode }) => (
        <div key={label}>
          <h4 className="text-sm font-semibold text-app-text">{label}</h4>
          {isCode ? <Code>{text}</Code> : <MarkdownProse text={text} />}
        </div>
      ))}
    </div>
  )
}

function SelfCheck({ check, onMark }) {
  const [written, setWritten] = useState('')
  const [isCompared, setIsCompared] = useState(false)
  const [isHintShown, setIsHintShown] = useState(false)
  const { name, task } = SELF_CHECK_KINDS[check.kind]
  const isOpen = check.answer.length === 0

  return (
    <div className="space-y-4 p-5">
      <h3 className="text-sm font-semibold text-app-accent">{name}</h3>
      {check.question && <MarkdownProse text={check.question} />}
      {check.code && <Code>{check.code}</Code>}
      {check.choices.length > 0 && (
        <ul className="list-disc space-y-1 pl-6 text-app-text">
          {check.choices.map(choice => <li key={choice}><MarkdownProse text={choice} /></li>)}
        </ul>
      )}
      <label className="block space-y-1">
        <span className="text-sm font-medium text-app-text">{task}</span>
        <textarea
          rows={3} value={written} readOnly={isCompared} onChange={event => setWritten(event.target.value)}
          className="w-full rounded-lg border border-app-line-strong bg-app-bg px-3 py-2 text-app-text outline-none focus:border-app-accent"
        />
      </label>
      {isHintShown && <div className="text-app-muted"><MarkdownProse text={check.hint} /></div>}

      {isCompared && (isOpen
        ? <p className="text-app-muted">This question is open: the lesson gives no answer to compare with.</p>
        : <Answer parts={check.answer} />)}

      {isCompared ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-app-muted">{isOpen ? 'Could you answer it?' : 'Did your answer have the main point?'}</span>
          <button type="button" className={MAIN} onClick={() => onMark('known')}>Yes</button>
          <button type="button" className={PLAIN} onClick={() => onMark('again')}>Not yet, come back to this</button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button type="button" className={MAIN} disabled={!written.trim()} onClick={() => setIsCompared(true)}>
            {isOpen ? 'Done' : 'Compare with the lesson'}
          </button>
          {check.hint && !isHintShown && <button type="button" className={PLAIN} onClick={() => setIsHintShown(true)}>Hint</button>}
          {!isOpen && <button type="button" className={PLAIN} onClick={() => setIsCompared(true)}>I don’t know, show me</button>}
        </div>
      )}
    </div>
  )
}

function Steps({ checks, marks, current, onSelect }) {
  return (
    <ol className="flex flex-wrap gap-1.5">
      {checks.map(({ id, kind }, index) => {
        const mark = MARKS[marks[id]]
        const label = `${index + 1}. ${SELF_CHECK_KINDS[kind].name}${mark ? `, ${mark.label}` : ''}`
        return (
          <li key={id}>
            <button
              type="button" aria-label={label} title={label} aria-current={index === current ? 'step' : undefined} onClick={() => onSelect(index)}
              className={`h-8 w-8 rounded-full border text-sm ${index === current ? 'border-app-accent' : 'border-app-line'} ${marks[id] === 'known' ? 'bg-app-accent-soft text-app-ok' : 'bg-app-panel text-app-muted'}`}
            >
              {mark?.symbol ?? index + 1}
            </button>
          </li>
        )
      })}
    </ol>
  )
}

function GoalList({ title, items }) {
  if (items.length === 0) return null
  return (
    <div>
      <h3 className="mb-2 font-semibold text-app-text">{title}</h3>
      <ul className="list-disc space-y-1 pl-6 text-app-text">
        {items.map(item => <li key={item}><MarkdownProse text={item} /></li>)}
      </ul>
    </div>
  )
}

export default function SelfChecks({ lesson, progressKey }) {
  const { progress, markSelfCheck } = useProgress()
  const checks = selfChecks(lesson)
  const { goals, struggles } = masteryGoals(lesson)
  const marks = progress[progressKey]?.selfChecks ?? {}
  const [current, setCurrent] = useState(() => Math.max(0, checks.findIndex(({ id }) => marks[id] !== 'known')))
  if (checks.length === 0 && goals.length === 0) return null

  const known = checks.filter(({ id }) => marks[id] === 'known').length
  const mark = result => {
    markSelfCheck(progressKey, checks[current].id, result)
    if (current < checks.length - 1) setCurrent(current + 1)
  }

  return (
    <section aria-labelledby="think-it-through" className="my-12 overflow-hidden rounded-2xl border border-app-line bg-app-panel">
      {checks.length > 0 && (
        <>
          <header className="space-y-3 border-b border-app-line p-5">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="think-it-through" className="text-xl font-semibold text-app-text">Think it through</h2>
              <span className="text-sm text-app-muted">{known === checks.length ? `✓ All ${known} done` : `${known} of ${checks.length} done`}</span>
            </div>
            <p className="text-sm text-app-muted">Write your own answer first, then compare. Only you see what you write.</p>
            <Steps checks={checks} marks={marks} current={current} onSelect={setCurrent} />
          </header>
          <SelfCheck key={`${current}-${checks[current].id}`} check={checks[current]} onMark={mark} />
        </>
      )}
      {goals.length > 0 && (
        <div className="space-y-5 border-t border-app-line p-5">
          <GoalList title="You have learned this when you can do these without looking back" items={goals} />
          <GoalList title="Where people get stuck" items={struggles} />
        </div>
      )}
    </section>
  )
}
