// Runs Python cells in Pyodide, away from the main thread, so that check_python_cells.mjs can
// stop one that never ends. Takes { code, isNewLesson } and answers { error }.
import { parentPort } from 'node:worker_threads'
import { loadPyodide } from 'pyodide'
import { OPENCALC_LIB_SOURCE } from '../../src/components/notebooks/opencalcLibSource.js'

// The packages that the app loads: src/components/notebooks/python/pyodideLoader.js.
const PACKAGES = ['micropip', 'numpy', 'pandas', 'matplotlib', 'scikit-learn', 'scipy', 'statsmodels', 'sqlite3', 'sympy']

const quiet = () => {}
const pyodide = await loadPyodide({ stdout: quiet, stderr: quiet })
pyodide.FS.writeFile('/home/pyodide/opencalc.py', OPENCALC_LIB_SOURCE)
await pyodide.loadPackage(PACKAGES, { messageCallback: quiet })
// Matplotlib's usual backend here draws in the page, and there is no page.
await pyodide.runPythonAsync("import matplotlib\nmatplotlib.use('Agg')\nimport matplotlib.pyplot as plt")

let namespace
parentPort.on('message', async ({ code, isNewLesson }) => {
  if (isNewLesson) {
    namespace?.destroy()
    namespace = pyodide.globals.get('dict')()
  }
  const error = await pyodide.runPythonAsync(code, { globals: namespace }).then(() => null, (problem) => String(problem.message))
  pyodide.runPython("plt.close('all')")
  parentPort.postMessage({ error })
})
parentPort.postMessage({ isReady: true })
