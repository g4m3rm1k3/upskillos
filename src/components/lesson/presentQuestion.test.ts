import { describe, expect, it } from 'vitest'
import { orderOptions, presentQuestion } from './presentQuestion'

const options = ['right', 'wrong one', 'wrong two', 'wrong three']

describe('orderOptions', () => {
  it('keeps every option, in the same order on every visit', () => {
    const order = orderOptions(options, 'What is 2 + 2?')
    expect([...order].sort()).toEqual([...options].sort())
    expect(orderOptions(options, 'What is 2 + 2?')).toEqual(order)
  })
  it('puts the right answer in each place about equally often', () => {
    const places = [0, 0, 0, 0]
    for (let i = 0; i < 4000; i++) places[orderOptions(options, `Question ${i}`).indexOf('right')]++
    for (const times of places) expect(times).toBeGreaterThan(850)
  })
  it('keeps "All of them" and the like at the end', () => {
    for (const last of ['All of them', 'None of the above', 'Neither', 'Both']) {
      for (let i = 0; i < 20; i++) expect(orderOptions([last, 'one', 'two'], `Question ${i}`).at(-1)).toBe(last)
    }
  })
  it('moves nothing when an option names another by its letter', () => {
    const named = ['one', 'two', 'three', 'Both A and C']
    for (let i = 0; i < 20; i++) expect(orderOptions(named, `Question ${i}`)).toBe(named)
  })
})

describe('presentQuestion', () => {
  it('reads both the current and the older field names', () => {
    expect(presentQuestion({ text: 'Q', options, answer: 'right', hint: 'Think.' }))
      .toMatchObject({ type: 'choice', text: 'Q', answer: 'right', hints: ['Think.'] })
    expect(presentQuestion({ question: 'Q', options, correct: 0 })).toMatchObject({ text: 'Q', answer: 'right', hints: [] })
  })
  it('never offers the explanation as a hint', () => {
    expect(presentQuestion({ text: 'Q', options, answer: 0, explanation: 'Because.' }))
      .toMatchObject({ hints: [], explanation: 'Because.' })
  })
  it('explains with the last hint when there is no explanation', () => {
    expect(presentQuestion({ text: 'Q', options, answer: 0, hints: ['a', 'b'] }).explanation).toBe('b')
    expect(presentQuestion({ text: 'Q', options, answer: 0 }).explanation).toBeNull()
  })
})
