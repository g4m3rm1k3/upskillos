// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import ModellingLab from './index.jsx'
import { temperature as lesson } from './lessons/temperature.js'
import { GLOSSARY } from './lessons/temperatureGlossary.js'
import { mark } from './lessons/temperatureProblems.js'
import { answered, dueItems, ITEMS, lookBack } from './review.js'
import { readProgress, saveProgress } from './progress.js'

const DAY = 86400000
const blank = { at: null, practice: {}, set: {}, test: {}, missed: [], review: {}, typed: {} }
const place = (id) => lesson.steps.findIndex(step => step.id === id)
const practised = (...ids) => Object.fromEntries(lesson.steps.filter(s => ids.includes(s.id)).flatMap(s => s.problems.map(k => [k, true])))

describe('the glossary', () => {
  it('uses no word from a later step, and has a word for every step', () => {
    for (const entry of GLOSSARY) {
      const later = lesson.steps.slice(place(entry.step) + 1).flatMap(s => s.words)
      expect([entry.id, later.filter(word => JSON.stringify(entry).toLowerCase().includes(word.toLowerCase()))]).toEqual([entry.id, []])
    }
    expect(new Set(GLOSSARY.map(entry => entry.step))).toEqual(new Set(lesson.steps.map(step => step.id)))
    expect(new Set(ITEMS.map(item => item.key)).size).toBe(ITEMS.length)
  })

  it('takes every way of writing an answer that a card lists', () => {
    for (const { cards } of GLOSSARY) for (const card of cards) for (const text of card.accept ?? [String(card.answer)]) {
      expect([text, mark(card, `${text} `).right]).toEqual([text, true])
      if (card.accept) expect([text, mark(card, `The ${text.toUpperCase()}.`).right]).toEqual([text, true])
    }
  })
})

describe('what comes back, and when', () => {
  it('waits 1, 3, 7, 21 and 60 days, and starts again after a miss', () => {
    let review = {}, now = 0
    for (const days of [1, 3, 7, 21, 60]) { review = answered(review, 'x', true, now); expect(review.x.due - now).toBe(days * DAY); now = review.x.due }
    expect(answered(review, 'x', false, now).x).toEqual({ box: 1, due: now + 600000 })
  })

  it('does not count an answer given before it is due', () => {
    const review = answered({}, 'x', true, 0)
    expect(answered(review, 'x', true, DAY / 2)).toBe(review)
  })

  it('only reviews steps that were practised', () => {
    expect(dueItems(lesson.steps, blank)).toEqual([])
    expect(new Set(dueItems(lesson.steps, { ...blank, practice: practised('feel', 'scale') }).map(i => i.step))).toEqual(new Set(['feel', 'scale']))
  })

  it('looks back only at earlier steps, and at what is due before what is not', () => {
    expect(lookBack(lesson.steps, 0, blank)).toEqual([])
    lesson.steps.slice(1).forEach((_, i) => {
      const items = lookBack(lesson.steps, i + 1, blank)
      expect(items).toHaveLength(3)
      expect(items.every(item => place(item.step) <= i)).toBe(true)
    })
    const review = Object.fromEntries(ITEMS.filter(i => i.key !== 'card:kpa/air').map(i => [i.key, { box: 1, due: Date.now() + DAY }]))
    expect(lookBack(lesson.steps, 8, { ...blank, review })[0].key).toBe('card:kpa/air')
  })
})

describe('on the page', () => {
  beforeEach(() => localStorage.clear())
  afterEach(cleanup)
  const open = (progress) => { saveProgress('temperature', { ...blank, ...progress }); render(<ModellingLab />) }
  const type = (text) => { fireEvent.change(screen.getByRole('textbox'), { target: { value: text } }); fireEvent.click(screen.getByRole('button', { name: 'Check' })) }
  // Everything known and not due, except one card.
  const only = (key) => ({ at: 'review', practice: practised(...lesson.steps.map(s => s.id)), review: Object.fromEntries(ITEMS.filter(i => i.key !== key).map(i => [i.key, { box: 2, due: Date.now() + 2 * DAY }])) })

  it('remembers an answer given from memory', () => {
    open(only('card:kpa/measures'))
    type('Pressure')
    expect(screen.getByText('Right, from memory.')).toBeTruthy()
    expect(readProgress('temperature').review['card:kpa/measures'].box).toBe(1)
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }))
    expect(screen.getByText(/Done for now/)).toBeTruthy()
  })

  it('opens the glossary at the word you forgot, and brings that card round again', () => {
    open(only('card:kpa/measures'))
    fireEvent.click(screen.getByRole('button', { name: /look it up/ }))
    const panel = screen.getByRole('complementary', { name: 'Glossary' })
    expect(panel.querySelector('.on').textContent).toContain('kilopascal')
    type('pressure')
    expect(screen.getByText(/You looked it up/)).toBeTruthy()
    expect(readProgress('temperature').review['card:kpa/measures'].due).toBeLessThan(Date.now() + DAY / 2)
    fireEvent.click(screen.getByRole('button', { name: 'Next question' }))
    expect(screen.getByText('Question 2 of 2')).toBeTruthy()
  })

  it('finds a word, and puts the glossary away during the test', () => {
    open({ at: 'test' })
    fireEvent.click(screen.getByRole('button', { name: /Glossary/ }))
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'kpa' } })
    expect(within(screen.getByRole('complementary')).getAllByRole('heading', { level: 3 }).map(h => h.textContent)).toEqual(['kPa (kilopascal)'])
    fireEvent.click(screen.getByRole('button', { name: 'Start the test' }))
    expect(screen.queryByRole('complementary')).toBeNull()
    expect(screen.queryByRole('button', { name: /Glossary/ })).toBeNull()
  })
})
