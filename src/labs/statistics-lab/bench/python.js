// Python for the Data Bench, on the shared notebook worker (the ML Lab's): the bench's table is written
// to data.csv first, so the code reads exactly what the table shows. After a run the workspace can
// hand back `df`, so a column computed in pandas comes into the table.
import { run, resetNamespace } from '../../ml-lab/notebook/runtime.js'
import { FILE } from './table.js'

const QUIET_SHOW = `import matplotlib.pyplot as _plt
_plt.show = lambda *a, **k: None`

// df as CSV, base64 so no quoting in the repr can spoil it; '' when there is no DataFrame called df.
const PULL_DF = `import base64 as _b64, pandas as _pd
(_b64.b64encode(df.to_csv(index=False).encode()).decode() if isinstance(globals().get('df'), _pd.DataFrame) else '')`

let counter = 0
const decode = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64), c => c.charCodeAt(0)))

/** Resolves with { ok, output, value, figures, figureAlts, error, df?: csv text }. */
export async function runOnData(code, csv, { pullDf = false, timeoutMs = 120000 } = {}) {
  const ns = `statistics-bench-${++counter}`
  let output = ''
  const onStream = (name, text) => { output += text.endsWith('\n') ? text : `${text}\n` }
  try {
    const write = `with open('${FILE}', 'w') as _f:\n    _f.write(${JSON.stringify(csv)})`
    const setup = await run(ns, /matplotlib|plt\./.test(code) ? `${write}\n${QUIET_SHOW}` : write, { timeoutMs })
    if (!setup.ok) return { ok: false, output, error: setup.stopped ? 'Python was stopped.' : setup.evalue || 'Python could not start.' }
    const result = await run(ns, code, { onStream, timeoutMs })
    const base = { ok: result.ok, output, value: result.value, figures: result.figures ?? [], figureAlts: result.figureAlts ?? [] }
    if (!result.ok) return { ...base, error: result.stopped ? (result.timedOut ? 'The code ran past its time limit and was stopped.' : 'Python was stopped.') : result.traceback || `${result.ename}: ${result.evalue}` }
    if (!pullDf) return base
    const pulled = await run(ns, PULL_DF, { timeoutMs })
    const b64 = pulled.ok && pulled.value ? pulled.value.slice(1, -1) : ''
    return { ...base, df: b64 ? decode(b64) : null }
  } finally {
    resetNamespace(ns)
  }
}
