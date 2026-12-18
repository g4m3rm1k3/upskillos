import { expect, it } from 'vitest'
import { masteryGoals, selfChecks } from './selfChecks'

const LESSONS = Object.entries(import.meta.glob('/src/courses/*/[0-9]*/[0-9]*.js', { eager: true, import: 'default' }))
const FIELDS = ['misconceptions', 'debugging', 'transferPrompts', 'checkpoints']

// Not for the learner, or shown elsewhere on the page.
const NOT_SHOWN = new Set(['id', 'language', 'domain', 'type', 'label'])
const NOT_GOALS = new Set(['badge', 'prerequisites', 'enables', 'unlocks', 'nextSteps', 'connections'])

const textOf = check => [check.question, check.code, check.hint, ...check.choices, ...check.answer.map(part => part.text)].join('\n')

/** Texts in `item` that the learner would never see. */
function missing(item, shown, skipped) {
  if (typeof item === 'string') return shown.includes(item) ? [] : [item]
  return Object.entries(item)
    .filter(([key]) => !skipped.has(key))
    .flatMap(([key, value]) => [value].flat().filter(text => typeof text === 'string' && text && !shown.includes(text)).map(text => `${key}: ${text}`))
}

it('shows everything the lessons wrote', () => {
  const lost = []
  let count = 0
  for (const [file, lesson] of LESSONS) {
    const checks = selfChecks(lesson)
    count += checks.length
    expect(new Set(checks.map(check => check.id)).size, `${file} has two questions with one id`).toBe(checks.length)
    expect(checks.filter(check => check.kind !== 'idea' && !check.question && !check.code), file).toEqual([])

    const { goals, struggles } = masteryGoals(lesson)
    const shown = [...checks.map(textOf), ...goals].join('\n')
    for (const item of FIELDS.flatMap(field => lesson[field] ?? [])) {
      if (typeof item === 'string' ? !item.includes(' ') : 'label' in item) continue
      // Comments that give a bug away are left out of its code on purpose.
      const { buggyCode: _code, ...rest } = typeof item === 'string' ? { item } : item
      lost.push(...missing(rest, shown, NOT_SHOWN).map(text => `${file} ${text}`))
    }
    lost.push(...missing(lesson.mastery ?? {}, [...goals, ...struggles].join('\n'), NOT_GOALS).map(text => `${file} ${text}`))
  }
  expect(lost).toEqual([])
  expect(count).toBeGreaterThan(2000)
})

it('does not give a bug away in its code', () => {
  const [check] = selfChecks({ debugging: [{ buggyCode: 'a = 1  # start\nb = a + a  # BUG here', issue: 'It adds.', fix: 'b = a * a' }] })
  expect(check.code).toBe('a = 1  # start\nb = a + a')
  expect(check.question).toBe('')
  expect(check.answer).toEqual([
    { label: 'Why it happens', text: 'It adds.' },
    { label: 'The fix', text: 'b = a * a', isCode: true },
  ])
})

it('does not put the mistake in the question when the situation is described', () => {
  const [described, only] = selfChecks({ debugging: [{ scenario: 'She gets 13.5 m.', error: 'Used degrees.', fix: 'Use radians.' }, { error: 'He gets 6000 N.', fix: 'Convert to metres.' }] })
  expect(described.question).toBe('She gets 13.5 m.')
  expect(described.answer[0]).toEqual({ label: 'Why it happens', text: 'Used degrees.' })
  expect(only.question).toBe('He gets 6000 N.')
})
