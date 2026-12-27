import { useState } from 'react'
import { addChange, brokenCode, changeStates, codeAt, fileOf, removeChange, shown } from '../../../reference/style-a-page-data.js'
import { TipLinks } from './Tips.jsx'
import Colored from './Colored.jsx'
import { ADD_BUTTON, BUTTON, Code, FOCUS, Language, REMOVE_BUTTON, Section } from './ui.jsx'

/** Where a change goes, in the words developers use. */
function Where({ page, index, which }) {
  const change = page.steps[index].changes[which]
  const { selector, existing, swap, whole } = shown(page, index, which)
  return (
    <p className="mb-1 mt-0 text-xs text-app-muted">
      <Language file={fileOf(change)} />
      {swap ? <>: change <code className="text-app-text">{swap.trim()}</code> to</>
        : whole ? ': wrap your code, so it reads'
          : selector ? (existing ? <>: add this declaration to the <code className="text-app-text">{selector}</code> rule</> : ': add this rule')
            : change.after ? <>: add this below <code className="text-app-text">{change.after}</code></> : ': add this'}
    </p>
  )
}

// The answer opens at the bottom of the panel, so bring it into view, clear of the Back and Next bar.
const showAnswer = element => element?.scrollIntoView?.({ block: 'nearest' })

const squash = text => text.replace(/\s+/g, '')

/**
 * One step: its changes as a short list, and the one you are on explained below it. Nothing in the list
 * moves when a change goes in or out. The answers to "what will it do?" and "what broke?" appear by
 * themselves once the reader has done it, so there is nothing to open. `onCode(files, mark)`: see CodePane for `mark`.
 */
export default function StepPanel({ page, index, files, edited, onCode, onReset, onOpenFile }) {
  const step = page.steps[index]
  const states = changeStates(step, files)
  const [which, setWhich] = useState(() => Math.max(states.indexOf('out'), 0))
  const { file, task, see } = step.breakIt
  const broken = squash(files[file]) === squash(brokenCode(page, index)[file])
  const current = shown(page, index, which)

  function press(i) {
    setWhich(i)
    onOpenFile(fileOf(step.changes[i]))
    if (states[i] === 'in') onCode(removeChange(page, index, i, files), null)
    else onCode(addChange(page, index, i, files), { base: files })
  }

  return (
    <>
      <p className="mb-3 mt-0 text-sm">Developers call it: <b className="text-app-strong">{step.term}</b></p>
      <ol aria-label="Changes" className="m-0 list-none space-y-1 p-0">
        {step.changes.map((change, i) => {
          const { code, selector } = shown(page, index, i)
          const state = states[i]
          return (
            <li key={i} className={`flex items-center gap-2 rounded-lg p-1 ${i === which ? 'bg-app-accent-soft' : ''}`}>
              <button type="button" aria-pressed={i === which} onClick={() => { setWhich(i); onOpenFile(fileOf(change)) }}
                className={`min-w-0 flex-1 rounded px-2 py-1.5 text-left font-mono text-[13px] ${FOCUS}`}>
                <span className="line-clamp-2 break-words"><Colored code={selector ? change.css[1] : code.trim().split('\n')[0]} file={fileOf(change)} /></span>
              </button>
              <button type="button" onClick={() => press(i)} disabled={state === 'replaced'}
                aria-label={state === 'replaced' ? `Change ${i + 1} was changed again below` : `${state === 'in' ? 'Remove' : 'Add'} change ${i + 1}`}
                className={state === 'in' ? REMOVE_BUTTON : state === 'out' ? ADD_BUTTON : `${BUTTON} w-20 shrink-0 px-1`}>
                {state === 'in' ? 'Remove' : state === 'out' ? 'Add' : 'Updated'}
              </button>
            </li>
          )
        })}
      </ol>

      <section aria-label="This change" className="mt-3 rounded-lg border border-app-line bg-app-panel p-3 text-sm leading-relaxed">
        <Where page={page} index={index} which={which} />
        <Code file={fileOf(step.changes[which])}>{current.code}</Code>
        <p className="mb-2 mt-2">{step.changes[which].says}</p>
        <p className="mb-2 mt-0">{states[which] === 'out'
          ? <span className="text-app-muted">Predict what it will do, then press Add or type it.</span>
          : <><b className="text-app-ok">What to look for:</b> {step.changes[which].see}</>}</p>
        <TipLinks {...current} />
      </section>

      <div className="mt-3">
        <Section title="Why it works"><p className="m-0">{step.why}</p></Section>
        <Section title="Try changing it"><p className="m-0">{step.tweak}</p></Section>
        <Section title="Break it on purpose">
          <p className="mb-2 mt-0">{task} Predict what will happen first.</p>
          <button type="button" className={`${broken ? ADD_BUTTON : REMOVE_BUTTON} !w-28`}
            onClick={() => {
              onOpenFile(file)
              if (broken) onCode(codeAt(page, index), null)
              else onCode(brokenCode(page, index), { base: codeAt(page, index), broken: true })
            }}>{broken ? 'Fix it' : 'Break it'}</button>
          {broken && <p ref={showAnswer} role="status" className="mb-0 mt-2 scroll-mb-16"><b className="text-app-error">What happened:</b> {see}</p>}
        </Section>
      </div>
      <button type="button" onClick={onReset} disabled={!edited} className={BUTTON}>Start this step over</button>
    </>
  )
}
