import { describe, it, expect } from 'vitest'
import { runJSInline } from './inlineRunner.js'

describe('runJSInline', () => {
  it('runs plain synchronous code as before', async () => {
    const { output, error } = await runJSInline('console.log(1 + 2)')
    expect(error).toBeNull()
    expect(output).toBe('3')
  })

  it('REGRESSION: supports top-level await (test harnesses append `await fn(...)` for async challenges)', async () => {
    const code = `
async function loadThing() { return { ok: true } }
const result = await loadThing()
console.log(result.ok)
`
    const { output, error } = await runJSInline(code)
    expect(error).toBeNull()
    expect(output).toBe('true')
  })

  it('propagates a rejected top-level await as an error, not a silent hang', async () => {
    const code = `
async function failing() { throw new Error('boom') }
await failing()
`
    const { error } = await runJSInline(code)
    expect(error).toContain('boom')
  })

  it('still captures an explicit top-level return value the way the old synchronous version did', async () => {
    const { output } = await runJSInline('return 42')
    expect(output).toBe('42')
  })
})

describe('runJSInline prints what a console would', () => {
  it('prints undefined, NaN and arrays like Node', async () => {
    const { output } = await runJSInline('console.log(undefined); console.log(0/0); console.log([1, 2, 3])')
    expect(output).toBe('undefined\nNaN\n[ 1, 2, 3 ]')
  })

  it('waits for an async function that is called without await', async () => {
    const { output } = await runJSInline('async function main() { const x = await Promise.resolve(30); console.log(`Total: ${x}`) }\nmain()')
    expect(output).toBe('Total: 30')
  })

  it('waits for timers and intervals, in order', async () => {
    const { output } = await runJSInline(`
setTimeout(() => console.log('second'), 300)
setTimeout(() => console.log('first'), 5)
let n = 0
const id = setInterval(() => { n++; if (n === 3) { clearInterval(id); console.log('ticked 3') } }, 5)`)
    expect(output).toBe('first\nticked 3\nsecond')
  })
})
