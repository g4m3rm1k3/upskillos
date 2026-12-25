// Lesson Engine courses whose code needs a page (HTML, DOM, and JavaScript), checked in a real
// browser through the lesson page's own modules: the same three checks the desktop test makes for
// Python, C++, C# and JavaScript (src/engines/lesson-engine/courseChallenges.desktop.test.ts):
//   - every JavaScript example followed by a ```text or ```output block prints exactly that (run on
//     the step's HTML, in a frame of its own, as frameRunner.ts runs it);
//   - every challenge's starting code fails its tests;
//   - the answer stored in __fixtures__/<course>-solutions.json passes all of them.
// Page challenges (```test page) are graded against their ```solution, on the step's page.
//
// Needs the dev server: npx vite --port 5199 --strictPort (first load takes a minute or two).
//   node scripts/lesson-engine-browser-check.cjs html-dom [level-3.md ...]
const fs = require('node:fs')
const path = require('node:path')
const { chromium } = require('playwright')

const ROOT = path.join(__dirname, '..')
const course = process.argv[2]
const only = process.argv.slice(3)
if (!course) { console.error('usage: node scripts/lesson-engine-browser-check.cjs <course> [file ...]'); process.exit(2) }
const dir = path.join(ROOT, 'src/labs/lesson-engine/content', course)
const solutions = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/engines/lesson-engine/__fixtures__', `${course}-solutions.json`), 'utf8'))
const files = fs.readdirSync(dir).filter(f => f.endsWith('.md') && (!only.length || only.includes(f)))
  .sort((a, b) => parseInt(a.replace(/\D/g, ''), 10) - parseInt(b.replace(/\D/g, ''), 10))

// Each JavaScript example with the output shown after it, and the HTML of its step (if any).
function examples(markdown) {
  const pairs = []
  for (const section of markdown.split(/\n## /)) {
    const fences = [...section.matchAll(/```(\w+)[^\n]*\n([\s\S]*?)```/g)]
    let html = ''
    fences.forEach((m, i) => {
      if (m[1] === 'html') html = m[2]
      const next = fences[i + 1]
      if (m[1] === 'javascript' && next && (next[1] === 'text' || next[1] === 'output')) {
        const between = section.slice(m.index + m[0].length, next.index)
        if (!between.trim()) pairs.push({ code: m[2], expected: next[2], html })
      }
    })
  }
  return pairs
}

;(async () => {
  const browser = await chromium.launch()
  const page = await browser.newPage()
  await page.goto('http://localhost:5199/#/', { waitUntil: 'domcontentloaded', timeout: 300000 })
  let failures = 0
  let checks = 0
  for (const file of files) {
    const markdown = fs.readFileSync(path.join(dir, file), 'utf8')
    const result = await page.evaluate(async ({ markdown, answers, pairs }) => {
      const { parseLesson } = await import('/src/engines/lesson-engine/parser.ts')
      const { gradeChallenge } = await import('/src/engines/lesson-engine/testRunner.ts')
      const { executeCode } = await import('/src/engines/lesson-engine/executor.ts')
      const { runJSInFrame } = await import('/src/engines/lesson-engine/frameRunner.ts')
      const { stepPageParts } = await import('/src/engines/lesson-engine/pageGrader.ts')
      // Only trailing space is dropped: an empty first line (an empty document.title, say) is output too.
      const tidy = t => t.replace(/\r\n/g, '\n').split('\n').map(l => l.trimEnd()).join('\n').replace(/\s+$/, '')
      const same = (want, got) => want.length === got.length && want.every((l, i) => /^\(.*\)$/.test(l) || l === got[i])
      const matches = (got, want) => {
        const w = tidy(want).split('\n'), g = tidy(got).split('\n'), filled = ls => ls.filter(l => l !== '')
        return same(w, g) || same(filled(w), filled(g))
      }
      const report = []
      for (const { code, expected, html } of pairs) {
        const r = await runJSInFrame(code, html)
        const printed = r.output === '(no output)' ? '' : r.output
        const named = tidy(expected).split('\n').pop()
        const ok = r.error ? /^\w+(Error|Exception)\b/.test(named) && r.error.includes(named.split(':').slice(1).join(':').trim() || named)
          : matches(printed, expected)
        report.push({ kind: 'example', ok, what: code.split('\n').find(l => l.trim()) || '', detail: ok ? '' : `printed:\n${printed}${r.error ? `\nerror: ${r.error}` : ''}\nshown:\n${tidy(expected)}` })
      }
      const lesson = parseLesson(markdown)
      for (const step of lesson.steps.filter(s => s.tests && s.challenge)) {
        // Page challenges compare with their own ```solution: the stored answer, when there is one, is a
        // differently written correct answer, and must pass too.
        const graded = step.testKind ? { testKind: step.testKind, solution: step.solution, page: stepPageParts(step, step.challenge.lang) } : undefined
        const answer = answers[step.title] ?? (step.testKind ? step.solution : undefined)
        if (typeof answer !== 'string') { report.push({ kind: 'challenge', ok: false, what: step.title, detail: 'no stored answer' }); continue }
        const html = step.examples.find(e => e.lang.toLowerCase() === 'html')?.code ?? ''
        const starter = await gradeChallenge(step.challenge.code, step.tests, step.challenge.lang, executeCode, html, graded)
        const solved = await gradeChallenge(answer, step.tests, step.challenge.lang, executeCode, html, graded)
        const starterFails = !starter.every(t => t.passed)
        const bad = solved.filter(t => !t.passed)
        report.push({ kind: 'challenge', ok: starterFails && !bad.length, what: step.title,
          detail: [starterFails ? '' : 'the starting code passes every check', ...bad.map(t => `answer fails: ${t.label} (${t.detail ?? ''})`)].filter(Boolean).join('\n') })
      }
      return report
    }, { markdown, answers: solutions[file] ?? {}, pairs: examples(markdown) })
    for (const r of result) {
      if (r.kind === 'skip') { console.log(`  - ${file} ${r.what}: ${r.detail}`); continue }
      checks++
      if (!r.ok) failures++
      console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${file} ${r.kind} ${r.what}${r.ok ? '' : `\n     ${r.detail.replace(/\n/g, '\n     ')}`}`)
    }
  }
  console.log(`\n${checks - failures}/${checks} checks passed`)
  await browser.close()
  process.exit(failures ? 1 : 0)
})().catch(e => { console.error('FAILED', e.message); process.exit(1) })
