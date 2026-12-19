import { describe, expect, it } from 'vitest'
import { evaluateAnswer, resolveAnswer } from './quizGrading'

const options = ['Runs the program', 'Compiles main.cpp', 'Creates a file', 'Installs G++']

describe('resolveAnswer', () => {
  it('turns an option index into that option text', () => {
    expect(resolveAnswer({ type: 'choice', options, answer: 1 })).toBe('Compiles main.cpp')
    expect(resolveAnswer({ type: 'choice', options, answer: 0 })).toBe('Runs the program')
  })
  it('reads the older `correct` field the same way', () => {
    expect(resolveAnswer({ options, correct: 3 })).toBe('Installs G++')
  })
  it('keeps a text answer as it is', () => {
    expect(resolveAnswer({ type: 'choice', options, answer: 'Creates a file' })).toBe('Creates a file')
    expect(resolveAnswer({ type: 'input', answer: '2x' })).toBe('2x')
  })
  it('keeps a numeric answer to an input question as a number', () => {
    expect(resolveAnswer({ type: 'input', answer: 42 })).toBe('42')
  })
})

describe('evaluateAnswer', () => {
  it('accepts the option the index points at, and only that one', () => {
    const q = { type: 'choice', options, answer: 1 }
    const results = options.map(opt => evaluateAnswer(opt, resolveAnswer(q)))
    expect(results).toEqual([false, true, false, false])
  })
  it('accepts equivalent expressions and numbers', () => {
    expect(evaluateAnswer('2*x', 'x+x')).toBe(true)
    expect(evaluateAnswer('0.5', '1/2')).toBe(true)
    expect(evaluateAnswer('3', '4')).toBe(false)
  })
  it('accepts a more precise value that rounds to the stored decimal', () => {
    expect(evaluateAnswer('8.066', '8.07')).toBe(true)
    expect(evaluateAnswer('sqrt(0.196)', '0.44')).toBe(true)
    expect(evaluateAnswer('-29.41', '-29.4')).toBe(true)
  })
  it('rejects a value that rounds elsewhere, or is coarser than the stored one', () => {
    expect(evaluateAnswer('8.06', '8.07')).toBe(false)
    expect(evaluateAnswer('8.1', '8.07')).toBe(false)
    expect(evaluateAnswer('0.52', '0.5')).toBe(false)
  })
  it('keeps whole-number answers exact', () => {
    expect(evaluateAnswer('14.2', '14')).toBe(false)
    expect(evaluateAnswer('14.0', '14')).toBe(true)
  })
  it('rejects an empty answer', () => {
    expect(evaluateAnswer('  ', 'x')).toBe(false)
    expect(evaluateAnswer(null, 'x')).toBe(false)
  })
})
