import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { expect, it } from 'vitest'

// An import without an extension, such as './blocks', finds blocks.js before blocks.ts when Vite
// runs it, and blocks.ts first when TypeScript checks it. With both files present, the app runs one
// and the checker approves the other, so a module has exactly one file.
it('has no two source files that differ only in .js, .jsx, .ts or .tsx', () => {
  const listed = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', 'src'], { encoding: 'utf8', maxBuffer: 1 << 26 })
  const modules = listed.split('\0')
    .filter(file => /\.(jsx?|tsx?)$/.test(file) && !/\.(test|d)\.\w+$/.test(file) && existsSync(file))
    .map(file => file.replace(/\.\w+$/, ''))

  expect(modules.filter((name, i) => modules.indexOf(name) !== i)).toEqual([])
})
