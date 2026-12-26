import { expect, it } from 'vitest'
import { reflow } from './reflow.js'

it('joins a sentence that was cut to fit a narrow column', () => {
  expect(reflow('An array is a contiguous block of memory.\nEvery element sits at a fixed place.\n\nThat is why.'))
    .toBe('An array is a contiguous block of memory. Every element sits at a fixed place.\n\nThat is why.')
})

it('leaves code, diagrams, lists and columns as they are', () => {
  for (const text of [
    'The loop looks like this, in full detail:\n  cur = head\n  while cur:\n      cur = cur.next',
    '- Most appends: there is room, O(1) each\n- Now and then: a resize, an O(n) copy',
    'Best case:  target is at index 0      → O(1)\nWorst case: target at end or absent   → O(n)',
    'Total cost for n appends: O(n) in all\nAmortized per append: O(1)',
  ]) expect(reflow(text)).toBe(text)
})
