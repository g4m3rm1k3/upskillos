import { useState } from 'react'
import { parseProse } from '../../../components/math/parseProse.jsx'
import { useSolvedChallenges } from '../../../components/notebooks/useSolvedChallenges.js'
import { buildCheckProgram, readCheckResults } from '../../../engines/cpp/checks.js'
import { plainButton, primaryButton } from '../lab/buttons.js'
import CppEditor from '../lab/CppEditor.jsx'
import CppOutput from '../lab/CppOutput.jsx'
import { useCppRun } from '../lab/useCppRun.js'
import { PRACTICES } from '../practices/index.js'

function Check({ text, hint, result }) {
  const [isHintShown, setIsHintShown] = useState(false)
  const isPassed = result?.isPassed
  return (
    <li>
      {isPassed && <span className="font-bold text-app-ok">✓ </span>}
      {result && !isPassed && <span className="font-bold text-app-error">✗ </span>}
      {!result && <span className="text-app-muted">○ </span>}
      {parseProse(text)}
      {!isPassed && (isHintShown
        ? <p className="mt-1 pl-5 text-app-muted">{parseProse(hint)}</p>
        : <button type="button" onClick={() => setIsHintShown(true)} className="ml-2 text-xs text-app-accent underline">Hint</button>)}
      {result?.problem && <p className="mt-1 whitespace-pre-wrap pl-5 font-mono text-xs text-app-error">{result.problem}</p>}
    </li>
  )
}

/** Code for the learner to write, run, and have checked by a real compiler. `practice` is a key of PRACTICES. */
export default function CppPractice({ params = {} }) {
  const { title, task, start, solution, checks } = PRACTICES[params.practice]
  const [code, setCode] = useState(start)
  const [results, setResults] = useState([])
  const { result, isRunning, run, clear } = useCppRun()
  const { isSolved, markSolved } = useSolvedChallenges()
  const savedId = `practice:cpp-${params.practice}`, wasSolved = isSolved(savedId)

  const replace = (text) => { setCode(text); setResults([]); clear() }
  const runOnly = () => { if (!isRunning) { setResults([]); run(code) } }
  const check = async () => {
    const outcome = await run(buildCheckProgram(code, checks))
    if (!outcome?.isCompiled) return setResults([])
    const checked = readCheckResults(outcome.printed, checks)
    setResults(checked)
    if (!wasSolved && checked.every(({ isPassed }) => isPassed)) markSolved(savedId)
  }

  const isDone = results.length > 0 && results.every(({ isPassed }) => isPassed)
  // Once checked, the list below says it all, and what the check program printed would only confuse.
  const shown = results.length ? null : result
  const isOnlyTheChecks = result?.isCompiled === false && result.messages.includes('checks.cpp') && !/your-code\.cpp:\d+:\d+: (fatal )?error/.test(result.messages)
  return (
    <section aria-label="Practice" className="space-y-3 rounded-lg border border-app-line bg-app-panel p-4 text-sm text-app-text">
      <div className="flex items-center justify-between gap-3">
        <strong>{title}</strong>
        {(isDone || wasSolved) && <span className="text-xs font-bold text-app-ok">✓ Solved</span>}
      </div>
      <p className="whitespace-pre-line leading-relaxed">{parseProse(task)}</p>
      <div className="overflow-hidden rounded border border-app-line">
        <CppEditor label="Your code" code={code} onChange={setCode} onRun={runOnly} />
        <CppOutput result={shown} isRunning={isRunning} />
        {results.length > 0 && result?.ending && <p className="border-t border-app-line p-3 text-app-error">{result.ending}</p>}
        {isOnlyTheChecks && <p className="border-t border-app-line p-3">Your own code compiles, but a check could not use it the way the task says. The messages above come from that check.</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={check} disabled={isRunning} className={primaryButton}>Check</button>
        <button type="button" onClick={runOnly} disabled={isRunning} title="Ctrl+Enter" className={plainButton}>Run</button>
        <button type="button" onClick={() => replace(start)} className={plainButton}>Start again</button>
        <button type="button" onClick={() => replace(solution)} className={plainButton}>Show a solution</button>
      </div>
      <ul className="space-y-2" aria-label="Checks" aria-live="polite">
        {checks.map(({ text, hint }, i) => <Check key={text} text={text} hint={hint} result={results[i]} />)}
      </ul>
    </section>
  )
}
