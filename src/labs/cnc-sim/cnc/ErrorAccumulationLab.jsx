import { useState } from 'react'
import { INTENDED, holePositions, programWords, wrongHoles } from './errorAccumulation.js'

const MODES = {
  G90: { name: 'G90, absolute', reads: 'X is a position, measured from work zero', hue: 'blue' },
  G91: { name: 'G91, incremental', reads: 'X is a distance, measured from where the tool is now', hue: 'orange' },
}
const toSvgX = mm => 20 + mm * 10

function HoleRow({ mode, words, step }) {
  const color = `var(--app-chart-${MODES[mode].hue})`
  const holes = holePositions(mode, words)
  const toolX = step === 0 ? 0 : holes[step - 1]
  return (
    <svg viewBox="0 0 380 74" className="block w-full" role="img"
      aria-label={`${mode}: holes drilled at ${holes.slice(0, step).join(', ') || 'none yet'}; wanted at ${INTENDED.join(', ')}`}>
      <line x1={toSvgX(0)} x2={toSvgX(35)} y1="36" y2="36" stroke="var(--app-line-strong)" />
      {[0, ...INTENDED].map(mm => (
        <text key={mm} x={toSvgX(mm)} y="66" textAnchor="middle" fontSize="11" fill="var(--app-muted)">{mm}</text>
      ))}
      {INTENDED.map(mm => (
        <circle key={mm} cx={toSvgX(mm)} cy="36" r="10" fill="none" stroke="var(--app-muted)" strokeDasharray="3 3" />
      ))}
      {holes.slice(0, step).map((mm, i) => (
        <circle key={i} cx={toSvgX(mm)} cy="36" r="7" fill={mm === INTENDED[i] ? color : 'var(--app-error)'} />
      ))}
      <path d="M -6 -12 H 6 V -4 L 0 4 L -6 -4 Z" fill="var(--app-text)"
        style={{ transform: `translate(${toSvgX(toolX)}px, 16px)`, transition: 'transform .35s' }} />
    </svg>
  )
}

function Program({ mode, words, step, mistakeLine }) {
  return (
    <pre className="m-0 rounded-md bg-app-sunk p-2 font-mono text-xs leading-6 text-app-text">
      {mode}{'\n'}
      {words.map((word, i) => (
        <span key={i} className={i === step - 1 ? 'block rounded bg-app-accent-soft' : 'block'}>
          G01 X{word.toFixed(1)}{i === mistakeLine ? <span className="text-app-error">{'  '}← mistyped</span> : null}
        </span>
      ))}
    </pre>
  )
}

/** One typing mistake, made in an absolute and in an incremental program. The learner predicts the damage, then runs both. */
export default function ErrorAccumulationLab() {
  const [line, setLine] = useState(1)
  const [error, setError] = useState(-2)
  const [guess, setGuess] = useState(null)
  const [step, setStep] = useState(0)

  const change = setter => event => {
    setter(Number(event.target.value))
    setGuess(null)
    setStep(0)
  }
  const answer = wrongHoles('G91', line, error)
  const finished = step === INTENDED.length

  return (
    <div className="space-y-4 rounded-xl border border-app-line bg-app-panel p-4 text-sm text-app-text">
      <p className="m-0">
        Both programs drill holes at 10, 20 and 30 mm. Choose a typing mistake, and it is made on the same line of both.
        The dashed rings show where the holes should go.
      </p>

      <div className="flex flex-wrap gap-x-6 gap-y-3">
        <label className="flex items-center gap-2">
          Mistake on line
          <select value={line} onChange={change(setLine)} className="rounded border border-app-line bg-app-sunk px-2 py-1 text-app-text">
            {INTENDED.map((_, i) => <option key={i} value={i}>{i + 1}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2">
          Wrong by
          <select value={error} onChange={change(setError)} className="rounded border border-app-line bg-app-sunk px-2 py-1 text-app-text">
            {[-3, -2, -1, 1, 2, 3].map(mm => <option key={mm} value={mm}>{mm > 0 ? `+${mm}` : mm} mm</option>)}
          </select>
        </label>
      </div>

      <fieldset className="m-0 border-0 p-0">
        <legend className="mb-2 font-semibold">Predict: how many of the three holes will be wrong in the G91 program?</legend>
        <div className="flex gap-2">
          {[0, 1, 2, 3].map(count => (
            <button key={count} type="button" aria-pressed={guess === count} disabled={step > 0} onClick={() => setGuess(count)}
              className={`rounded border px-4 py-1 font-semibold ${guess === count ? 'border-app-accent bg-app-accent text-app-on-accent' : 'border-app-line bg-app-sunk text-app-text'}`}>
              {count}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))' }}>
        {Object.entries(MODES).map(([mode, { name, reads }]) => {
          const words = programWords(mode, line, error)
          return (
            <section key={mode} className="space-y-2">
              <h4 className="m-0 text-sm font-semibold">{name}</h4>
              <p className="m-0 text-xs text-app-muted">{reads}</p>
              <Program mode={mode} words={words} step={step} mistakeLine={line} />
              <HoleRow mode={mode} words={words} step={step} />
            </section>
          )
        })}
      </div>

      <div className="flex gap-2">
        <button type="button" disabled={guess === null || finished} onClick={() => setStep(step + 1)}
          className="rounded bg-app-accent px-4 py-1.5 font-semibold text-app-on-accent disabled:cursor-not-allowed disabled:opacity-50">
          Run line {Math.min(step + 1, INTENDED.length)}
        </button>
        <button type="button" onClick={() => { setStep(0); setGuess(null) }}
          className="rounded border border-app-line bg-app-sunk px-4 py-1.5 text-app-text">Start again</button>
      </div>

      <p role="status" className="m-0 min-h-[3lh]">
        {guess === null && 'Make a prediction to run the programs.'}
        {finished && (
          <>
            <strong className={guess === answer ? 'text-app-ok' : 'text-app-error'}>
              {guess === answer ? 'Correct. ' : `You said ${guess}; it was ${answer}. `}
            </strong>
            In G90 only hole {line + 1} moved, because each line names its own position and never looks at the one before.
            In G91 each line starts from where the last one stopped, so the mistake on line {line + 1} is carried
            {line === 2 ? ' by every later line. Here there are none, so only the last hole moved.' : ' into every hole after it.'}
          </>
        )}
      </p>
    </div>
  )
}
