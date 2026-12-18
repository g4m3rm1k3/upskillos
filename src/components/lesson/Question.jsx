// One question with its answer check, hints and explanation. The quiz, the understanding
// check and the quick check all show their questions with it; each keeps the answers itself.
import { parseProse } from '../math/parseProse.jsx'
import { presentQuestion } from './presentQuestion'
import { evaluateAnswer } from './quizGrading'
import SVGImage from './SVGImage.jsx'

const BLANK = { selected: null, inputVal: '', hintLevel: -1, submitted: false, correct: null }

const CODE = 'rounded bg-app-sunk px-1'

function MathTypingGuide() {
  return (
    <div className="space-y-0.5">
      <p className="mb-1 font-semibold">How to type math:</p>
      <p><code className={CODE}>x^2</code> for x² · <code className={CODE}>sqrt(x)</code> for √x</p>
      <p><code className={CODE}>2*x</code> for 2x · <code className={CODE}>1/3</code> for fractions</p>
      <p><code className={CODE}>pi</code> for π · <code className={CODE}>e</code> for Euler's number</p>
    </div>
  )
}

function optionStyle({ isChosen, submitted, correct }) {
  if (submitted && isChosen) return correct ? 'border-app-ok bg-app-sunk' : 'border-app-error bg-app-sunk'
  if (submitted) return 'border-app-line opacity-60'
  return isChosen ? 'border-app-accent bg-app-accent-soft' : 'border-app-line hover:border-app-accent'
}

function Options({ question, state, onSelect }) {
  const { selected, submitted, correct } = state
  // The option's wording may have changed since a saved answer was marked right.
  const chosen = submitted && correct ? question.answer : selected
  return (
    <div className="space-y-2">
      {question.options.map((option, i) => (
        <button
          key={i}
          type="button"
          disabled={submitted}
          aria-pressed={chosen === option}
          onClick={() => onSelect(option)}
          className={`flex min-h-[44px] w-full items-start gap-2.5 rounded-lg border px-3 py-2.5 text-left text-sm text-app-text transition-colors focus-visible:ring-2 focus-visible:ring-app-accent ${optionStyle({ isChosen: chosen === option, submitted, correct })}`}
        >
          <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border border-current text-xs font-bold">
            {String.fromCharCode(65 + i)}
          </span>
          <span>{parseProse(option)}</span>
        </button>
      ))}
    </div>
  )
}

/**
 * `question` is written as the lesson has it (see presentQuestion.ts). `state` is what an
 * earlier `onChange` was given: { selected, inputVal, hintLevel, submitted, correct }.
 */
export default function Question({ question: written, number, state, onChange }) {
  const question = presentQuestion(written)
  const current = { ...BLANK, ...state }
  const { selected, inputVal, hintLevel, submitted, correct } = current
  const isChoice = question.type === 'choice'
  const hints = isChoice ? question.hints : [<MathTypingGuide key="guide" />, ...question.hints]
  const given = isChoice ? selected : inputVal.trim()

  const change = (part) => onChange({ ...current, ...part })
  const check = () => change({ submitted: true, correct: evaluateAnswer(given, question.answer) })

  const result = submitted ? (correct ? 'right' : 'wrong') : 'open'
  const border = { right: 'border-app-ok', wrong: 'border-app-error', open: 'border-app-line' }[result]
  const badge = { right: 'bg-app-ok text-app-on-accent', wrong: 'bg-app-error text-app-on-accent', open: 'bg-app-sunk text-app-muted' }[result]

  return (
    <div className={`rounded-2xl border-2 bg-app-panel p-5 text-app-text transition-colors ${border}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        {number !== undefined && (
          <span className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold ${badge}`}>
            {{ right: '✓', wrong: '✗', open: number }[result]}
          </span>
        )}

        <div className="min-w-0 flex-1">
          {written.diagram && <SVGImage src={written.diagram} alt={written.diagramAlt ?? ''} className="mb-3 !my-0" />}
          <p className="mb-3 text-sm font-medium leading-relaxed">{parseProse(question.text)}</p>

          {isChoice ? (
            <Options question={question} state={current} onSelect={(option) => change({ selected: option })} />
          ) : (
            <input
              type="text"
              aria-label="Your answer"
              placeholder="Type your answer…"
              value={inputVal}
              disabled={submitted}
              onChange={(event) => change({ inputVal: event.target.value })}
              onKeyDown={(event) => { if (event.key === 'Enter' && given) check() }}
              className={`w-full rounded-lg border bg-app-sunk px-3 py-2 font-mono text-sm outline-none focus:border-app-accent ${border}`}
            />
          )}

          <div className="mt-3 flex flex-wrap items-center gap-3" aria-live="polite">
            {submitted ? (
              <span className={`text-xs font-semibold ${correct ? 'text-app-ok' : 'text-app-error'}`}>
                {correct ? 'Correct' : 'Not quite'}
              </span>
            ) : (
              <button
                type="button"
                onClick={check}
                disabled={!given}
                className="rounded-lg bg-app-accent px-4 py-2 text-xs font-bold text-app-on-accent disabled:cursor-not-allowed disabled:bg-app-line disabled:text-app-muted"
              >
                Check answer
              </button>
            )}
            {submitted && !correct && (
              <button type="button" onClick={() => change({ ...BLANK, hintLevel })} className="text-xs text-app-accent underline underline-offset-2">
                Try again
              </button>
            )}
            {!submitted && hintLevel < hints.length - 1 && (
              <button
                type="button"
                onClick={() => change({ hintLevel: hintLevel + 1 })}
                className="rounded-lg border border-app-line px-3 py-2 text-xs font-semibold text-app-muted hover:border-app-accent"
              >
                Hint {hints.length > 1 && `(${hintLevel + 2}/${hints.length})`}
              </button>
            )}
            {submitted && !correct && written.reviewSection && (
              <span className="text-xs text-app-muted">Review: <span className="font-medium text-app-text">{written.reviewSection}</span></span>
            )}
          </div>

          {!submitted && hintLevel >= 0 && hints[hintLevel] && (
            <div className="mt-3 rounded-lg border border-app-warn bg-app-sunk p-3 text-xs">
              {typeof hints[hintLevel] === 'string' ? parseProse(hints[hintLevel]) : hints[hintLevel]}
            </div>
          )}
          {submitted && correct && question.explanation && (
            <div className="mt-3 rounded-lg border border-app-ok bg-app-sunk p-3 text-sm leading-relaxed">
              <span className="font-semibold">Why: </span>{parseProse(question.explanation)}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
