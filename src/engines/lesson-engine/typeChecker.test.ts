import { describe, expect, it } from 'vitest'
import { gradeTypes, splitTypeTests, typeCheck } from './typeChecker'

describe('typeCheck (strict TypeScript)', () => {
  it('passes well-typed code', async () => {
    expect(await typeCheck('function add(a: number, b: number): number { return a + b }\nadd(1, 2)')).toEqual([])
  }, 60_000)

  it('reports parameters with no type (implicit any) and the line they are on', async () => {
    const problems = await typeCheck('const x = 1\nfunction describe(name, level) { return name }')
    expect(problems.map(p => p.line)).toEqual([2, 2])
    expect(problems[0].message).toMatch(/implicitly has an 'any' type/)
  })

  it('treats the code as a module, so names like name and open are free to use', async () => {
    expect(await typeCheck('const name = "Ada"\nconst open = true\nconst close = (n: number) => n')).toEqual([])
  })

  it('reports a function that does not return on every path', async () => {
    const problems = await typeCheck('function f(x: number): string {\n  // TODO\n}')
    expect(problems).toHaveLength(1)
    expect(problems[0].message).toMatch(/must return a value/)
  })

  it('knows the standard library and the DOM', async () => {
    expect(await typeCheck('const n: number = [1, 2].map(x => x * 2).reduce((a, b) => a + b, 0)\nconst t: string = document.title\nconst m = new Map<string, number>()')).toEqual([])
  })
})

describe('gradeTypes', () => {
  const formatId = 'function formatId(id: string | number): string { return typeof id === "string" ? `str:${id}` : `num:${id}` }'

  it('passes a rejects: line the types rule out, and fails one they allow', async () => {
    const strict = await gradeTypes(formatId, ['formatId(true)'])
    expect(strict.map(r => r.passed)).toEqual([true, true])
    const loose = await gradeTypes(formatId.replace('string | number', 'any'), ['formatId(true)'])
    expect(loose[1]).toMatchObject({ label: 'TypeScript rejects formatId(true)', passed: false })
  })

  it('does not count a name the code never defines as a rejection', async () => {
    const [, r] = await gradeTypes(formatId, ['formatID(true)'])
    expect(r.passed).toBe(false)
    expect(r.detail).toMatch(/doesn't define: Cannot find name 'formatID'/)
  })

  it('checks accepts: lines compile against the code', async () => {
    const book = 'interface Book { title: string; pages: number; isbn?: string }'
    const [, ok] = await gradeTypes(book, [], ['const b: Book = { title: "T", pages: 1 }'])
    expect(ok).toMatchObject({ label: 'TypeScript accepts const b: Book = { title: "T", pages: 1 }', passed: true })
    const [, bad] = await gradeTypes(book.replace('isbn?:', 'isbn:'), [], ['const b: Book = { title: "T", pages: 1 }'])
    expect(bad.passed).toBe(false)
    expect(bad.detail).toMatch(/isbn/)
  })

  it('shows the first type errors with their lines', async () => {
    const [result] = await gradeTypes('function f(a) {\n  return a\n}', [])
    expect(result.passed).toBe(false)
    expect(result.detail).toMatch(/^line 1: Parameter 'a' implicitly has an 'any' type/)
  })
})

describe('splitTypeTests', () => {
  it('separates rejects: lines from the runtime asserts', () => {
    expect(splitTypeTests('assert f(1) === 2\nrejects: f("x");\n  rejects: f()\nassert f(2) === 3')).toEqual({
      rejects: ['f("x")', 'f()'],
      accepts: [],
      runtime: 'assert f(1) === 2\nassert f(2) === 3',
    })
  })
})
