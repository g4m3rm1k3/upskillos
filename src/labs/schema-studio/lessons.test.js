// Each section's lessons are real sprints of the Database Design Lab, under their current titles,
// and every section that has a lesson is a section of the document.
import { describe, expect, it } from 'vitest'
import { SECTION_LESSONS, lessonLink, documentLink } from './lessons.js'
import { GUIDED_SPRINTS } from '../database-lab/curriculum/guided/index.js'
import { SECTIONS } from './docs.js'

describe('Schema Studio lessons', () => {
  it('names each sprint by its number and current title', () => {
    for (const [sec, lessons] of Object.entries(SECTION_LESSONS)) {
      for (const { sprint, title } of lessons) {
        const found = GUIDED_SPRINTS.find(s => s.number === sprint)
        expect(found, `sprint ${sprint} for ${sec}`).toBeTruthy()
        expect(found.title).toBe(title)
      }
    }
  })
  it('links only sections the document has', () => {
    for (const sec of Object.keys(SECTION_LESSONS)) expect(SECTIONS.some(s => s.id === sec), sec).toBe(true)
  })
  it('round-trips the section through the links', () => {
    expect(new URLSearchParams(lessonLink(9, '1.2')).get('sec')).toBe('1.2')
    expect(new URLSearchParams(documentLink('3.5')).get('view')).toBe('docs')
  })
})
