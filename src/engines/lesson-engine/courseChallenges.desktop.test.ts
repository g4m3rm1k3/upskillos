// Lesson Engine courses run for real on this computer's toolchains, through the same executor
// and grader as the lesson page (skipped where a toolchain is missing, as on CI).
//
// A course joins by having __fixtures__/<course id>-solutions.json: for each lesson file, each
// challenge's step title and a correct answer (with a "_partial" note, only the lessons it lists).
// For every lesson of that course:
//   - every example followed by a ```text block prints exactly that text;
//   - every challenge's starting code fails its tests (or the tests check nothing);
//   - the stored answer passes all of them (or the challenge can't be solved).
// WPF & .NET Mastery has its own test (wpfMastery.desktop.test.ts), for its project lessons.
//
//   npx vitest run src/engines/lesson-engine/courseChallenges.desktop.test.ts -t "cpp-fundamentals"
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseLesson } from './parser'
import { gradeChallenge } from './testRunner'
import { executeCode } from './executor'
import { usesPage } from './frameRunner'

const require = createRequire(import.meta.url)
const FIXTURES = path.join(__dirname, '__fixtures__')
const CONTENT = path.join(__dirname, '../../labs/lesson-engine/content')
const app = { getPath: () => path.join(os.tmpdir(), 'opencalc-lesson-test') }

// The desktop app's runtimes, behind the same bridge the page talks to (preload.cjs).
const RUNTIMES: Record<string, any> = {
  cpp: require('../../../desktop/app/runtimes/cpp.cjs'),
  dotnet: require('../../../desktop/app/runtimes/dotnet.cjs'),
  python: require('../../../desktop/app/runtimes/python.cjs'),
}
const listeners = new Set<(event: unknown) => void>()
const emit = (event: unknown) => listeners.forEach(l => l(event))
;(globalThis as any).window = {
  dispatchEvent: () => true,
  openCalcDesktop: {
    getRuntimeStatus: async (runtime: string) => ({ ok: true, status: await RUNTIMES[runtime].getStatus(app) }),
    runCode: (runtime: string, code: string) => RUNTIMES[runtime].runCode(app, code, emit),
    onScriptOutput: (listener: (event: unknown) => void) => { listeners.add(listener); return () => listeners.delete(listener) },
    stopRun: (runId: string) => RUNTIMES.cpp.killRun?.(runId),
  },
}

// The toolchain each lesson language needs, and whether this computer has it.
const has = (cmd: string, args: string[]) => spawnSync(cmd, args, { shell: true }).status === 0
const TOOLCHAIN: Record<string, () => boolean> = {
  cpp: () => has('g++', ['--version']) || has('clang++', ['--version']),
  csharp: () => has('dotnet', ['--version']),
  python: () => has('python', ['--version']),
  // JavaScript runs in this process, through the page's own runner (inlineRunner.js).
  javascript: () => true,
  typescript: () => true,
}

// Each example and the ```text or ```output block right after it: the output the lesson shows
// (```output hides it until the learner has predicted it; PredictOutput.tsx).
function examplesWithOutput(markdown: string, lang: string) {
  const pairs: { code: string; expected: string }[] = []
  // A body may not contain ```: otherwise an example with no output block runs on into the next one.
  const body = '((?:(?!```)[\\s\\S])*)'
  const fence = new RegExp('```' + lang + '\\r?\\n' + body + '```\\s*```(?:text|output)\\r?\\n' + body + '```', 'g')
  for (const match of markdown.matchAll(fence)) pairs.push({ code: match[1], expected: match[2] })
  return pairs
}

const tidy = (text: string) => text.replace(/\r\n/g, '\n').split('\n').map(l => l.trimEnd()).join('\n').trim()

