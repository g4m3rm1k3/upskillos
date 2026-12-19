// Text that is read one step at a time: the next step appears when the reader asks for it,
// and the finished ones fold up behind their titles.
import { useState } from 'react'
import { chartColor, tint } from '../../utils/themeTokens.js'
import MarkdownProse from '../math/MarkdownProse.jsx'

/** Which of `count` steps have been reached, and which finished ones are open again. */
export function useRevealedSteps(count) {
  const [current, setCurrent] = useState(0)          // equal to `count` when every step is finished
  const [reopened, setReopened] = useState([])
  return {
    current,
    isDone: current >= count,
    isOpen: index => index === current || reopened.includes(index),
    advance: () => setCurrent(index => index + 1),
    reopen: index => setReopened(open => open.includes(index) ? open : [...open, index]),
    toggle: index => setReopened(open => open.includes(index) ? open.filter(i => i !== index) : [...open, index]),
  }
}

/** The card around the steps: a heading, then the steps. `aside` stands at the right of the heading. */
export function RevealedStepsCard({ kind, title, intro, aside, children }) {
  return (
    <section className="mb-10 rounded-2xl overflow-hidden border border-app-line bg-app-panel">
      <header className="bg-app-sunk border-b border-app-line px-6 py-5 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-app-accent mb-1">{kind}</p>
          <h3 className="text-xl font-bold text-app-text leading-snug">{title}</h3>
          {intro && <div className="mt-3 border-l-2 border-app-accent pl-4"><MarkdownProse text={intro} /></div>}
        </div>
        {aside && <span className="shrink-0 text-xs font-semibold tabular-nums text-app-muted mt-1">{aside}</span>}
      </header>
      {children}
    </section>
  )
}

/**
 * Step `index` of `steps`, each { label, title, content, hue }. Draws nothing until the step is reached.
 * `nextText` is what the button that goes on says.
 */
export function RevealedStep({ steps, index, progress, nextText }) {
  if (index > progress.current) return null
  const { label, title, content, hue = 'orange' } = steps[index]
  const isCurrent = index === progress.current
  const isOpen = progress.isOpen(index)
  const color = chartColor(hue)
  const heading = (
    <>
      <span className="shrink-0 text-xs font-semibold" style={{ color }}>{label}</span>
      <span className="flex-1 text-sm font-semibold text-app-text">{title}</span>
    </>
  )
  return (
    <div className="border-l-4" style={{ borderLeftColor: isCurrent ? color : 'var(--app-line)' }}>
      {isCurrent
        ? <div className="px-5 py-3 flex items-center gap-3" style={{ background: tint(color, 10) }}>{heading}</div>
        : (
          <button type="button" aria-expanded={isOpen} onClick={() => progress.toggle(index)}
            className="w-full text-left px-5 py-3 flex items-center gap-3 bg-app-sunk">
            {heading}
            <span className="text-xs text-app-ok" role="img" aria-label="Read">✓</span>
            <span className="text-xs text-app-muted" aria-hidden="true">{isOpen ? '▲' : '▼'}</span>
          </button>
        )}
      {isOpen && (
        <div className="px-5 pb-6 pt-4">
          <MarkdownProse text={content} />
          {isCurrent && (
            <div className="mt-8 flex items-center justify-between gap-4">
              {index > 0 && !progress.isOpen(index - 1) && (
                <button type="button" onClick={() => progress.reopen(index - 1)} className="text-xs font-semibold text-app-muted hover:text-app-text">
                  ← Review {steps[index - 1].title}
                </button>
              )}
              <button type="button" onClick={progress.advance} className="ml-auto px-5 py-2.5 rounded-xl bg-app-accent text-app-on-accent text-sm font-bold">
                {nextText} →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/** What the steps led to. Shown after the last one. */
export function StepsResolution({ title, text }) {
  return (
    <div className="border-l-4 border-app-ok bg-app-sunk px-5 py-5">
      <p className="text-xs font-semibold text-app-ok mb-3">{title}</p>
      <MarkdownProse text={text} />
    </div>
  )
}
