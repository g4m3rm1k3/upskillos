// @vitest-environment jsdom
import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { parseHints, parseCheck, HintLadder, QuickCheck } from './LessonBlocks'

const CHECK = `What does \`len("hi")\` return?
- [ ] "hi" :: len counts characters, it doesn't return them.
- [x] 2 :: Two characters.
- [ ] 3 :: There is no hidden end character
  in a Python string.`

describe('parsing', () => {
  it('splits hints on --- lines', () => {
    expect(parseHints('First\n---\nSecond\n\n---\n')).toEqual(['First', 'Second'])
  })

  it('reads a check: question, options, the right one, reasons (with continuation lines)', () => {
    const c = parseCheck(CHECK)!
    expect(c.question).toBe('What does `len("hi")` return?')
    expect(c.options.map(o => [o.text, o.correct])).toEqual([['"hi"', false], ['2', true], ['3', false]])
    expect(c.options[2].why).toBe('There is no hidden end character in a Python string.')
  })

  it('refuses a check with no right answer or fewer than two options', () => {
    expect(parseCheck('Q?\n- [ ] a\n- [ ] b')).toBeNull()
    expect(parseCheck('Q?\n- [x] a')).toBeNull()
  })
})

describe('the blocks', () => {
  it('shows hints one at a time', () => {
    render(<HintLadder text={'Look at the loop.\n---\nIt returns early.'} />)
    expect(screen.queryByText('Look at the loop.')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Show hint 1 of 2' }))
    expect(screen.getByText('Look at the loop.')).toBeTruthy()
    expect(screen.queryByText('It returns early.')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Show hint 2' }))
    expect(screen.getByText('It returns early.')).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('explains a wrong pick, lets the learner retry, and locks after the right one', () => {
    render(<QuickCheck text={CHECK} />)
    fireEvent.click(screen.getByRole('radio', { name: /3/ }))
    expect(screen.getByText(/Not quite/)).toBeTruthy()
    expect(screen.getByText(/no hidden end character/)).toBeTruthy()
    fireEvent.click(screen.getByRole('radio', { name: /2/ }))
    expect(screen.getByText(/Right\./)).toBeTruthy()
    expect((screen.getByRole('radio', { name: /"hi"/ }) as HTMLButtonElement).disabled).toBe(true)
  })
})
