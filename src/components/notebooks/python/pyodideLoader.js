// Loads Pyodide once for every Python notebook on the page, with the
// packages lessons use and matplotlib set up to hand figures back as images.
import { OPENCALC_LIB_SOURCE } from "../opencalcLibSource.js";
import { createPyodide as createBundledPyodide } from "../../../utils/pyodideRuntime.js";

// ── Pyodide Singleton Management ──────────────────────────────────────────
// We use a global promise to ensure Pyodide is only loaded ONCE even if
// multiple notebook components are mounted (e.g. lesson sandbox + global sandbox).
let pyodidePromise = null;

export async function getPyodide() {
  if (pyodidePromise) return pyodidePromise;

  pyodidePromise = (async () => {
    const py = await createBundledPyodide({
      fullStdLib: false,
    });

    // 3. Setup filesystem
    py.FS.writeFile("/home/pyodide/opencalc.py", OPENCALC_LIB_SOURCE);

    // 4. Pre-load necessary packages. micropip is NOT auto-available just
    // because Pyodide ships it — `import micropip` in a cell throws
    // ModuleNotFoundError unless `loadPackage("micropip")` has already run
    // once (confirmed live: a lesson cell doing `import micropip` with no
    // JS-side preload failed this way in production).
    await py.loadPackage([
      "micropip",
      "numpy",
      "pandas",
      "matplotlib",
      "scikit-learn",
      "scipy",
      "statsmodels",
      "sqlite3",
      "sympy",
    ]);

    // Force Agg backend so matplotlib never injects HTML into the DOM
    await py.runPythonAsync(`
import warnings
# scikit-learn's threadpoolctl calls a Pyodide API deprecated in 0.29; the
# RuntimeWarning it prints on first use (e.g. KMeans) means nothing to learners.
warnings.filterwarnings('ignore', message='JsProxy.as_object_map', category=RuntimeWarning)
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import io as _io, base64 as _base64

# Override plt.show() so figures are never closed before we can capture them
plt.show = lambda *_a, **_k: None

def _capture_matplotlib_figs():
    nums = plt.get_fignums()
    if not nums:
        return []
    result = []
    for n in nums:
        fig = plt.figure(n)
        buf = _io.BytesIO()
        fig.savefig(buf, format='png', bbox_inches='tight', dpi=120)
        buf.seek(0)
        result.append('data:image/png;base64,' + _base64.b64encode(buf.read()).decode())
    plt.close('all')
    return result
`);
    await py.runPythonAsync(
      'from opencalc import Figure; print("Python stack ready")',
    );
    // Names present at startup survive "Reset variables"; everything a learner
    // defines afterwards is cleared by it.
    await py.runPythonAsync("_oc_base_names = set(globals()) | {'_oc_base_names'}");
    return py;
  })().catch(error => { pyodidePromise = null; throw error });

  return pyodidePromise;
}
