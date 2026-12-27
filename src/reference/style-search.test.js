// People search for a look, a symptom or the proper name. Each should land on the right topic.
import { expect, it } from 'vitest'
import { PAGES } from './style-a-page-data.js'
import { searchLibrary } from './style-search.js'

const LIBRARY = PAGES
const first = query => searchLibrary(LIBRARY, query)[0]

it.each([
  ["why won't it center vertically?", 'centered-card', 'height'], ['why won\u2019t it center vertically', 'centered-card', 'height'],
  ['put it in the middle', 'centered-card', 'center'], ['rounded corners', 'centered-card', 'radius'], ['CTA', 'centered-card', 'button'],
  ['cards in a row', 'dashboard', 'columns'], ['minimize a card', 'dashboard', 'add-button'], ['event listener', 'dashboard', 'click'],
  ['only first button works', 'dashboard', 'every-card'], ['querySelector', 'dashboard', 'find'], ['ternary', 'dashboard', 'words'],
])('finds the step for "%s"', (query, page, topic) => {
  expect([first(query)?.entry.id, first(query)?.topic]).toEqual([page, topic])
})

it.each([
  ['hamburger', 'menu'], ['three lines menu', 'menu'], ['hide menu on phone', 'menu'], ['popup', 'dialog'], ['modal', 'dialog'],
  ['drag and drop cards', 'board'], ['kanban', 'board'], ['dark mode', 'theme'], ['side menu', 'sidebar'], ['stay at the top', 'sidebar'],
  ['big headline', 'hero'], ['sign in', 'form'], ['login', 'form'], ['red error', 'form'], ['get data', 'api'], ['fetch', 'api'],
  ['dropdown', 'table'], ["why won't it scroll", 'sidebar'],
])('finds the page for "%s"', (query, page) => {
  expect(first(query)?.entry.id).toBe(page)
})

it('says nothing rather than guess', () => {
  for (const query of ['zebra', 'the', '']) expect(searchLibrary(LIBRARY, query)).toEqual([])
})
