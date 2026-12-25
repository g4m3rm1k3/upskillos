// A program's output, hidden until the learner has predicted it.
//
// In a lesson, an ```output fence after an example (instead of ```text) becomes this block:
// "What will it print?", a box for the guess, and Reveal. Predicting first is the point: reading
// the answer under the code teaches far less than committing to a guess and checking it. The
// course test (courseChallenges.desktop.test.ts) proves the shown output is what the code prints.
import { useState } from 'react'
import { CodeBlockPre } from '../../components/math/CodeBlock.jsx'
import { HintLadder, QuickCheck } from './LessonBlocks'

const tidy = (text: string) => text.replace(/\r\n/g, '\n').split('\n').map(l => l.trimEnd()).join('\n').trim()

export default function PredictOutput({ text }: { text: string }) {
  const [guess, setGuess] = useState('')
  const [revealed, setRevealed] = useState(false)
  const expected = tidy(text)
  const exact = revealed && guess.trim() !== '' && tidy(guess) === expected

  return (
    <div className="my-6 max-w-[75ch] rounded-xl border border-brand-500/30 bg-brand-500/5 p-4 text-sm">
      <p className="m-0 mb-2 font-semibold">What will this print? Decide before you run it.</p>
      <textarea
        aria-label="Your prediction"
        value={guess}
        onChange={e => setGuess(e.target.value)}
        disabled={revealed}
        rows={Math.min(8, Math.max(2, expected.split('\n').length))}
        placeholder="Type the output you expect, line by line"
        className="w-full font-mono text-[0.85em] rounded-lg border border-brand-500/20 bg-transparent p-2"
      />
      {!revealed ? (
        <button type="button" onClick={() => setRevealed(true)}
          className="mt-2 bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold px-3 py-1 rounded border-none cursor-pointer">
          Reveal the output
        </button>
      ) : (
        <>
          <p className="m-0 mt-3 mb-1 font-semibold">
            {exact ? 'Exactly right.' : guess.trim() ? 'The actual output — find where your prediction differs, and why:' : 'The actual output:'}
          </p>
          <pre aria-label="Actual output" className="m-0 p-3 rounded-lg border font-mono text-[0.85em] overflow-x-auto">{expected}</pre>
        </>
      )}
    </div>
  )
}

// The lesson text's code-block renderer: an ```output fence becomes PredictOutput, any other
// fence an ordinary code block.
export function LessonPre({ children }: { children?: any }) {
  const code = Array.isArray(children) ? children[0] : children
  const cls = code?.props?.className ?? ''
  const body = String(code?.props?.children ?? '')
  if (/\blanguage-output\b/.test(cls)) return <PredictOutput text={body} />
  if (/\blanguage-hint\b/.test(cls)) return <HintLadder text={body} />
  if (/\blanguage-check\b/.test(cls)) return <QuickCheck text={body} />
  return <CodeBlockPre>{children}</CodeBlockPre>
}