// A shown line written wholly in parentheses describes a line instead of quoting it, because
// it changes from run to run: "(a memory address, e.g. 0x7ffee4b3c3ac)", or "(unpredictable —
// reading past the array)" for an example of undefined behaviour. It matches any one line.
function matchesShownOutput(actual: string, shown: string) {
  const same = (want: string[], got: string[]) =>
    want.length === got.length && want.every((line, i) => /^\(.*\)$/.test(line) || line === got[i])
  const want = tidy(shown).split('\n')
  const got = tidy(actual).split('\n')
  // The desktop runtimes report printed lines one by one and may drop empty ones, so a shown
  // blank line (a file's trailing newline, say) is also accepted as missing.
  const filled = (lines: string[]) => lines.filter(line => line !== '')
  return same(want, got) || same(filled(want), filled(got))
}

// Courses whose code needs a page are checked in a browser instead: scripts/lesson-engine-browser-check.cjs.
const BROWSER_COURSES = ['html-dom']
const courses = fs.readdirSync(FIXTURES)
  .filter(f => f.endsWith('-solutions.json') && f !== 'wpf-mastery-solutions.json')
  .filter(f => !BROWSER_COURSES.includes(f.replace(/-solutions\.json$/, '')))
  .map(f => f.replace(/-solutions\.json$/, ''))

for (const course of courses) {
  const solutions: Record<string, Record<string, string>> = JSON.parse(fs.readFileSync(path.join(FIXTURES, `${course}-solutions.json`), 'utf8'))
  // A file with a "_partial" note covers only the lessons it lists (a course brought to the bar in stages).
  const partial = '_partial' in solutions
  const dir = path.join(CONTENT, course)
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.md') && (!partial || f in solutions))
    .sort((a, b) => parseInt(a.replace(/\D/g, ''), 10) - parseInt(b.replace(/\D/g, ''), 10))

  describe(course, () => {
    for (const file of files) {
      const markdown = fs.readFileSync(path.join(dir, file), 'utf8')
      const lesson = parseLesson(markdown)
      const runnable = TOOLCHAIN[lesson.lang]?.() ?? false

      it.skipIf(!runnable)(`${file}: every example prints the output the lesson shows`, async () => {
        for (const { code, expected } of examplesWithOutput(markdown, lesson.lang)) {
          const result = await executeCode(code, lesson.lang)
          const errors = result.lines.filter(l => l.kind === 'error').map(l => l.text)
          // An example that shows an error on purpose (a traceback under it) passes when it raises
          // the error the lesson names in its last line, e.g. "SyntaxError: '(' was never closed".
          const named = tidy(expected).split('\n').pop() ?? ''
          // JavaScript reports only the message ("x is not a function"), without the error's name.
          if (errors.length && /^\w+(Error|Exception)\b/.test(named)) {
            const [kind, ...rest] = named.split(':')
            const message = rest.join(':').trim()
            const text = errors.join('\n')
            expect(text.includes(kind) || (!!message && text.includes(message)), `${code}\nraised: ${text}`).toBe(true)
            continue
          }
          expect(errors, code).toEqual([])
          const printed = result.lines.filter(l => l.kind === 'stdout').map(l => l.text).join('\n')
          if (!matchesShownOutput(printed, expected)) expect(tidy(printed), code).toBe(tidy(expected))
        }
      }, 300_000)

      for (const step of lesson.steps.filter(s => s.tests && s.challenge)) {
        // A challenge that works on a page (document, window) runs in a frame on the lesson page;
        // Node has no page, so scripts/lesson-engine-browser-check.cjs checks those instead.
        const onPage = lesson.lang === 'javascript' && usesPage(`${solutions[file]?.[step.title] ?? ''}\n${step.tests}`)
        it.skipIf(!runnable || onPage)(`${file} "${step.title}": the starting code fails, the stored answer passes`, async () => {
          const answer = solutions[file]?.[step.title]
          expect(answer, `no stored answer for ${file} "${step.title}"`).toBeTypeOf('string')
          const starter = await gradeChallenge(step.challenge!.code, step.tests!, step.challenge!.lang, executeCode)
          expect(starter.every(r => r.passed), 'the starting code passes every check: the tests check nothing').toBe(false)
          const solved = await gradeChallenge(answer!, step.tests!, step.challenge!.lang, executeCode)
          expect(solved.filter(r => !r.passed)).toEqual([])
        }, 300_000)
      }
    }
  })
}
