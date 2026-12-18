import { globSync, readFileSync } from 'node:fs'
import { parse } from 'acorn'
import { expect, it } from 'vitest'

// Most scripts run only now and then, so one that can't even start could go unnoticed for weeks.
it('every script can be read by Node', () => {
  const broken = globSync('scripts/**/*.mjs').flatMap((file) => {
    try {
      parse(readFileSync(file, 'utf8'), { ecmaVersion: 'latest', sourceType: 'module', allowHashBang: true, allowAwaitOutsideFunction: true })
      return []
    } catch (error) {
      return [`${file}: ${error.message}`]
    }
  })
  expect(broken).toEqual([])
})
