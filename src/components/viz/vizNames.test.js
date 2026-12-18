import { expect, it } from 'vitest'

const FILES = Object.keys(import.meta.glob('/src/courses/*/viz/*.{jsx,js}'))

it('has one file for each visualization name', () => {
  // A lesson names a visualization by its file name alone, so a second file with that name can never load.
  const byName = Object.groupBy(FILES, file => file.split('/').pop().replace(/\.jsx?$/, ''))
  expect(Object.values(byName).filter(files => files.length > 1)).toEqual([])
})
