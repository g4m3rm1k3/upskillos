import { expect, it } from 'vitest'
import { BLOCK_LIBRARY } from './blocks.ts'
import { normalizeProject } from './transpiler.ts'

it.each(BLOCK_LIBRARY)('loading a project completes a $type block', ({ type, category, defaults }) => {
  const { files } = normalizeProject({ files: [{ id: 'f', name: 'main', blocks: [{ type }] }] } as never)
  expect(files[0].blocks[0]).toMatchObject({ type, category, fields: defaults })
})
