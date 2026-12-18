import { expect, it } from 'vitest'
import { holePositions, programWords, wrongHoles } from './errorAccumulation.js'

it('drills the same three holes in both modes when nothing is mistyped', () => {
  expect(holePositions('G90', programWords('G90', 0, 0))).toEqual([10, 20, 30])
  expect(holePositions('G91', programWords('G91', 0, 0))).toEqual([10, 20, 30])
})

it('moves one hole in G90, and every hole from the mistake on in G91', () => {
  expect(holePositions('G90', programWords('G90', 1, -0.1))).toEqual([10, 19.9, 30])
  expect(holePositions('G91', programWords('G91', 1, -0.1))).toEqual([10, 19.9, 29.9])
  expect([0, 1, 2].map(line => wrongHoles('G90', line, 2))).toEqual([1, 1, 1])
  expect([0, 1, 2].map(line => wrongHoles('G91', line, 2))).toEqual([3, 2, 1])
})
