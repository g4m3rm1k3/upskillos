import React, { useState } from 'react'
import { MOVES } from './moves'

export function Beat({ label, children }) {
  return (
    <section className="bon-beat rounded-xl border border-app-line bg-app-panel p-5">
      <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-app-warn">{label}</p>
      {children}
    </section>
  )
}

export function NextButton({ onClick, disabled, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="mt-4 rounded-lg bg-app-warn px-4 py-2 font-semibold text-app-on-accent hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  )
}

// A number box with a submit button. Calls onSubmit(value) with a number.
export function NumberAnswer({ label, onSubmit, disabled, buttonText = 'Check' }) {
  const [text, setText] = useState('')
  const value = Number(text.replace(/,/g, ''))
  const valid = text.trim() !== '' && Number.isFinite(value)
  return (
    <form
      className="mt-3 flex flex-wrap items-center gap-2"
      onSubmit={e => {
        e.preventDefault()
        if (valid && !disabled) onSubmit(value)
      }}
    >
      <input
        aria-label={label}
        inputMode="numeric"
        value={text}
        disabled={disabled}
        onChange={e => setText(e.target.value)}
        className="w-36 rounded-lg border border-app-line-strong bg-app-bg px-3 py-2 text-lg text-app-text focus:border-app-warn focus:outline-none"
      />
      <button
        type="submit"
        disabled={!valid || disabled}
        className="rounded-lg border border-app-warn px-4 py-2 font-semibold text-app-warn hover:bg-app-sunk disabled:opacity-40"
      >
        {buttonText}
      </button>
    </form>
  )
}

// A row of answer buttons. Calls onPick(choice) with the chosen label.
export function ChoiceAnswer({ choices, onPick }) {
  return (
    <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Choices">
      {choices.map(c => (
        <button
          key={c}
          type="button"
          onClick={() => onPick(c)}
          className="rounded-lg border border-app-warn px-4 py-2 font-semibold text-app-warn hover:bg-app-sunk"
        >
          {c}
        </button>
      ))}
    </div>
  )
}

// A checked problem: hints on wrong answers, the worked answer after two misses.
export function Problem({ problem, onSolved, label = 'Your answer' }) {
  const [attempts, setAttempts] = useState([])
  const solved = attempts.includes(problem.answer)
  const misses = attempts.filter(a => a !== problem.answer)
  const last = attempts[attempts.length - 1]
  const showSolution = !solved && misses.length >= 2
  return (
    <div>
      <div className="text-lg leading-relaxed">{problem.question}</div>
      <NumberAnswer
        label={label}
        disabled={solved}
        onSubmit={v => {
          const next = [...attempts, v]
          setAttempts(next)
          if (v === problem.answer) onSolved?.()
        }}
      />
      {solved && <p className="mt-3 font-semibold text-app-ok">Yes! {problem.praise}</p>}
      {!solved && last !== undefined && (
        <p className="mt-3 text-app-error">Not quite. {problem.hint(last)}</p>
      )}
      {showSolution && (
        <div className="mt-3 rounded-lg border border-app-line-strong bg-app-bg p-3 text-app-text">
          <p className="font-semibold text-app-text">Here's one way to see it:</p>
          <p className="mt-1">{problem.solution}</p>
          <NextButton onClick={() => onSolved?.()}>Got it, continue</NextButton>
        </div>
      )}
    </div>
  )
}

export function MoveCard({ moveId }) {
  const move = MOVES[moveId]
  if (!move) return null
  return (
    <div className="rounded-xl border-2 border-app-warn bg-gradient-to-br from-app-accent-soft to-app-panel p-4">
      <p className="text-xs font-semibold uppercase tracking-widest text-app-warn">Move card</p>
      <p className="mt-1 text-xl font-bold text-app-warn">{move.name}</p>
      <p className="mt-1 text-app-text">{move.tip}</p>
    </div>
  )
}

// A − value + control. Buttons are labelled "fewer <label>" and "more <label>".
export function Stepper({ label, value, min = 1, max = 12, step = 1, onChange }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-app-muted">{label}</span>
      <button type="button" aria-label={`fewer ${label}`} disabled={value - step < min} onClick={() => onChange(value - step)} className="h-8 w-8 rounded-lg border border-app-line-strong font-bold hover:bg-app-accent-soft disabled:opacity-40">−</button>
      <strong className="w-8 text-center text-xl text-app-warn">{value}</strong>
      <button type="button" aria-label={`more ${label}`} disabled={value + step > max} onClick={() => onChange(value + step)} className="h-8 w-8 rounded-lg border border-app-line-strong font-bold hover:bg-app-accent-soft disabled:opacity-40">+</button>
    </div>
  )
}
