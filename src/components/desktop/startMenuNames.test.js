// @vitest-environment happy-dom
// Every entry in the Start menu has its own name: two entries called "Dynamic Programming Lab" (or a link
// repeating a lab) leave a learner guessing which one they want.
import { describe, expect, it } from 'vitest'
import { NAV_LINKS } from './StartMenu.jsx'
import { COURSES } from '../../courses/index.js'
import { LABS } from '../../labs/labRegistryLoader.js'
import { GAMES } from '../../games/registry.js'

describe('Start menu names', () => {
  it('no two courses, labs, games or links share a name', () => {
    const entries = [
      ...COURSES.map(c => ['course', c.key, c.label]),
      ...LABS.filter(l => !l.hidden).map(l => ['lab', l.key, l.label]),
      ...GAMES.map(g => ['game', g.key, g.label]),
      ...NAV_LINKS.map(n => ['link', n.id, n.label]),
    ]
    const byName = new Map()
    for (const [kind, key, label] of entries) {
      const name = String(label).trim().toLowerCase()
      byName.set(name, [...(byName.get(name) ?? []), `${kind} ${key}`])
    }
    const repeated = [...byName].filter(([, list]) => list.length > 1).map(([name, list]) => `${name}: ${list.join(', ')}`)
    expect(repeated).toEqual([])
  })
})
