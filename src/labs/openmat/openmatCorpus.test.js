// Every OpenMAT snippet the app ships (course lesson notebook cells and the
// studio's example library) run through the engine and compared with a
// recorded baseline, so an engine change cannot silently break a lesson.
//
// The baseline (openmatCorpus.baseline.json) holds, per snippet: whether it ran,
// its printed output, whether it drew a figure and its workspace names.
// - A snippet that ran before must still run, and print the same content
//   unless its id is in CHANGED_ON_PURPOSE (the old output was wrong).
//   "Same content" means the same numbers (within 0.2%) and the same words;
//   layout may differ, because values are now displayed the way MATLAB does.
// - A snippet that failed before may now run: re-record to lock that in.
// Re-record: UPDATE_OPENMAT_CORPUS=1 npx vitest run src/labs/openmat/openmatCorpus.test.js
import { describe, it, expect, beforeAll } from 'vitest'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { executeScript } from '@opencalc/openmat'
import { EXAMPLES } from './data/examples.js'

const BASELINE = 'src/labs/openmat/openmatCorpus.baseline.json'

// Snippet ids whose output changed because the old engine was wrong. Say why.
export const CHANGED_ON_PURPOSE = {}

const lessonModules = import.meta.glob('../../courses/*/[0-9]*/[0-9]*.js')

function collectCode(node, inNotebook, out, path) {
  if (!node || typeof node !== 'object') return
  if (Array.isArray(node)) { node.forEach((n, i) => collectCode(n, inNotebook, out, `${path}[${i}]`)); return }
  const here = inNotebook || node.id === 'OpenMatNotebook' || node.type === 'OpenMatNotebook'
  for (const [k, v] of Object.entries(node)) {
    if (k === 'code' && typeof v === 'string' && here) out.push({ path: `${path}.code`, code: v })
    else if (typeof v === 'object') collectCode(v, here, out, `${path}.${k}`)
  }
}

const unloadable = []
export async function collectCorpus() {
  const items = []
  for (const [file, load] of Object.entries(lessonModules)) {
    let mod
    try { mod = await load() } catch (e) { unloadable.push(`${file}: ${e.message}`); continue }
    const found = []
    collectCode(mod, false, found, '')
    const short = file.replace('../../courses/', '').replace(/\.js$/, '')
    // a notebook cell runs after the cells above it (shared workspace, like MATLAB live-script sections)
    found.forEach((f, i) => items.push({ id: `${short}#${i}`, code: f.code, preludes: found.slice(0, i).map(g => g.code) }))
  }
  for (const ex of EXAMPLES) if (typeof ex.code === 'string') items.push({ id: `studio:${ex.id}`, code: ex.code })
  return items.sort((a, b) => a.id.localeCompare(b.id))
}

// Random draws differ run to run; compare those snippets by shape only.
const usesRandom = code => /\b(rand|randn|randi|randperm|randsample|datasample|normrnd|tic|toc|clock|now|datetime)\b/.test(code)

// Words that only come from how a value is displayed, not from what the code printed.
const DISPLAY_WORDS = new Set(['ans', 'logical', 'struct', 'with', 'fields', 'cell', 'array', 'function_handle', 'value', 'double',
  'char', 'No', 'output', 'Plot', 'rendered', 'string', 'empty', 'true', 'false', 'Columns', 'through', 'and'])

export function contentOf(text) {
  const numbers = (text.match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?|-?\bInf\b|\bNaN\b/gi) ?? []).map(t => (/inf/i.test(t) ? (t.startsWith('-') ? -Infinity : Infinity) : /nan/i.test(t) ? NaN : Number(t)))
  const words = (text.replace(/[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi, ' ').match(/[A-Za-z_][A-Za-z_]+/g) ?? []).filter(w => !DISPLAY_WORDS.has(w))
  return { numbers, words }
}

const closeTo = (x, y) => (Number.isNaN(x) && Number.isNaN(y)) || x === y || Math.abs(x - y) <= 2e-3 * Math.max(Math.abs(x), Math.abs(y)) + 1e-4

/** Everything printed before still appears, in order; the new output only adds
 *  (MATLAB shows results the old engine left out, like [V, D] = eig(A) without ';'). */
export function onlyAdds(before, now) {
  const a = contentOf(before), b = contentOf(now)
  const subseq = (xs, ys, eq) => { let j = 0; for (const y of ys) if (j < xs.length && eq(xs[j], y)) j++; return j === xs.length }
  return subseq(a.words, b.words, (x, y) => x === y) && subseq(a.numbers, b.numbers, closeTo)
}

