import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildCheckProgram, readCheckResults } from './checks.js'
import { compileOnline, CompilerUnavailable } from './compileOnline.js'
import { readsInput, runCpp } from './runCpp.js'

const answerWith = (body, ok = true) => vi.stubGlobal('fetch', vi.fn(async () => ({ ok, status: ok ? 200 : 503, json: async () => body })))
afterEach(() => vi.unstubAllGlobals())

describe('running C++', () => {
  it('sends the program, its input, flags and headers', async () => {
    answerWith({ status: '0', program_output: 'hi\n' })
    await compileOnline('int main() {}', { stdin: '5', files: { 'a.h': '// a' }, flags: ['-std=c++20', '-O2'] })
    const sent = JSON.parse(fetch.mock.calls[0][1].body)
    expect(sent).toMatchObject({ code: 'int main() {}', stdin: '5', 'compiler-option-raw': '-std=c++20\n-O2\n-I.', codes: [{ file: 'a.h', code: '// a' }] })
  })

  it('tells trouble at the service apart from a mistake in the code', async () => {
    answerWith({}, false)
    await expect(runCpp('')).rejects.toThrow(CompilerUnavailable)
    answerWith({ status: '126', compiler_error: 'OCI runtime error: crun: clone' })
    await expect(runCpp('')).rejects.toThrow('too busy')
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('offline') }))
    await expect(runCpp('')).rejects.toThrow('could not be reached')
  })

  it('reports what did not compile', async () => {
    answerWith({ status: '1', compiler_error: "prog.cc:3:5: error: 'cot' was not declared" })
    expect(await runCpp('')).toMatchObject({ isCompiled: false, ending: null })
  })

  it('does not mistake a warning for an error', async () => {
    answerWith({ status: '0', compiler_error: 'warning: unused variable', program_output: '1\n' })
    expect(await runCpp('')).toMatchObject({ isCompiled: true, printed: '1\n', ending: null })
  })

  it('explains how a program ended', async () => {
    answerWith({ status: '139', signal: 'Segmentation fault', program_output: 'a' })
    expect((await runCpp('')).ending).toContain('memory that is not its own')
    answerWith({ status: '3', program_output: 'a' })
    expect((await runCpp('')).ending).toContain('main returned 3')
  })

  it('knows which programs read input', () => {
    expect(readsInput('int x; cin >> x;')).toBe(true)
    expect(readsInput('// cin is not used\nint x;')).toBe(false)
  })
})

describe('checking C++', () => {
  const checks = [{ text: 'a', got: 'twice(2)', want: '4' }, { text: 'b', setup: 'int x = 1;', got: 'x', want: '1' }, { text: 'c', got: '1', want: '1' }]

  it('keeps the learner\'s line numbers and puts their main aside', () => {
    const lines = buildCheckProgram('int twice(int x) { return x; }\nint main() {}', checks).split('\n')
    expect(lines.slice(0, 5)).toEqual(['#define main learnerMain', '#line 1 "your-code.cpp"', 'int twice(int x) { return x; }', 'int main() {}', '#undef main'])
    expect(lines.join('\n')).toContain('int x = 1; checking::compare(1, x, 1)')
  })

  it('reads a result for every check, also those never reached', () => {
    const results = readCheckResults('noise\n@@check\t0\twrong\t2\t4\n\n@@check\t1\tthrew\tno luck\t\n', checks)
    expect(results.map(({ isPassed }) => isPassed)).toEqual([false, false, false])
    expect(results[0].problem).toBe('Got 2, but it should be 4.')
    expect(results[1].problem).toContain('no luck')
    expect(results[2].problem).toContain('stopped before')
  })
})
