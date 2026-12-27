import { useState } from 'react'
import { BUTTON, FILES, FOCUS } from './ui.jsx'

/** The last item of every page: all the code, to copy. */
export function FinishedPanel({ files, edited, onReset }) {
  const [note, setNote] = useState('')
  async function copy(file) {
    try { await navigator.clipboard.writeText(files[file]); setNote(`${FILES[file][0]} copied`) } catch { setNote('Your browser blocked copying. Select the code and press Ctrl+C.') }
  }
  return (
    <>
      <p className="mb-3 mt-0 text-sm leading-relaxed">Everything together. Copy it, or change it here first. To see what a line does, go back to the list and open its step.</p>
      <div className="flex flex-wrap gap-2">
        {Object.keys(FILES).filter(file => files[file]).map(file => <button key={file} type="button" onClick={() => copy(file)} className={BUTTON}>Copy {FILES[file][0]}</button>)}
      </div>
      <p role="status" className="my-2 min-h-5 text-xs text-app-muted">{note}</p>
      <button type="button" onClick={onReset} disabled={!edited} className={BUTTON}>Undo my changes</button>
    </>
  )
}

/** Under the preview: what the thing you clicked is called. Always the same height, so nothing jumps. */
export function PartName({ page, part, onStep }) {
  return (
    <section aria-label="About this part" className="h-28 shrink-0 overflow-y-auto border-t border-app-line px-4 py-2 text-sm">
      {part ? (
        <>
          <p className="m-0"><b className="text-app-heading">{part.name}</b> · developers call it: <b>{part.term}</b></p>
          <p className="my-1">{part.about}</p>
          <p className="m-0 text-app-muted">Steps that shape it:{' '}
            {part.steps.map(id => {
              const index = page.steps.findIndex(step => step.id === id)
              return <button key={id} type="button" title={page.steps[index].want} aria-label={`Step ${index + 1}: ${page.steps[index].want}`} onClick={() => onStep(id)} className={`mr-2 px-1 font-semibold text-app-accent underline ${FOCUS}`}>{index + 1}</button>
            })}
          </p>
        </>
      ) : <p className="m-0 text-app-muted">Click anything in the preview to see what it is called.</p>}
    </section>
  )
}
