// The multi-file project: import and export checks, joining files, showing changes, and moving an old
// single-file grapher.js into files.
import { describe, expect, it } from 'vitest'
import { STEPS } from './curriculum.js'
import { addImport, applyOp, diffLines } from './project.js'
import { bundle, checkProject, crossUses, namesIn } from './modules.js'
import { splitProject } from './migrate.js'
import { referenceSource } from './reference.js'
import { runDirect } from './runner-core.js'
import { HOME } from './layout.js'

const messages = files => checkProject(files).map(p => p.message)

describe('modules', () => {
  const tokens = 'export function tokenize(text) {\n  return text.split(\'\')\n}\n'
  it('accepts a file that imports what it uses', () => {
    expect(messages({ 'tokens.js': tokens, 'parse.js': "import { tokenize } from './tokens.js'\n\nfunction parse(text) {\n  return tokenize(text)\n}\n" })).toEqual([])
  })
  it('reports a missing import, naming the file and where the name lives', () => {
    expect(messages({ 'tokens.js': tokens, 'parse.js': 'function parse(text) {\n  return tokenize(text)\n}\n' })[0]).toMatch(/parse\.js uses tokenize, which lives in tokens\.js/)
  })
  it('reports an import of something not exported', () => {
    expect(messages({ 'tokens.js': tokens.replace('export ', ''), 'parse.js': "import { tokenize } from './tokens.js'\nfunction parse(t) { return tokenize(t) }\n" })[0]).toMatch(/does not export it/)
  })
  it('reports a name defined in two files, a missing file and a typo', () => {
    expect(messages({ 'a.js': 'function f() {}\n', 'b.js': 'function f() {}\n' })[0]).toMatch(/defined in both a\.js and b\.js/)
    expect(messages({ 'a.js': "import { g } from './nope.js'\n" })[0]).toMatch(/no file called nope\.js/)
    expect(messages({ 'a.js': 'function f( {\n' })[0]).toMatch(/a\.js has a typo/)
  })
  it('does not count parameters, locals, properties or keys as uses', () => {
    const { used } = namesIn('function run(line, memory) { const tokenize = 1; return { line: memory.line, x: line } }\nconst f = (a, b) => a + b')
    expect(used.has('memory')).toBe(true)
    const uses = crossUses({ 'plot.js': 'function line() {}\n', 'calc.js': 'function run(line) { return obj.line + line }\nconst o = { line: 1 }\n' })
    expect(uses['calc.js']).toEqual({})
  })
  it('sees names used inside template literals', () => {
    expect(crossUses({ 'a.js': 'function f() {}\n', 'b.js': 'function g() { return `x ${f()} y` }\n' })['b.js']).toEqual({ f: 'a.js' })
  })
  it('joins files so that each comes after the files it imports', () => {
    const source = bundle({ 'b.js': "import { T } from './a.js'\nconst U = T + 1\n", 'a.js': 'export const T = 1\n' })
    expect(source.indexOf('const T')).toBeLessThan(source.indexOf('const U'))
    expect(source).not.toMatch(/^import|^export/m)
  })
})

describe('changes and imports', () => {
  it('finds the lines that change in a function', () => {
    const hunks = diffLines('function f(x) {\n  return x\n}', 'function f(x) {\n  x = x + 1\n  return x\n}')
    expect(hunks).toEqual([{ before: 0, at: 1, removed: [], added: ['  x = x + 1'] }])
    expect(diffLines('a\nb\nc', 'a\nB\nc')).toEqual([{ before: 0, at: 1, removed: ['b'], added: ['B'] }])
  })
  it('adds to an import line or starts one after the opening comment', () => {
    expect(addImport("import { a } from './x.js'\n\nf()", ['b'], 'x.js')).toBe("import { a, b } from './x.js'\n\nf()")
    expect(addImport('// top\nfunction f() {}', ['a'], 'x.js')).toBe("// top\nimport { a } from './x.js'\n\nfunction f() {}")
  })
})

describe('moving an old grapher.js into files', () => {
  // The project as one file, the way the lab used to build it.
  let old = { 'grapher.js': '' }
  for (const step of STEPS) for (const op of step.code) old = applyOp(old, { ...op, file: 'grapher.js' })
  const files = splitProject(old['grapher.js'])
  it('gives files that fit together, in their home files', () => {
    expect(messages(files)).toEqual([])
    expect(files['leftover.js']).toBeUndefined()
    expect(Object.keys(files)).toContain(HOME.tokenize)
  })
  it('gives the same answers as the reference', () => {
    const calls = ['calculate("2+3*4")', 'run("d(x^3, x)", {})', 'run("zeros(x^2-4, x)", {})', 'simpson(x => x * x, 0, 3, 10)']
    expect(runDirect(bundle(files), calls)).toEqual(runDirect(referenceSource(STEPS.length), calls))
  })
})
