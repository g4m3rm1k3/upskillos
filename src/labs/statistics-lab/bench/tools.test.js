// Every Data Bench tool, on every built-in data set: it gives a result (or a plain refusal), and the
// Python it shows runs without an error on the same data. The numbers themselves are checked against
// scipy and statsmodels in bench.test.js.
import { beforeAll, describe, expect, it } from 'vitest'
import { startPython } from '../../python-steps/exerciseRunner.js'
import { DATASETS } from './datasets.js'
import { FILE, fromCsv, toCsvText } from './table.js'
import { TOOLS, runTool } from './tools.js'

let py
beforeAll(async () => {
  py = await startPython()
  await py.loadPackage(['numpy', 'pandas', 'scipy', 'statsmodels', 'patsy', 'matplotlib'])
  await py.runPythonAsync("import matplotlib\nmatplotlib.use('Agg')\nimport matplotlib.pyplot as plt\nplt.show = lambda *a, **k: None")
}, 300000)

async function runPy(code, table) {
  await py.runPythonAsync(`with open('${FILE}', 'w') as f:\n    f.write(${JSON.stringify(toCsvText(table))})`)
  const out = []
  py.setStdout({ batched: s => out.push(s) })
  try {
    await py.runPythonAsync(`import matplotlib.pyplot as plt\nplt.close('all')\n${code}`, { globals: py.toPy({}) })
  } finally { py.setStdout({}) }
  return out.join('\n')
}

describe('the table', () => {
  it('reads CSV with quotes, blanks and duplicate names as pandas does', () => {
    const { table } = fromCsv('name,x,x\n"Smith, J",1.5,\nLee,NA,3\n')
    expect(table.columns).toEqual(['name', 'x', 'x.1'])
    expect(table.rows).toEqual([['Smith, J', 1.5, null], ['Lee', null, 3]])
    expect(fromCsv('only a header').error).toBeTruthy()
  })
  it('writes CSV that reads back the same', () => {
    for (const d of DATASETS) {
      const t = d.make()
      expect(fromCsv(toCsvText(t)).table.rows).toEqual(t.rows)
    }
  })
})

const cases = DATASETS.filter(d => d.id !== 'empty').flatMap(d => TOOLS.map(t => [d.id, t.id, d, t]))

describe.each(cases)('%s · %s', (_, __, d, t) => {
  it('gives a result, and its Python runs', async () => {
    const table = d.make()
    const options = t.defaults(table)
    const results = [[options, runTool(t, table, options)]]
    if (t.sources) {
      const summary = { ...options, source: 'summary' }
      results.push([summary, runTool(t, table, summary)])
    }
    let ran = 0
    for (const [o, r] of results) {
      if (r.error) { expect(r.error).toMatch(/\w/); continue }
      expect(r.kind).toBeTruthy()
      expect(() => JSON.stringify(r)).not.toThrow()
      await runPy(t.python(o), table)
      if (t.excel) expect(t.excel(table, o).every(([label, f]) => typeof label === 'string' && typeof f === 'string')).toBe(true)
      ran++
    }
    if (!['anova', 'two-way', 'logistic', 'rank-sum', 'kruskal', 'two-means', 'two-props', 'paired', 'independence', 'gof', 'one-prop', 'bar', 'pie', 'boxplot'].includes(t.id)) expect(ran).toBeGreaterThan(0)
  }, 120000)
})

it('two-way ANOVA starts with columns that work, where a data set has them', () => {
  const t = TOOLS.find(x => x.id === 'two-way'), works = DATASETS.filter(d => d.id !== 'empty' && runTool(t, d.make(), t.defaults(d.make())).kind === 'twoway').map(d => d.id)
  expect(works).toContain('coffee')
})
