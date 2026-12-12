import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { runCode, runProject, runSection, sectionAt, sections, sectionText, type Project } from './project'

const fixture = join(process.cwd(), 'packages/openmat/src/__tests__/fixtures/bracket-project')
function bracketProject(): Project {
  const read = (rel: string) => readFileSync(join(fixture, rel), 'utf8')
  const files: Record<string, string> = {
    'main_analysis.m': read('main_analysis.m'),
    'data/load_cases.csv': read('data/load_cases.csv'),
  }
  for (const f of readdirSync(join(fixture, 'lib'))) files[`lib/${f}`] = read(join('lib', f))
  return { files, main: 'main_analysis.m' }
}
const valueOf = (run: { workspace: { name: string; value?: unknown }[] }, name: string) => run.workspace.find(w => w.name === name)?.value

describe('runProject', () => {
  it('runs a multi-file project: function files in lib/, data in data/, files it writes', () => {
    const run = runProject(bracketProject())
    expect(run.error).toBeNull()
    expect(run.output).toContain('Design status: MARGINAL')
    expect(valueOf(run, 'status')).toBe('MARGINAL')
    expect(run.figureJson).toBeTruthy()
    expect(Object.keys(run.written).sort()).toEqual(['results.csv', 'results.mat'])
  })

  it('returns an error as data, with the output printed before it and the line', () => {
    const run = runProject({ main: 'main.m', files: { 'main.m': "disp('before')\nx = 1;\ny = undefined_thing + 1;\ndisp('after')" } })
    expect(run.output).toBe('before')
    expect(run.error?.line).toBe(3)
    expect(run.error?.file).toBe('main.m')
    expect(run.error?.message).toMatch(/undefined_thing/)
    expect(valueOf(run, 'x')).toBe(1)
  })

  it('says so when the main file is missing', () => {
    expect(runProject({ main: 'nope.m', files: {} }).error?.message).toMatch(/nope\.m/)
  })

  it('reports the function file and line when the error is inside a function file', () => {
    const run = runProject({ main: 'main.m', files: { 'main.m': 'y = twice(3)', 'twice.m': 'function y = twice(x)\n  y = 2 * x + missing_var;\nend' } })
    expect(run.error?.file).toBe('twice.m')
    expect(run.error?.line).toBe(2)
  })
})

describe('runCode with history (command window, section runs)', () => {
  it('keeps the workspace from earlier commands without reprinting their output', () => {
    const project: Project = { main: 'main.m', files: { 'main.m': '' } }
    const history = ['a = 2', 'b = a + 1']
    const run = runCode('c = a * b', project, { history, fileName: 'command' })
    expect(run.output).toMatch(/^c =\s+6$/)
    expect(valueOf(run, 'a')).toBe(2)
  })

  it('prints nothing for a quiet command, instead of the engine placeholder', () => {
    const project: Project = { main: 'main.m', files: {} }
    expect(runCode('q = 1;', project).output).toBe('')
    const plotted = runCode('plot([1 2 3])', project)
    expect(plotted.output).toBe('')
    expect(plotted.figureJson).toBeTruthy()
  })
})

describe('sections', () => {
  const src = 'x = 1;\n%% Load data\ny = 2;\nz = 3;\n%%\nw = 4;'
  it('splits on %% lines and keeps the code before the first one', () => {
    expect(sections(src)).toEqual([
      { start: 1, end: 1, title: '' },
      { start: 2, end: 4, title: 'Load data' },
      { start: 5, end: 6, title: '' },
    ])
  })
  it('finds the section that holds a line and gives its text', () => {
    expect(sectionAt(src, 3).title).toBe('Load data')
    expect(sectionText(src, sectionAt(src, 4))).toBe('%% Load data\ny = 2;\nz = 3;')
  })
  it('runs one section in the existing workspace and numbers an error by the file\'s lines', () => {
    const project: Project = { main: 'main.m', files: { 'main.m': src.replace('z = 3;', 'z = y + nope;') } }
    const ok = runSection(project, 'main.m', 6, ['y = 2;'])
    expect(ok.section.title).toBe('')
    expect(ok.run.error).toBeNull()
    const bad = runSection(project, 'main.m', 3, [])
    expect(bad.run.error?.line).toBe(4)
    expect(bad.run.error?.message).toMatch(/^Line 4/)
  })
  it('treats a script with no %% as one section, and %%-in-a-word as not a break', () => {
    expect(sections('a = 1;\nb = 2;')).toEqual([{ start: 1, end: 2, title: '' }])
    expect(sections('a = 1;\n%%x\nb = 2;')).toHaveLength(1)
  })
  it('stops an endless loop with a plain message and the line it was on', () => {
    const project: Project = { main: 'main.m', files: { 'main.m': '' } }
    const run = runCode("disp('start')\nk = 0;\nwhile true\n  k = k + 1;\nend", project, { timeLimitMs: 200 })
    expect(run.output).toContain('start')
    expect(run.error?.message).toMatch(/ran for more than .* stopped\. Check for a loop that never ends/)
    expect(run.error?.line).toBeGreaterThanOrEqual(3)
  })
})
