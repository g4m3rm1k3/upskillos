import { describe, expect, it } from 'vitest'
import { isAdvice, toSpiralItems } from './spiralItems'
import type { RawSpiralItem } from './spiralItems'
import { findLessonById } from '../../courses/lessonLookup'
import LESSON_IDS from '../../data/lessonIds.json'

const lessonModules = import.meta.glob('../../courses/*/[0-9]*/[0-9]*.js')
const [knownKey, knownId] = Object.entries(LESSON_IDS).find(([, id], _, all) => all.filter(([, other]) => other === id).length === 1)!

describe('toSpiralItems', () => {
  it('shows a plain sentence as a note, with no title', () => {
    expect(toSpiralItems(['Read the first error first.'])).toEqual([{ note: 'Read the first error first.' }])
  })

  it('links a bare lesson id to that lesson', () => {
    expect(toSpiralItems([knownId])).toEqual([{ title: findLessonById(knownId)!.title, href: `/chapter/${knownKey}` }])
  })

  it('keeps the author\'s label and note, and adds the link', () => {
    expect(toSpiralItems([{ lessonId: knownId, label: 'Mine', note: 'Because' }])).toEqual([{ title: 'Mine', note: 'Because', href: `/chapter/${knownKey}` }])
  })

  it('reads the older field names', () => {
    expect(toSpiralItems([{ topic: 'Algebra', where: 'Chapter 1', why: 'Substitution' }])).toEqual([{ title: 'Algebra (Chapter 1)', note: 'Substitution', href: undefined }])
    expect(toSpiralItems([{ id: knownId, reason: 'Reason' }])[0]).toMatchObject({ note: 'Reason', href: `/chapter/${knownKey}` })
    expect(toSpiralItems([{ id: knownId, preview: 'Preview' }])[0].note).toBe('Preview')
  })

  it('does not link to a lesson that does not exist, and drops empty entries', () => {
    expect(toSpiralItems([{ lessonId: 'no-such-lesson', label: 'Later' }])).toEqual([{ title: 'Later', note: undefined, href: undefined }])
    expect(toSpiralItems([{ lessonId: 'no-such-lesson' }, '', {}])).toEqual([])
    expect(toSpiralItems(undefined)).toEqual([])
  })

  it('tells advice from topics', () => {
    expect(isAdvice(toSpiralItems(['Try again.']))).toBe(true)
    expect(isAdvice(toSpiralItems([{ label: 'Limits' }]))).toBe(false)
  })
})

describe('findLessonById', () => {
  it('uses the course to choose between lessons that share an id', () => {
    const keys = Object.entries(LESSON_IDS)
    const shared = keys.find(([key, id]) => keys.some(([other, otherId]) => otherId === id && other !== key))
    if (!shared) return
    const [key, id] = shared
    expect(findLessonById(id)).toBeNull()
    expect(findLessonById(id, key.replace(/-\d+\/.*$/, ''))?.href).toBe(`/chapter/${key}`)
  })
})

// Every entry in every lesson must come out as something a learner can read.
describe('spiral entries in src/courses', () => {
  it('has no entry that would be dropped or drawn blank', async () => {
    const blank: string[] = []
    for (const [path, load] of Object.entries(lessonModules)) {
      const lesson = ((await load()) as { default?: { spiral?: Record<string, RawSpiralItem[]> } }).default
      for (const field of ['recoveryPoints', 'futureLinks']) {
        for (const entry of lesson?.spiral?.[field] ?? []) {
          if (!toSpiralItems([entry]).length) blank.push(`${path} ${field}: ${JSON.stringify(entry)}`)
        }
      }
    }
    expect(blank).toEqual([])
  }, 180_000)
})
