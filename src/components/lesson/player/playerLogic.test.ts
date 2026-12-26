// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import {
  addImplicitReturn, charactersToType, checkChallenge, filesOf, loadPlace, newLines,
  partlyTyped, previewPage, runJavaScript, savePlace, sectionStart, tabFor, type Segment,
} from './playerLogic.ts'

describe('the code of a step', () => {
  it('is one file in a JavaScript lesson and three tabs in a web lesson', () => {
    expect(filesOf({ type: 'narration', code: 'a' })).toEqual({ main: 'a' })
    expect(filesOf({ type: 'challenge', startFiles: { css: 'p{}' } }, 'web')).toEqual({ html: '', css: 'p{}', js: '' })
  })

  it('is null when the step leaves the editor alone', () => {
    expect(filesOf({ type: 'narration', text: 'Hello', code: null })).toBeNull()
    expect(filesOf({ type: 'narration', text: 'Hello' }, 'web')).toBeNull()
  })

  it('opens on the step\'s tab, or the last one with code in it', () => {
    const files = { html: '<p>', css: 'p{}', js: '' }
    expect(tabFor({ type: 'narration', defaultTab: 'html' }, files, 'web')).toBe('html')
    expect(tabFor({ type: 'narration' }, files, 'web')).toBe('css')
  })
})

describe('typing new code in', () => {
  it('shows the old lines at once and the new ones a character at a time', () => {
    expect(newLines('a\nb', 'a\nnew\n\nb')).toEqual([1])
    expect(charactersToType('a', 'a\nnew')).toBe(3)
    expect(partlyTyped('a', 'a\nnew\nmore', 4)).toBe('a\nnew\nm')
  })
})

describe('running JavaScript', () => {
  it('prints what is logged and the value of the last line', () => {
    expect(runJavaScript('console.log({ a: 1 })\n1 + 1; // two')).toMatchObject({ logs: ['{"a":1}', '2'], error: null })
  })

  it('reports an error instead of throwing', () => {
    expect(runJavaScript('nope()').error).toMatch(/nope/)
  })

  it('stops a loop that never ends instead of freezing the page', () => {
    const run = runJavaScript('let i = 0\nwhile (i < 10) {\n  // forgot i++\n}')
    expect(run.error).toMatch(/loop ran for 3 seconds/)
  }, 10000)

  it('still reports a syntax error as one', () => {
    expect(runJavaScript('let = ;').error).toMatch(/Unexpected|token/i)
  })

  it('does not run a check on code whose loop never ended', () => {
    let checked = false
    const step = { type: 'challenge', id: 'c', validate: () => { checked = true; return true } } as Parameters<typeof checkChallenge>[0]
    const main = 'while (true) {}'
    expect(checkChallenge(step, { main }, runJavaScript(main))).toEqual({ passed: false, detail: null })
    expect(checked).toBe(false)
  })

  it('leaves statements alone, and keeps $& in the code', () => {
    expect(addImplicitReturn('const a = 1')).toBe('const a = 1')
    expect(addImplicitReturn("'$&'")).toBe("return ('$&')")
  })

  it('returns only the last statement when a line holds several', () => {
    expect(addImplicitReturn('let n = 0\nn++; n++; n * 10 // twenty')).toBe('let n = 0\nn++; n++; return (n * 10) // twenty')
    const run = runJavaScript('const xs = []\nxs.push(1); xs.push(2); xs.length')
    expect(run.error).toBeNull()
    expect(run.result).toBe(2)
  })
})

describe('checking a challenge', () => {
  const challenge: Segment = {
    type: 'challenge',
    validate: ({ logs }) => (logs as string[])[0] === '4',
    tests: [{ call: 'double(2)', expected: 4 }, { call: 'double(0)', expected: 1 }],
  }
  const check = (main: string) => checkChallenge(challenge, { main }, runJavaScript(main))

  it('passes a right answer', () => {
    expect(check('const double = n => n * 2\nconsole.log(double(2))')).toEqual({ passed: true, detail: null })
  })

  it('shows each test of a wrong one', () => {
    const { passed, detail } = check('const double = n => n * 2')
    expect(passed).toBe(false)
    expect(detail?.split('\n').map(line => line.at(-1))).toEqual(['✓', '✗'])
  })

  it('counts a check that throws as not right yet', () => {
    const throws: Segment = { type: 'challenge', validate: () => { throw new Error('no output') } }
    expect(checkChallenge(throws, { main: '' }, runJavaScript(''))).toEqual({ passed: false, detail: null })
  })
})

it('builds a page for the preview, and none for a console lesson', () => {
  expect(previewPage({ html: '<p>Hi</p>', css: 'p{color:red}', js: 'go()' }, 'web')).toMatch(/p\{color:red\}[^]*<p>Hi<\/p>[^]*go\(\)/)
  expect(previewPage({ main: 'x' })).toBeNull()
})

it('starts a section after the checkpoint before it, skipping checkpoints in a row', () => {
  const segments: Segment[] = [
    { type: 'narration' }, { type: 'checkpoint', id: 'a' }, { type: 'checkpoint', id: 'b' },
    { type: 'narration' }, { type: 'checkpoint', id: 'c' },
  ]
  expect(['a', 'b', 'c', 'missing'].map(id => sectionStart(segments, id))).toEqual([0, 0, 3, -1])
})

describe('the saved place', () => {
  beforeEach(() => localStorage.clear())

  it('comes back as it was saved', () => {
    const place = { cpId: 'a', segIdx: 2, files: { main: 'x' } }
    savePlace('l1', place)
    expect(loadPlace('l1')).toEqual(place)
  })

  it('reads a place saved by the player before this one', () => {
    localStorage.setItem('lesson_cp_l1', JSON.stringify({ cpId: 'a', segIdx: 2, code: 'old', files: { html: 'old', css: '', js: '' } }))
    expect(loadPlace('l1')?.files).toEqual({ main: 'old' })
    expect(loadPlace('l1', 'web')?.files).toEqual({ html: 'old', css: '', js: '' })
  })

  it('is empty when storage holds something broken', () => {
    localStorage.setItem('lesson_cp_l1', '{oops')
    expect(loadPlace('l1')).toBeNull()
  })
})
