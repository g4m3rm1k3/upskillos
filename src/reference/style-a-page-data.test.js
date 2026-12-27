// The step-by-step pages: every step is made of single changes that can be added and taken out alone.
import { describe, expect, it } from 'vitest'
import { PAGES, addChange, baseAfterTyping, brokenCode, changeStates, codeAt, isIn, newLines, removeChange, shown } from './style-a-page-data.js'

describe.each(PAGES)('$title', page => {
  const each = run => page.steps.forEach((step, i) => step.changes.forEach((change, c) => run(step, i, change, c, `${step.id} ${c + 1}`)))

  it('says what every change means and what to look for, and names every step', () => {
    each((step, i, change, c, label) => expect(change.says && change.see, label).toBeTruthy())
    for (const step of page.steps) for (const field of ['want', 'term', 'why', 'tweak', 'keywords']) expect(step[field], `${step.id} ${field}`).toBeTruthy()
    expect(new Set(page.steps.map(s => s.id)).size).toBe(page.steps.length)
  })

  it('makes one change to the code each time, and sees that it is there', () => {
    each((step, i, change, c, label) => {
      const before = c ? codeAt(page, i, c - 1) : codeAt(page, i - 1)
      const after = codeAt(page, i, c)
      expect(['html', 'css', 'js'].filter(file => before[file] !== after[file]), label).toHaveLength(1)
      expect(isIn(change, before), label).toBe(false)
      expect(isIn(change, after), label).toBe(true)
      expect(addChange(page, i, c, before), label).toEqual(after)
      expect(removeChange(page, i, c, after), label).toEqual(before)
      expect(shown(page, i, c).code, label).toBeTruthy()
    })
  })

  it('has every change of a step in, or rewritten by a later one, when the step is finished', () => {
    page.steps.forEach((step, i) => expect(changeStates(step, codeAt(page, i)), step.id).not.toContain('out'))
  })

  it('breaks something that is really there', () => {
    page.steps.forEach((step, i) => {
      expect(codeAt(page, i)[step.breakIt.file], step.id).toContain(step.breakIt.find)
      expect(brokenCode(page, i), step.id).not.toEqual(codeAt(page, i))
    })
  })

  it('links parts to steps that exist', () => {
    const ids = page.steps.map(s => s.id)
    for (const part of page.parts) expect(part.steps.filter(id => !ids.includes(id)), part.name).toEqual([])
  })

  it('can turn what every change added green', () => {
    each((step, i, change, c, label) => {
      const file = change.css ? 'css' : change.file
      const before = (c ? codeAt(page, i, c - 1) : codeAt(page, i - 1))[file]
      const after = codeAt(page, i, c)[file]
      expect(newLines(before, after).length, label).toBeGreaterThan(0)
    })
  })
})

it('takes one line out and leaves the rest, in code the reader typed their own way', () => {
  const page = PAGES[0]
  const base = page.steps.findIndex(step => step.id === 'base')
  const typed = { html: '', css: 'body{\n  font-family:system-ui, sans-serif;\n  color: #1e293b;\n  background: #dbe4ee;\n}', js: '' }
  expect(changeStates(page.steps[base], typed)).toEqual(['in', 'in', 'in'])
  const without = removeChange(page, base, 1, typed)
  expect(changeStates(page.steps[base], without)).toEqual(['in', 'out', 'in'])
  expect(without.css).toContain('font-family:system-ui')
})

it('marks only new lines, not ones that moved into a loop', () => {
  expect(newLines('a {\n  x\n}', 'a {\n  x\n}\n\nb {\n  y\n}')).toEqual([5, 6, 7])
  expect(newLines('one\ntwo', 'for {\n  one\n  two\n}')).toEqual([1, 4])
  expect(newLines('one\ntwo', 'one')).toEqual([])
})

it('keeps a rule green while it is typed, and starts again somewhere else', () => {
  const files = css => ({ html: '', css, js: '' })
  const before = files('a {\n}\n\nz {\n}')
  const typing = files('a {\n  x\n}\n\nz {\n}')
  const mark = { base: baseAfterTyping(null, before, typing.css, 'css'), typed: true }
  expect(mark.base).toBe(before)
  expect(baseAfterTyping(mark, typing, 'a {\n  x\n  y\n}\n\nz {\n}', 'css')).toBe(before)
  expect(baseAfterTyping(mark, typing, 'a {\n  x\n}\n\nz {\n  y\n}', 'css')).toBe(typing)
  expect(baseAfterTyping({ base: before }, typing, 'a {\n  x2\n}\n\nz {\n}', 'css')).toBe(typing) // the button's line is finished
})
