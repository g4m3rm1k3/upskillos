import { expect, it } from 'vitest'
import { splitLeadIn } from './splitLeadIn.js'

it.each([
  ['**Absolute (G90)**: In absolute mode, X is a place.', 'Absolute (G90)', 'In absolute mode, X is a place.'],
  ['**Solution**: work in log space.', 'Solution', 'Work in log space.'],
  ['**Dev Container** — full toolkit.', 'Dev Container', 'Full toolkit.'],
  ['**What is a sequence?** A sequence is a list.', 'What is a sequence?', 'A sequence is a list.'],
  ['**Roadmap.** By the end you can read one.', 'Roadmap.', 'By the end you can read one.'],
  ['**When to use each**\n\n- one\n- two', 'When to use each', '- one\n- two'],
  ['**The result**', 'The result', ''],
])('reads the opening of %j as a heading', (text, heading, body) => {
  expect(splitLeadIn(text)).toEqual({ heading, body })
})

it.each([
  '**G90** is the default mode.',
  '**Cursor** (cursor.com) is an editor.',
  '**Variance** $E[(X-\\mu)^2]$ measures spread.',
  '**and**, **or** and **not** combine conditions.',
  'No bold words here.',
])('leaves %j whole', text => {
  expect(splitLeadIn(text)).toBeNull()
})

it('leaves code and symbols at the start of the text alone', () => {
  expect(splitLeadIn('**Tip**: `npm test` runs it.').body).toBe('`npm test` runs it.')
  expect(splitLeadIn('**Rule**: x = 3').body).toBe('x = 3')
})
