import { useEffect, useRef, useState } from 'react'
import { GOALS, useTour } from '../../context/TourContext.jsx'

function useTargetRect(selector, active) {
  const [rect, setRect] = useState(null)

  useEffect(() => {
    if (!active || !selector) { setRect(null); return }

    const measure = () => {
      // A target hidden at this breakpoint (display:none) measures 0×0 — treat it as missing.
      const shown = [...document.querySelectorAll(selector)].map(el => el.getBoundingClientRect())
      setRect(shown.find(r => r.width > 0 || r.height > 0) ?? null)
    }

    measure()
    // Targets (Taskbar, top bar, home page) rarely move on their own, but the
    // window does — keep the highlight glued to the real element instead of
    // drifting on resize/orientation change.
    window.addEventListener('resize', measure)
    const interval = setInterval(measure, 400) // cheap re-check for late-mounted targets
    return () => {
      window.removeEventListener('resize', measure)
      clearInterval(interval)
    }
  }, [selector, active])

  return rect
}

export default function TourSpotlight() {
  const tour = useTour()
  const { active, step } = tour
  const rect = useTargetRect(step?.target, active)
  const [question, setQuestion] = useState('')

  const card = useRef(null)
  const before = useRef(null)

  // The card takes the keyboard while it is open and gives it back afterwards.
  useEffect(() => {
    if (!active) return undefined
    before.current = document.activeElement
    return () => { if (document.contains(before.current)) before.current.focus?.({ preventScroll: true }) }
  }, [active])
  useEffect(() => {
    if (active) card.current?.querySelector('[data-main]')?.focus({ preventScroll: true })
  }, [active, step])
  useEffect(() => {
    if (!active) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') { tour.endTour(); return }
      if (e.target.closest?.('input, textarea, select, [contenteditable="true"], .monaco-editor')) return
      if (e.key === 'ArrowRight' && !step.greeting && !step.isLast) tour.next()
      if (e.key === 'ArrowLeft' && !step.greeting) tour.back()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, step, tour])

  if (!active || !step) return null

  const width = step.greeting ? 420 : 340

  const pad = 8
  const highlightStyle = rect
    ? {
        position: 'fixed',
        top: rect.top - pad,
        left: rect.left - pad,
        width: rect.width + pad * 2,
        height: rect.height + pad * 2,
        borderRadius: 16,
        boxShadow: '0 0 0 9999px rgba(15,23,42,0.55)',
        pointerEvents: 'none',
        zIndex: 9990,
        transition: 'all 0.25s ease',
      }
    : {
        // No target to highlight: dim the page but let taps through, so the tour never
        // locks someone out of the top bar (it did on phones). The card has Skip.
        position: 'fixed',
        inset: 0,
        background: 'rgba(15,23,42,0.55)',
        pointerEvents: 'none',
        zIndex: 9990,
      }

  // Card placement: prefer above the target when it's in the bottom half of
  // the screen (Taskbar buttons), below it when it's in the top half (search
  // bar). Fall back to centered if there's no real target to anchor to.
  const isBottomHalf = rect ? rect.top > window.innerHeight / 2 : false
  const cardStyle = rect
    ? {
        position: 'fixed',
        zIndex: 9991,
        left: Math.min(Math.max(rect.left + rect.width / 2 - width / 2, 12), Math.max(12, window.innerWidth - width - 12)),
        // Bottom-half target → card floats above: pin by "bottom" from viewport
        ...(isBottomHalf
          ? { bottom: window.innerHeight - rect.top + pad + 12 }
          : { top: rect.bottom + pad + 12 }),
        width,
        maxWidth: 'calc(100vw - 24px)',
      }
    : {
        position: 'fixed',
        zIndex: 9991,
        left: '50%',
        top: '50%',
        transform: 'translate(-50%, -50%)',
        width,
        maxWidth: 'calc(100vw - 24px)',
      }

  return (
    <>
      <div style={highlightStyle} />
      <div
        ref={card}
        role="dialog"
        aria-label={step.title}
        style={cardStyle}
        className="bg-app-panel text-app-text rounded-2xl shadow-2xl border border-app-line-strong p-5"
      >
        {!step.greeting && <p className="text-[11px] font-bold text-app-accent mb-1">Step {tour.stepIndex} of {tour.totalSteps - 1}</p>}
        <h3 className="text-lg font-bold mb-1.5">{step.title}</h3>
        <p className="text-sm text-app-muted leading-relaxed mb-4">{step.body}</p>

        {step.greeting ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {GOALS.map((goal, i) => (
                <button
                  key={goal.id}
                  data-main={i === 0 ? '' : undefined}
                  onClick={() => tour.chooseGoal(goal)}
                  className="p-3 rounded-xl text-left bg-app-sunk border border-app-line hover:border-app-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-app-accent transition-colors"
                >
                  <span aria-hidden="true" className="text-xl leading-none">{goal.emoji}</span>
                  <span className="block text-sm font-bold mt-1.5">{goal.label}</span>
                  <span className="block text-xs text-app-muted">{goal.hint}</span>
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => { e.preventDefault(); if (question.trim()) tour.askQuestion(question.trim()) }}
              className="flex gap-2"
            >
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                aria-label="What are you looking for?"
                placeholder="Or type it: calculus, robots, SQL"
                className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-app-line-strong bg-app-sunk text-sm placeholder:text-app-muted focus:outline focus:outline-2 focus:outline-app-accent"
              />
              <button type="submit" className="px-3 py-2 rounded-lg border border-app-line-strong text-sm font-semibold hover:bg-app-sunk">Find</button>
            </form>
            <div className="flex items-center justify-between pt-1">
              <button onClick={tour.endTour} className="text-sm font-semibold text-app-muted hover:text-app-text">Skip</button>
              <button onClick={tour.next} className="px-4 py-2 rounded-lg bg-app-accent text-app-on-accent text-sm font-bold hover:opacity-90">Show me around</button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <button onClick={tour.endTour} className="text-sm font-semibold text-app-muted hover:text-app-text">{step.isLast ? 'Close' : 'Skip'}</button>
            <div className="flex gap-2">
              <button onClick={tour.back} className="px-4 py-2 rounded-lg border border-app-line-strong text-sm font-semibold hover:bg-app-sunk">Back</button>
              <button data-main="" onClick={tour.next} className="px-4 py-2 rounded-lg bg-app-accent text-app-on-accent text-sm font-bold hover:opacity-90">
                {step.isLast ? 'Done' : 'Next'}
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
