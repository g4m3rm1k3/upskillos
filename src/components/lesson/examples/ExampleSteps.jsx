import { useEffect, useRef, useState } from 'react'
import { ExampleText, WorkingLine } from './ExampleText.jsx'

const BUTTON = 'rounded-lg border border-app-line bg-app-panel px-4 py-2 text-sm font-semibold text-app-text hover:bg-app-sunk disabled:opacity-40'
const MAIN_BUTTON = 'rounded-lg bg-app-accent px-5 py-2 text-sm font-semibold text-app-on-accent hover:opacity-90'

function Step({ step, number }) {
  return (
    <li className="flex gap-3 rounded-xl border border-app-line bg-app-panel px-4 py-3">
      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-app-accent-soft text-xs font-bold text-app-accent">{number}</span>
      <div className="min-w-0 flex-1 space-y-2">
        {step.title && <p className="text-sm font-bold text-app-text">{step.title}</p>}
        {step.expression && <WorkingLine text={step.expression} />}
        {step.text && <ExampleText text={step.text} className="text-app-muted" />}
        {step.checkpoint && <ExampleText text={step.checkpoint} className="border-l-2 border-app-accent pl-3 text-app-text" />}
      </div>
    </li>
  )
}

/** Help with the step that is still hidden: each press shows one more hint. */
function Hints({ step }) {
  const [shown, setShown] = useState(0)
  const { hints, prereq } = step
  return (
    <>
      {hints.slice(0, shown).map((hint, i) => (
        <div key={i} className="rounded-lg border border-app-line bg-app-sunk px-4 py-2">
          <p className="text-xs font-bold text-app-muted">Hint {i + 1}</p>
          <ExampleText text={hint} className="text-app-text" />
        </div>
      ))}
      {shown < hints.length && (
        <button type="button" className={BUTTON} onClick={() => setShown(shown + 1)}>
          {shown === 0 ? 'Give me a hint' : 'Another hint'}
        </button>
      )}
      {prereq && (
        <details className="rounded-lg border border-app-line bg-app-sunk px-4 py-2">
          <summary className="cursor-pointer text-sm font-semibold text-app-text">What you need to know for this step</summary>
          <ExampleText text={prereq} className="mt-2 text-app-text" />
        </details>
      )}
    </>
  )
}

/**
 * The steps shown so far in reading order, then the controls for the next one. `shown` is
 * held by the caller, because the picture beside the example follows it.
 */
export default function ExampleSteps({ steps, shown, onShow, children }) {
  const controls = useRef(null)
  const firstRender = useRef(true)
  const done = shown === steps.length

  // Keep the buttons on screen when a new step pushes them down.
  useEffect(() => {
    if (!firstRender.current) controls.current?.scrollIntoView?.({ block: 'nearest' })
    firstRender.current = false
  }, [shown])

  return (
    <div className="space-y-4">
      {shown > 0 && (
        <ol className="space-y-2">
          {steps.slice(0, shown).map((step, i) => <Step key={i} step={step} number={i + 1} />)}
        </ol>
      )}
      {done && children}
      <div ref={controls} className="space-y-3">
        {!done && <Hints key={shown} step={steps[shown]} />}
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className={BUTTON} disabled={shown === 0} onClick={() => onShow(shown - 1)}>Back</button>
          {done
            ? <button type="button" className={BUTTON} onClick={() => onShow(0)}>Start again</button>
            : <button type="button" className={MAIN_BUTTON} onClick={() => onShow(shown + 1)}>Show step {shown + 1}</button>}
          <span className="text-sm text-app-muted">{shown} of {steps.length} steps shown</span>
        </div>
      </div>
    </div>
  )
}
