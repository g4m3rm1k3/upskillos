// The placement test screen: an intro, then up to a handful of the course's own challenges, then
// the starting point it found. The rules (which challenge to ask next, where to start) are in
// placement.ts; this file only shows them. The editor and grading are the lesson's ChallengeStep.
import { useMemo, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import ChallengeStep from './ChallengeStep'
import type { Executor, UiTheme, TestResult } from './types'
import { placementItems, startPlacement, nextItem, answer, maxQuestions, startingIndex } from './placement'
import type { ParsedLesson } from './types'
import { resetSQLDatabase } from '../../utils/inlineRunner.js'
import { CodeBlockCode } from '../../components/math/CodeBlock.jsx'
import { LessonPre } from './PredictOutput'
import styles from './LessonEngine.module.css'

interface Props {
  courseLabel: string
  levels: { level: number; title: string; file: string }[]
  load: (file: string) => ParsedLesson | null
  executor: Executor
  ui: UiTheme
  /** Called with the index (in `levels`) of the level to start at. */
  onFinish: (startIndex: number) => void
  onCancel: () => void
}

const primary = 'text-sm font-semibold px-4 py-2 rounded-lg border-none cursor-pointer bg-brand-500 hover:bg-brand-600 text-white'
const secondary = (ui: UiTheme) => `text-sm font-medium px-4 py-2 rounded-lg border cursor-pointer bg-transparent ${ui.border} ${ui.txt1} hover:bg-brand-500/10`

export default function PlacementTest({ courseLabel, levels, load, executor, ui, onFinish, onCancel }: Props) {
  const items = useMemo(() => placementItems(levels, load), [levels, load])
  const limit = maxQuestions(items.length)
  const [phase, setPhase] = useState<'intro' | 'question' | 'result'>('intro')
  const [state, setState] = useState(() => startPlacement(items.length))
  const [results, setResults] = useState<TestResult[] | null>(null)
  const [preview, setPreview] = useState<string | null>(null)

  const current = nextItem(state)
  const item = current === null ? null : items[current]
  const passedAll = !!results && results.length > 0 && results.every(r => r.passed)

  function record(passed: boolean) {
    const next = answer(state, passed)
    setState(next)
    setResults(null)
    setPreview(null)
    resetSQLDatabase()
    if (nextItem(next) === null) setPhase('result')
  }

  const start = startingIndex(state, items, levels.length)

  return (
    <div className={`flex flex-col h-full ${ui.bg0} ${ui.txt1}`}>
      <div className={`flex items-center gap-3 pl-20 pr-4 py-2.5 border-b ${ui.border} ${ui.bg1} shrink-0`}>
        <button type="button" onClick={onCancel} className={`text-sm ${ui.txt2} ${ui.hoverTx} bg-transparent border-none cursor-pointer`}>
          ← {courseLabel}
        </button>
        <span className="text-sm font-bold">Find your starting point</span>
        {phase === 'question' && (
          <span className={`ml-auto text-xs ${ui.txt2}`} aria-live="polite">
            Question {state.answers.length + 1} of at most {limit}
          </span>
        )}
      </div>

      {phase === 'intro' && (
        <div className="flex-1 overflow-y-auto p-8">
          <div className="max-w-2xl mx-auto">
            <h1 className="text-3xl font-black tracking-tight mb-4">Already know some {courseLabel}?</h1>
            {items.length === 0 ? (
              <p className={ui.txt2}>This course has no graded challenges to test with yet, so it starts at the beginning.</p>
            ) : (
              <>
                <p className={`mb-3 leading-relaxed ${ui.txt2}`}>
                  Take up to {limit} challenges from across the course. They are the same challenges the levels end with,
                  graded the same way. Pass one and the next comes from further on; miss one, or skip it, and the next comes from earlier.
                </p>
                <p className={`mb-6 leading-relaxed ${ui.txt2}`}>
                  At the end you'll see where to start. The levels before it are marked <strong>tested out</strong>: they stay open,
                  so you can go back to any of them. Nothing changes unless you accept the result.
                </p>
                <div className="flex gap-3">
                  <button type="button" className={primary} onClick={() => setPhase('question')} autoFocus>Start the test</button>
                  <button type="button" className={secondary(ui)} onClick={onCancel}>Back to the course</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {phase === 'question' && item && (
        <div className="flex flex-1 min-h-0">
          <div className={`flex flex-col flex-1 min-w-0 border-r ${ui.border}`}>
            <ChallengeStep
              key={current}
              step={item.step}
              executor={executor}
              ui={ui}
              onTrace={() => {}}
              onResults={setResults}
              onOutput={lines => setPreview(lines.find(l => l.kind === 'preview')?.text ?? null)}
            />
          </div>
          <div className={`w-[38%] min-w-[320px] flex flex-col ${ui.bg1}`}>
            <div className="flex-1 overflow-y-auto p-5">
              <p className={`text-xs font-bold uppercase tracking-widest mb-1 ${ui.txt2}`}>From level {item.level}</p>
              <h2 className="text-xl font-bold mb-3">{item.title}</h2>
              {results && (
                <div className={`mb-4 rounded-lg border ${ui.border}`} aria-live="polite">
                  <p className={`m-0 px-3 py-2 text-xs font-semibold border-b ${ui.border} ${passedAll ? 'text-green-500' : 'text-red-500'}`}>
                    {passedAll ? `All ${results.length} checks passed` : `${results.filter(r => r.passed).length} of ${results.length} checks passed`}
                  </p>
                  {results.map((r, i) => (
                    <div key={i} className={`flex gap-2 px-3 py-1.5 text-xs ${styles.codeFont}`}>
                      <span className={r.passed ? 'text-green-500' : 'text-red-500'}>{r.passed ? '✓' : '✗'}</span>
                      <span>{r.label}</span>
                    </div>
                  ))}
                </div>
              )}
              {item.step.prose && (
                <div className={`${styles.prose} ${ui.txt1}`}>
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      pre: LessonPre as any,
                      code: ({ className, children }: any) => <CodeBlockCode className={className} inlineClassName="px-1 py-0.5 rounded font-mono text-[0.85em] bg-brand-500/10">{children}</CodeBlockCode>,
                    }}
                  >{item.step.prose}</ReactMarkdown>
                </div>
              )}
              {preview && (
                <iframe title="Your page" srcDoc={preview} sandbox="allow-scripts" className={`w-full h-56 mt-4 rounded-lg border ${ui.border} bg-white`} />
              )}
            </div>
            <div className={`flex flex-wrap gap-2 p-4 border-t ${ui.border}`}>
              {passedAll ? (
                <button type="button" className={primary} onClick={() => record(true)} autoFocus>Passed: next question →</button>
              ) : (
                <>
                  {results && <button type="button" className={primary} onClick={() => record(false)}>Count it as missed →</button>}
                  <button type="button" className={secondary(ui)} onClick={() => record(false)}>I haven't learned this yet</button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {phase === 'result' && (
        <div className="flex-1 overflow-y-auto p-8">
          <div className="max-w-2xl mx-auto">
            <h1 className="text-3xl font-black tracking-tight mb-2">
              {start === 0 ? 'Start at the beginning' : start >= levels.length ? 'You passed everything' : `Start at level ${levels[start].level}`}
            </h1>
            <p className={`mb-6 ${ui.txt2}`}>
              {start === 0
                ? 'The first challenge was new to you, so the course starts from level ' + levels[0].level + '. Each level teaches what the next one needs.'
                : start >= levels.length
                  ? 'Every challenge passed. All levels will be marked tested out; open any of them to review.'
                  : `${levels[start].title}. Levels ${levels[0].level} to ${levels[start - 1].level} will be marked tested out and stay open for review.`}
            </p>
            <ol className={`list-none p-0 m-0 mb-8 rounded-xl border ${ui.border} divide-y`}>
              {state.answers.map(a => (
                <li key={a.item} className={`flex gap-3 px-4 py-2.5 text-sm ${ui.border}`}>
                  <span className={a.passed ? 'text-green-500' : 'text-red-500'} aria-hidden>{a.passed ? '✓' : '✗'}</span>
                  <span>Level {items[a.item].level}: {items[a.item].title}</span>
                  <span className={`ml-auto ${ui.txt2}`}>{a.passed ? 'passed' : 'missed'}</span>
                </li>
              ))}
            </ol>
            <div className="flex gap-3">
              <button type="button" className={primary} onClick={() => onFinish(start)} autoFocus>
                {start === 0 ? 'Back to the course' : 'Accept and continue'}
              </button>
              {start > 0 && <button type="button" className={secondary(ui)} onClick={onCancel}>Keep my progress as it was</button>}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
