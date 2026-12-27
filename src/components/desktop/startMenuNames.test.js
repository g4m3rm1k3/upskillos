// @vitest-environment happy-dom
// Every entry in the Start menu has its own name: two entries called "Dynamic Programming Lab" (or a link
// repeating a lab) leave a learner guessing which one they want.
import { describe, expect, it } from 'vitest'
import { ENTRIES } from '../../data/everything.js'

describe('Start menu names', () => {
  it('no two apps, tools, references, courses, projects, labs or games share a name', () => {
    const byName = new Map()
    for (const { id, label } of ENTRIES) {
      const name = String(label).trim().toLowerCase()
      byName.set(name, [...(byName.get(name) ?? []), id])
    }
    const repeated = [...byName].filter(([, list]) => list.length > 1).map(([name, list]) => `${name}: ${list.join(', ')}`)
    expect(repeated).toEqual([])
  })
})
