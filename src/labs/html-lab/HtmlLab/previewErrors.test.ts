// The preview shows a script error above the page in plain words: the raw
// message alone ("Clicked is not defined") told a learner nothing about the
// usual cause, words typed without quotes.
import { describe, expect, it } from 'vitest'
import { explainError } from './LivePreview'

describe('explainError', () => {
  it('an undefined name suggests quotes', () => {
    const text = explainError('Uncaught ReferenceError: Clicked is not defined (line 2)')
    expect(text).toContain('“Clicked”')
    expect(text).toContain('"Clicked"')
  })
  it('a missing element says to check the target', () => {
    expect(explainError("Cannot set properties of null (setting 'textContent')")).toMatch(/isn't on the page/)
  })
  it('anything else is passed through', () => {
    expect(explainError('boom')).toBe('The script stopped: boom')
  })
})
