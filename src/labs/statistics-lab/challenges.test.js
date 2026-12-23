// Python is the truth: every challenge's solution passes all its checks and its starter fails at least
// one; every worked example runs. Real Pyodide with pandas, NumPy and matplotlib, each run in a fresh
// namespace after the data file is written, as in the lab.
import { beforeAll, describe, expect, it } from 'vitest'
import { startPython } from '../python-steps/exerciseRunner.js'
import { SETUP } from './data.js'
import { checkProgram } from './python.js'
import { LESSONS } from './curriculum.js'

let py
beforeAll(async () => {
  py = await startPython()
  await py.loadPackage(['numpy', 'pandas', 'matplotlib'])
  py.runPython("import os; os.environ['MPLBACKEND'] = 'Agg'")
}, 300000)

async function run(code, checks) {
  const scope = py.toPy({ __name__: '__main__' })
  try {
    await py.runPythonAsync(`${SETUP}\nimport matplotlib.pyplot as _plt\n_plt.close('all')\n_plt.show = lambda *a, **k: None`, { globals: scope })
    await py.runPythonAsync(code, { globals: scope })
    if (!checks) return null
    return JSON.parse(await py.runPythonAsync(checkProgram(checks), { globals: scope }))
  } finally { scope.destroy() }
}

describe('lessons', () => {
  it('have unique ids and everything a lesson shows', () => {
    expect(new Set(LESSONS.map(l => l.id)).size).toBe(LESSONS.length)
    for (const l of LESSONS) {
      for (const key of ['why', 'objective', 'prose', 'demo', 'tasks', 'challenge', 'quiz', 'playground']) expect(l[key], `${l.id}.${key}`).toBeTruthy()
      expect(l.challenge.checks.length, l.id).toBeGreaterThan(0)
      for (const q of [...l.quiz, ...l.tasks.map(t => t.predict)]) expect(q.options[q.answer], `${l.id}: ${q.q}`).toBeTruthy()
    }
  })
})

describe('learn once, use it everywhere', () => {
  // Built modules carry the course section, the pencil working, a shop-floor use and the ML link,
  // and both code blocks prove the numbers their text quotes (docs/plans/statistics-lab-plan.md).
  it('every lesson of module 1 has all four, with checks', () => {
    for (const l of LESSONS.filter(x => x.module === 'Describing data')) {
      expect(l.course, l.id).toBeTruthy()
      expect(l.ml, l.id).toBeTruthy()
      for (const key of ['byHand', 'atWork']) {
        expect(l[key]?.code, `${l.id}.${key}`).toBeTruthy()
        expect(l[key].expect?.length, `${l.id}.${key}.expect`).toBeGreaterThan(0)
      }
    }
  })
})

describe.each(LESSONS.map(l => [l.id, l]))('%s', (id, lesson) => {
  it('the worked example runs', async () => {
    await expect(run(lesson.demo.code)).resolves.toBeNull()
  }, 120000)
  // The pencil working and the at-work example: their code runs, and the numbers the text quotes are
  // the numbers Python gets (each block's `expect`, in the same form as challenge checks).
  for (const key of ['byHand', 'atWork']) {
    if (!lesson[key]?.code) continue
    it(`${key} code runs and agrees with the text`, async () => {
      const results = await run(lesson[key].code, lesson[key].expect ?? [])
      ;(results ?? []).forEach((pass, i) => expect(pass, `${id} ${key}: ${lesson[key].expect[i].name}`).toBe(true))
    }, 120000)
  }
  it('the solution passes every check', async () => {
    const results = await run(lesson.challenge.solution, lesson.challenge.checks)
    results.forEach((pass, i) => expect(pass, `${id}: ${lesson.challenge.checks[i].name}`).toBe(true))
  }, 120000)
  it('the starter fails at least one check', async () => {
    const results = await run(lesson.challenge.starter, lesson.challenge.checks)
    expect(results.includes(false)).toBe(true)
  }, 120000)
})
