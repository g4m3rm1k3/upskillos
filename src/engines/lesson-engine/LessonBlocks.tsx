// Interactive blocks written as fenced code in a lesson's prose (rendered through LessonPre):
//
// ```hint                         A hint ladder: one hint shown at a time, in order, so the learner
// Look at what the loop returns.   takes only as much help as they need. Hints are separated by a
// ---                              line holding only ---. Markdown (`code`, **bold**) works inside.
// `return` ends the function early.
// ```
//
// ```check                        A quick check: the question, then one option per line, - [x] for
// What does `len("hi")` return?    a right answer and - [ ] for a wrong one, each followed by :: and
// - [ ] "hi" :: len counts characters, it doesn't return them.   the reason, shown when it is picked.
// - [x] 2 :: Two characters.       A wrong pick can be retried; the reason is the teaching.
// - [ ] 3 :: There is no hidden end character in a Python string.
// ```
import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

export function parseHints(text: string): string[] {
  return text.replace(/\r\n/g, '\n').split(/^\s*---\s*$/m).map(h => h.trim()).filter(Boolean)
}

export interface CheckOption { text: string; correct: boolean; why: string }
export interface Check { question: string; options: CheckOption[] }

export function parseCheck(text: string): Check | null {
  const lines = text.replace(/\r\n/g, '\n').split('\n')
  const question: string[] = []
  const options: CheckOption[] = []
  for (const line of lines) {
    const m = line.match(/^\s*-\s*\[( |x|X)\]\s*(.*)$/)
    if (m) {
      const [opt, ...why] = m[2].split('::')
      options.push({ text: opt.trim(), correct: m[1].toLowerCase() === 'x', why: why.join('::').trim() })
    } else if (options.length === 0) {
      question.push(line)
    } else if (line.trim()) {
      // A continuation line belongs to the previous option's reason.
      const last = options[options.length - 1]
      last.why = (last.why + ' ' + line.trim()).trim()
    }
  }
  const q = question.join('\n').trim()
  if (!q || options.length < 2 || !options.some(o => o.correct)) return null
  return { question: q, options }
}

const md = (text: string) => (
  <ReactMarkdown
    remarkPlugins={[remarkGfm]}
    components={{
      p: ({ children }: any) => <span>{children}</span>,
      code: ({ children }: any) => <code className="px-1 py-0.5 rounded font-mono text-[0.85em] bg-brand-500/10">{children}</code>,
    }}
  >{text}</ReactMarkdown>
)

export function HintLadder({ text }: { text: string }) {
  const hints = parseHints(text)
  const [shown, setShown] = useState(0)
  if (!hints.length) return null
  return (
    <div className="my-5 max-w-[75ch] rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm">
      {shown === 0 && <p className="m-0 mb-2 font-semibold">Stuck? Take one hint at a time.</p>}
      {hints.slice(0, shown).map((h, i) => (
        <div key={i} className="mb-3">
          <p className="m-0 mb-1 text-[11px] font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400">Hint {i + 1} of {hints.length}</p>
          <div className="leading-relaxed">{md(h)}</div>
        </div>
      ))}
      {shown < hints.length && (
        <button type="button" onClick={() => setShown(n => n + 1)}
          className="text-xs font-semibold px-3 py-1 rounded border border-amber-500/40 bg-transparent cursor-pointer text-amber-700 dark:text-amber-300 hover:bg-amber-500/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-500">
          {shown === 0 ? `Show hint 1 of ${hints.length}` : `Show hint ${shown + 1}`}
        </button>
      )}
    </div>
  )
}

export function QuickCheck({ text }: { text: string }) {
  const check = parseCheck(text)
  const [picked, setPicked] = useState<number | null>(null)
  const [solved, setSolved] = useState(false)
  if (!check) return <pre className="text-red-500 text-xs">This check is written wrongly: it needs a question, two or more "- [ ]" options and at least one "- [x]".</pre>
  const choose = (i: number) => {
    if (solved) return
    setPicked(i)
    if (check.options[i].correct) setSolved(true)
  }
  const pickedOption = picked === null ? null : check.options[picked]
  return (
    <fieldset className="my-6 max-w-[75ch] rounded-xl border border-brand-500/30 bg-brand-500/5 p-4 text-sm">
      <legend className="px-1 text-[11px] font-bold uppercase tracking-widest text-brand-600 dark:text-brand-400">Quick check</legend>
      <div className="mb-3 font-semibold leading-relaxed">{md(check.question)}</div>
      <div className="flex flex-col gap-1.5" role="radiogroup" aria-label="Answers">
        {check.options.map((o, i) => {
          const isPicked = picked === i
          const tone = isPicked ? (o.correct ? 'border-emerald-500 bg-emerald-500/10' : 'border-red-500 bg-red-500/10') : 'border-brand-500/20 hover:bg-brand-500/10'
          return (
            <button key={i} type="button" role="radio" aria-checked={isPicked} onClick={() => choose(i)} disabled={solved && !isPicked}
              className={`text-left px-3 py-2 rounded-lg border bg-transparent cursor-pointer disabled:cursor-default disabled:opacity-60 ${tone} focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500`}>
              <span className="mr-2" aria-hidden>{isPicked ? (o.correct ? '✓' : '✗') : '○'}</span>{md(o.text)}
            </button>
          )
        })}
      </div>
      {pickedOption && (
        <p className={`m-0 mt-3 leading-relaxed ${pickedOption.correct ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`} aria-live="polite">
          <strong>{pickedOption.correct ? 'Right. ' : 'Not quite. '}</strong>
          {pickedOption.why ? md(pickedOption.why) : null}
          {!pickedOption.correct && ' Try another.'}
        </p>
      )}
    </fieldset>
  )
}
