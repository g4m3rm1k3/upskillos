// @vitest-environment happy-dom
// The quick lookup: complete, found by symbol or by question, and linked from the lines that need it.
import { expect, it } from 'vitest'
import { PAGES, shown } from './style-a-page-data.js'
import { TIPS, findTips, tipsFor } from './style-tips.js'

const found = query => findTips(query).flatMap(group => group.tips.map(tip => tip.id))

it('gives every tip a question, a name, code and a sentence', () => {
  expect(new Set(TIPS.map(tip => tip.id)).size).toBe(TIPS.length)
  for (const tip of TIPS) expect(tip.ask && tip.name && tip.code && tip.text, tip.id).toBeTruthy()
})

it.each([[':after', 'after'], ['remove class all', 'js-select-one'], ['array', 'js-all'], ['?.', 'js-select-short'], ['nth', 'sel-nth'], ['parent', 'sel-has'], ['which clicked', 'js-which']])('finds "%s"', (query, id) => {
  expect(found(query)).toContain(id)
})

it('links lines of the pages to tips, and every link is used somewhere', () => {
  const lines = PAGES.flatMap(page => page.steps.flatMap((step, i) => step.changes.map((_, c) => shown(page, i, c).code)))
  const used = new Set(lines.flatMap(line => tipsFor(line).map(tip => tip.id)))
  expect(TIPS.filter(tip => tip.uses && !used.has(tip.id)).map(tip => tip.id)).toEqual([])
})

it('selects one card at a time, both ways', () => {
  for (const id of ['js-select-one', 'js-select-short']) {
    document.body.innerHTML = '<i class="card"></i><i class="card"></i><i class="card"></i>'
    const cards = document.querySelectorAll('.card')
    const { code } = TIPS.find(tip => tip.id === id)
    const run = id === 'js-select-one' ? (new Function('cards', code)(cards), card => card.click()) : card => new Function('card', code)(card)
    for (const card of [cards[0], cards[2], cards[2]]) {
      run(card)
      expect([...document.querySelectorAll('.selected')], id).toEqual([card])
    }
  }
})