export function sameContent(before, now) {
  if (onlyAdds(before, now)) return null
  const a = contentOf(before), b = contentOf(now)
  if (a.words.join(' ') !== b.words.join(' ')) return `words differ: [${a.words.slice(0, 12).join(' ')}] vs [${b.words.slice(0, 12).join(' ')}]`
  if (a.numbers.length !== b.numbers.length) return `${a.numbers.length} numbers before, ${b.numbers.length} now`
  for (let k = 0; k < a.numbers.length; k++) {
    const x = a.numbers[k], y = b.numbers[k]
    if (Number.isNaN(x) && Number.isNaN(y)) continue
    if (x === y) continue
    if (Math.abs(x - y) <= 2e-3 * Math.max(Math.abs(x), Math.abs(y)) + 1e-4) continue
    return `number ${k + 1}: ${x} before, ${y} now`
  }
  return null
}

function runOne(code, preludes = []) {
  const realRandom = Math.random
  let seed = 42
  Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  try {
    const r = executeScript(code, { preludes })
    return { ok: true, output: r.output, figure: Boolean(r.figureJson || r.plot3DRequest), names: r.workspace.map(w => w.name).sort() }
  } catch (e) {
    return { ok: false, error: String(e?.message ?? e).split('\n').slice(-1)[0].slice(0, 200) }
  } finally {
    Math.random = realRandom
  }
}

describe('OpenMAT corpus', () => {
  let corpus = []
  beforeAll(async () => { corpus = await collectCorpus() }, 300_000)

  it('finds the shipped snippets', () => {
    if (unloadable.length) console.log(`lesson files that did not load:\n${unloadable.join('\n')}`)
    expect(corpus.length).toBeGreaterThan(300)
  })

  const recording = Boolean(process.env.UPDATE_OPENMAT_CORPUS) || !existsSync(BASELINE)

  it.runIf(recording)('records the baseline', () => {
    const data = {}
    for (const item of corpus) data[item.id] = runOne(item.code, item.preludes)
    writeFileSync(BASELINE, JSON.stringify(data, null, 1) + '\n')
    const ok = Object.values(data).filter(d => d.ok).length
    console.log(`OpenMAT corpus: ${ok} of ${corpus.length} snippets run`)
  }, 300_000)

  it.runIf(!recording)('every snippet that ran before still runs and prints the same', () => {
    const baseline = JSON.parse(readFileSync(BASELINE, 'utf8'))
    const problems = []
    for (const item of corpus) {
      const before = baseline[item.id]
      if (!before?.ok) continue
      const now = runOne(item.code, item.preludes)
      if (!now.ok) { problems.push(`${item.id}: now fails: ${now.error}`); continue }
      if (CHANGED_ON_PURPOSE[item.id]) continue
      if (now.figure !== before.figure) problems.push(`${item.id}: figure ${before.figure} -> ${now.figure}`)
      const diff = usesRandom(item.code) ? null : sameContent(before.output, now.output)
      if (diff) {
        problems.push(`${item.id}: ${diff}\n--- before\n${before.output.slice(0, 500)}\n--- now\n${now.output.slice(0, 500)}`)
      }
    }
    if (process.env.OPENMAT_CORPUS_REPORT) {
      const failedBefore = corpus.filter(item => !baseline[item.id]?.ok)
      const nowRun = failedBefore.filter(item => runOne(item.code, item.preludes).ok)
      const still = failedBefore.filter(item => !nowRun.includes(item)).map(item => `${item.id}: ${runOne(item.code, item.preludes).error}`)
      writeFileSync(process.env.OPENMAT_CORPUS_REPORT, [`${problems.length} changed; ${nowRun.length} of ${failedBefore.length} snippets that failed before now run`, 'STILL FAILING', ...still, 'CHANGED', ...problems].join('\n'))
      const dumpIds = new Set([...problems, ...still].map(p => p.split(': ')[0]))
      writeFileSync(process.env.OPENMAT_CORPUS_REPORT.replace(/\.txt$/, '-code.txt'),
        corpus.filter(item => dumpIds.has(item.id)).map(item => `===== ${item.id}\n${item.code}`).join('\n'))
      return
    }
    expect(problems, problems.slice(0, 15).join('\n\n')).toEqual([])
  }, 300_000)
})
