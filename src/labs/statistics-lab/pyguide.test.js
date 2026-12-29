// The X-ray on every program in the lab, in real Python: it runs them without changing what they do,
// and every function, option and operation it finds has a plain explanation in pyguide.js. A lesson that
// uses something new fails here until pyguide.js explains it.
import { beforeAll, describe, expect, it } from 'vitest'
import { startPython } from '../python-steps/exerciseRunner.js'
import { SETUP } from './data.js'
import { XRAY } from './xray.js'
import { explain } from './pyguide.js'
import { openLines, question } from './xraySteps.js'
import { LESSONS } from './curriculum.js'
import { DRILLS } from './lessons/drills/index.js'
import { seeded } from './lessons/handwork.js'

let py
beforeAll(async () => {
  py = await startPython()
  await py.loadPackage(['numpy', 'pandas', 'matplotlib', 'scipy', 'statsmodels', 'patsy', 'scikit-learn'])
  py.runPython("import os; os.environ['MPLBACKEND'] = 'Agg'")
}, 300000)

async function look(code) {
  const scope = py.toPy({ __name__: '__main__' })
  try {
    await py.runPythonAsync(`${SETUP}\nimport matplotlib.pyplot as _plt\n_plt.close('all')\n_plt.show = lambda *a, **k: None\n${XRAY}`, { globals: scope })
    return JSON.parse(py.runPython(`_xray(${JSON.stringify(code)})`, { globals: scope }))
  } finally { scope.destroy() }
}
const programs = l => [['worked example', l.demo.code], ['by hand', l.byHand.code], ['at work', l.atWork.code], ['answer', l.challenge.solution], ...DRILLS[l.id].map(d => [`drill: ${d.title}`, `${d.given(seeded(1))}\n\n${d.solution}`])]

describe.each(LESSONS.map(l => [l.id, l]))('%s', (id, lesson) => {
  it('opens every line and explains every piece', async () => {
    const missing = new Set()
    for (const [which, code] of programs(lesson)) {
      const seen = await look(code), { steps, lines, error } = seen
      expect(error, which).toBeNull()
      expect(steps.length, which).toBeGreaterThan(0)
      expect(lines.length, which).toBeGreaterThan(0)
      const rows = openLines(code, seen)
      expect(rows.flatMap(r => r.pieces).length, which).toBe(steps.filter(s => s.op !== 'name').length)
      for (const r of rows) {
        expect(r.pieces.length || r.say, `${which}: ${r.text}`).toBeTruthy()
        for (const p of r.pieces) { const q = question(p); if (q) { expect(q.options).toContain(q.right); expect(new Set(q.options).size).toBe(3) } }
      }
      for (const s of steps) {
        const e = explain(s)
        if (!e.say) missing.add(`${s.op} ${s.name}`)
        for (const [name, meaning] of e.options) if (meaning === null) missing.add(`option ${s.name}.${name}`)
      }
    }
    expect([...missing]).toEqual([])
  }, 120000)
})

describe('what the X-ray sees', () => {
  it('goes from the inside out, runs the code once, and shows tables and lists', async () => {
    const { steps, error } = await look(`import pandas as pd\nimport numpy as np\nrng = np.random.default_rng(1)\ndf = pd.DataFrame({'é': [1, 2, 3]})\nbig = df[df['é'] > 1]['é'].mean()\nx = [rng.normal() for _ in range(3)]`)
    expect(error).toBeNull()
    const line5 = steps.filter(s => s.line === 5 && s.op !== 'name')
    expect(line5.map(s => `${s.op} ${s.name}`)).toEqual(['index name', 'compare Gt', 'index filter', 'index name', 'method mean'])
    expect(line5.at(-1).value.text).toBe('2.5')
    expect(line5[2].value).toMatchObject({ kind: 'table', type: 'DataFrame', rows: [['2'], ['3']] })
    // columns count letters, not bytes
    const source = `big = df[df['é'] > 1]['é'].mean()`
    expect(source.slice(line5[1].col, line5[1].endCol)).toBe(`df['é'] > 1`)
    expect(steps.find(s => s.name === 'normal').times).toBe(3)
  })
  it('keeps what it saw before an error', async () => {
    const { steps, error } = await look(`a = 3 + 4\nb = [1][5]`)
    expect(error).toMatch(/IndexError/)
    expect(steps[0].value.text).toBe('7')
  })
})
