import { useMemo, useState } from 'react'
import { parseProse } from '../../math/parseProse.jsx'
import VizFrame from '../../viz/VizFrame.jsx'
import ExampleSteps from './ExampleSteps.jsx'
import { ExampleCode, ExampleText, Question } from './ExampleText.jsx'
import { readExample } from './readExample.js'

function Result({ result, notes }) {
  if (!result && notes.length === 0) return null
  return (
    <div className="space-y-3 rounded-xl border border-app-ok bg-app-panel px-4 py-3">
      {result && (
        <div>
          <p className="text-xs font-bold text-app-ok">Result</p>
          <ExampleText text={result} className="font-semibold text-app-text" />
        </div>
      )}
      {notes.length > 0 && (
        <ul className="list-disc space-y-1 pl-5 text-app-text">
          {notes.map((note, i) => <li key={i}><ExampleText text={note} /></li>)}
        </ul>
      )}
    </div>
  )
}

/** An example that is written out whole. Behind a button when there is a question to try first. */
function WrittenOut({ example }) {
  const [open, setOpen] = useState(!example.question)
  if (!example.written) return null
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="rounded-lg bg-app-accent px-5 py-2 text-sm font-semibold text-app-on-accent hover:opacity-90">
        Show the solution
      </button>
    )
  }
  return <ExampleText text={example.written} className="text-app-text" />
}

function Pictures({ visualizations, step }) {
  return visualizations.map((viz, i) => (
    <figure key={i} className="rounded-xl border border-app-line bg-app-sunk p-2">
      {viz.title && <p className="px-1 pb-1 text-sm font-semibold text-app-text">{viz.title}</p>}
      <VizFrame id={viz.id} initialProps={{ ...(viz.props ?? {}), currentStep: step }} title={null} />
      {viz.caption && <figcaption className="px-1 pt-1 text-sm text-app-muted">{parseProse(viz.caption)}</figcaption>}
    </figure>
  ))
}

/** One worked example of a lesson, whichever of the shapes in readExample.js it is written in. */
export default function WorkedExample({ example: source, number, lessonId }) {
  const example = useMemo(() => readExample(source), [source])
  const [shown, setShown] = useState(0)
  const { question, code, steps, result, notes, visualizations } = example
  const ending = <Result result={result} notes={notes} />

  return (
    <section
      id={lessonId ? `${lessonId}-example-${source.id ?? number}` : undefined}
      className="example-block overflow-hidden rounded-2xl border border-app-line bg-app-panel"
    >
      <header className="border-b border-app-line bg-app-sunk px-4 py-3 sm:px-6">
        <p className="text-xs font-semibold text-app-muted">Worked example {number}</p>
        <h3 className="text-lg font-bold text-app-text">{parseProse(example.title)}</h3>
      </header>
      <div className="space-y-5 p-4 sm:p-6">
        {question && <Question text={question} />}
        {code && <ExampleCode code={code} />}
        {steps.length > 0
          ? <ExampleSteps steps={steps} shown={shown} onShow={setShown}>{ending}</ExampleSteps>
          : <><WrittenOut example={example} />{ending}</>}
        <Pictures visualizations={visualizations} step={Math.max(0, shown - 1)} />
      </div>
    </section>
  )
}
