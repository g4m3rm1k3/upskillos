import { describe, expect, it } from 'vitest'
import { GONE_AFTER_MS, heardFrom, lovelaceHost, mentions, openLessons, stillHere, type People } from './chatPresence'

const nobody: People = new Map()
const key = (letter: string) => letter.repeat(64)

describe('who is in the chat', () => {
  it('lists people with and without a lesson open', () => {
    let people = heardFrom(nobody, key('a'), { username: 'Ann', lessonId: 'limits', title: 'Limits' }, 0)
    people = heardFrom(people, key('b'), { username: 'Bo', lessonId: null }, 0)
    expect([...people.values()].map(p => p.username)).toEqual(['Ann', 'Bo'])
  })

  it('keeps someone who closes their lesson, and follows a new name', () => {
    let people = heardFrom(nobody, key('a'), { username: 'Ann', lessonId: 'limits', title: 'Limits' }, 0)
    people = heardFrom(people, key('a'), { username: 'Annie', lessonId: null }, 1)
    expect([...people.values()]).toMatchObject([{ username: 'Annie', lessonId: null, lessonTitle: null }])
  })

  it('ignores an announcement without a usable name', () => {
    expect(heardFrom(nobody, key('a'), { username: '  ' }, 0).size).toBe(0)
    expect(heardFrom(nobody, key('a'), { username: { bad: true } }, 0).size).toBe(0)
  })

  it('drops people who have gone quiet', () => {
    let people = heardFrom(nobody, key('a'), { username: 'Ann' }, 0)
    people = heardFrom(people, key('b'), { username: 'Bo' }, GONE_AFTER_MS)
    expect([...stillHere(people, GONE_AFTER_MS).values()].map(p => p.username)).toEqual(['Bo'])
  })

  it('groups names by lesson, including mine', () => {
    const people = heardFrom(nobody, key('a'), { username: 'Ann', lessonId: 'limits', title: 'Limits' }, 0)
    expect(openLessons(people, { id: 'limits', title: 'Limits' }).get('limits')).toEqual({ title: 'Limits', users: ['You', 'Ann'] })
  })
})

it('every browser picks the same Lovelace host', () => {
  const seenByA = heardFrom(nobody, key('b'), { username: 'Bo', score: 50 }, 0)
  const seenByB = heardFrom(nobody, key('a'), { username: 'Ann', score: 50 }, 0)
  expect(lovelaceHost(seenByA, key('a'), 50)).toBe(key('a'))
  expect(lovelaceHost(seenByB, key('b'), 50)).toBe(key('a'))
  expect(lovelaceHost(seenByB, key('b'), 58)).toBe(key('b'))
})

describe('mentions', () => {
  it.each([
    ['hi @PrimeEuler', 'PrimeEuler', true],
    ['@primeeuler, look', 'PrimeEuler', true],
    ['thanks @Mary Ann!', 'Mary Ann', true],
    ['@José?', 'José', true],
    ['@C++ fan', 'C++', true],
    ['@Anna', 'Ann', false],
    ['mail me at x@Ann', 'Ann', false],
    ['Ann said so', 'Ann', false],
  ])('%s → %s: %s', (message, name, expected) => {
    expect(mentions(message, name)).toBe(expected)
  })
})
