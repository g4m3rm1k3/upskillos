// The Python notebook's state and actions: loading Pyodide (or the desktop
// app's local Python), running cells, uploads, and moving between cells.
// PythonNotebook.jsx draws what this returns.
import { useState, useEffect, useRef, useCallback } from "react";
import { terminalText } from "../terminalText.js";
import { isFigureOutput, tracebackHeadline, fixPythonBrokenStrings } from "./notebookText";
import { getPyodide } from "./pyodideLoader.js";

// ── Starter cells ─────────────────────────────────────────────────────────────
const STARTER_CELLS = [
  {
    id: 1,
    code: `# Python Sandbox\n# Type code here and press Shift+Enter to run\n\nimport this`,
    output: "",
    status: "idle",
    figureJson: null,
    matplotlibImages: [],
  },
];

export function usePythonNotebook({ params, onCellsChange }) {
  const [pyodide, setPyodide] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  // Use initialCells from params if provided, otherwise fallback to STARTER_CELLS
  const disableRunAll = params?.disableRunAll ?? false;
  // Code written as real notebook text (Notebook Lab) runs exactly as typed.
  // Lesson cells authored in JS template literals need their broken strings
  // rejoined first (see fixPythonBrokenStrings).
  const rawCode = params?.rawCode ?? false;
  const prepare = rawCode ? (src) => src : fixPythonBrokenStrings;
  const normalizeCells = (raw) =>
    (raw || STARTER_CELLS).map((c, i) =>
      c.id != null ? c : { ...c, id: `cell-${i + 1}`, output: c.output ?? '', status: c.status ?? 'idle', figureJson: c.figureJson ?? null }
    );
  const initialCells = normalizeCells(params?.initialCells);
  const [cells, setCells] = useState(initialCells);
  const [isExecuting, setIsExecuting] = useState(false);
  // In the desktop app, cells can run on the learner's own Python (desktop/app/runtimes/
  // notebook-kernel.cjs) instead of Pyodide: for TensorFlow, gymnasium, long training runs
  // and their own files. The choice is remembered.
  const desktopKernel = typeof window !== "undefined" ? window.openCalcDesktop?.kernel : undefined;
  const [runLocal, setRunLocal] = useState(() => {
    try { return !!desktopKernel && localStorage.getItem("notebook-run-local") === "1"; } catch { return false; }
  });
  const [kernelInfo, setKernelInfo] = useState(null);
  const refreshKernelInfo = useCallback(async () => {
    if (desktopKernel) setKernelInfo(await desktopKernel.status());
  }, [desktopKernel]);
  useEffect(() => { if (runLocal) refreshKernelInfo(); }, [runLocal, refreshKernelInfo]);
  // The app's own notebook environment (numpy ... TensorFlow, in a private virtual environment):
  // set up automatically the first time "this computer" is chosen, with its log shown here.
  const [setupLog, setupLogSet] = useState("");
  const [setupBusy, setSetupBusy] = useState(false);
  const [setupError, setSetupError] = useState(null);
  const setupTried = useRef(false);
  const setupEnvironment = useCallback(async () => {
    if (!desktopKernel?.setupEnvironment) return;
    setSetupBusy(true);
    setSetupError(null);
    setupLogSet("");
    const stop = desktopKernel.onOutput((msg) => {
      if (msg.type === "setup") setupLogSet((log) => (log + msg.text).slice(-20000));
    });
    try {
      const result = await desktopKernel.setupEnvironment();
      if (!result?.ok) setSetupError(result?.reason ?? "The setup did not finish.");
    } catch (err) {
      setSetupError(err.message);
    } finally {
      stop();
      setSetupBusy(false);
      refreshKernelInfo();
    }
  }, [desktopKernel, refreshKernelInfo]);
  useEffect(() => {
    if (!runLocal || !kernelInfo || setupTried.current) return;
    if (kernelInfo.env && !kernelInfo.env.ready && !kernelInfo.env.installing && !kernelInfo.python?.chosen) {
      setupTried.current = true;
      setupEnvironment();
    }
  }, [runLocal, kernelInfo, setupEnvironment]);
  // Autocomplete (suggestions, parameter hints, closing brackets and quotes): off unless the
  // learner turns it on. The choice is remembered.
  const [typingHelp, setTypingHelp] = useState(() => {
    try { return localStorage.getItem("notebook-autocomplete") === "1"; } catch { return false; }
  });
  const chooseTypingHelp = (on) => {
    setTypingHelp(on);
    try { localStorage.setItem("notebook-autocomplete", on ? "1" : "0"); } catch { /* private window */ }
  };
  const chooseRunLocal = (local) => {
    setRunLocal(local);
    try { localStorage.setItem("notebook-run-local", local ? "1" : "0"); } catch { /* private window */ }
  };
  const execCounterRef = useRef(0); // global execution counter — increments each time any cell runs

  // ── Uploaded data files ─────────────────────────────────────────────────
  // Written straight into Pyodide's in-memory virtual filesystem, so
  // pd.read_csv/read_excel etc. can open them by path like any local file —
  // nothing ever leaves the browser.
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [uploadError, setUploadError] = useState(null);
  const dataFileInputRef = useRef(null);
  const UPLOAD_DIR = "/home/pyodide/uploads";

  // Update cells if params.initialCells changes (mostly for HMR or switching lessons)
  useEffect(() => {
    if (params?.initialCells) {
      setCells(normalizeCells(params.initialCells));
    }
  }, [params?.initialCells]);

  // Report edits, run results and test outcomes to a host that persists them
  // (Notebook Lab). Skips the first render so opening a notebook isn't a save,
  // and skips while a cell is mid-run so a half-finished state isn't stored.
  const onCellsChangeRef = useRef(onCellsChange);
  onCellsChangeRef.current = onCellsChange;
  const cellsReportedRef = useRef(false);
  useEffect(() => {
    if (!cellsReportedRef.current) { cellsReportedRef.current = true; return; }
    if (cells.some((c) => c.status === "running")) return;
    onCellsChangeRef.current?.(cells);
  }, [cells]);

  // ── Load Pyodide via Singleton ─────────────────────────────────────────────
  useEffect(() => {
    let mounted = true;
    async function init() {
      try {
        const py = await getPyodide();
        if (mounted) {
          setPyodide(py);
          setIsLoading(false);
        }
      } catch (err) {
        if (mounted) {
          console.error("Pyodide init failed:", err);
          setLoadError(err.message);
          setIsLoading(false);
        }
      }
    }
    init();
    return () => {
      mounted = false;
    };
  }, []);

  // ── Run a cell ─────────────────────────────────────────────────────────────
  // A cell on the learner's own Python: output appears as it is printed (a training loop's
  // progress), and plots come back as images. Results show the same way as a Pyodide run.
  const runCellLocal = useCallback(
    async (cellId, codeNow) => {
      if (isExecuting || !desktopKernel) return;
      const found = cells.find((c) => c.id === cellId);
      if (!found) return;
      const cell = codeNow == null ? found : { ...found, code: codeNow };
      setIsExecuting(true);
      setCells((prev) => prev.map((c) => (c.id === cellId ? { ...c, status: "running", output: "", figureJson: null, matplotlibImages: [] } : c)));
      let streamed = "";
      const stop = desktopKernel.onOutput((msg) => {
        if (msg.type !== "stream") return;
        streamed += msg.text;
        const now = terminalText(streamed);
        setCells((prev) => prev.map((c) => (c.id === cellId ? { ...c, output: now } : c)));
      });
      const textOf = (messages, type) => messages.filter((m) => m.type === type).map((m) => m.text).join("");
      try {
        const run = await desktopKernel.run(cell.code);
        if (!run.ok) throw new Error(run.reason);
        const printed = terminalText(textOf(run.messages, "stream"));
        const error = textOf(run.messages, "error");
        const result = textOf(run.messages, "result");
        const images = run.messages.filter((m) => m.type === "figure").map((m) => `data:image/png;base64,${m.png}`);
        let testFeedback = null;
        if (!error && cell.testCode) {
          // The same names a Pyodide run gives the test: what the cell printed, and its code.
          await desktopKernel.run(`_stdout = ${JSON.stringify(printed)}\n_source = ${JSON.stringify(cell.code)}`);
          const test = await desktopKernel.run(cell.testCode);
          const testError = test.ok ? textOf(test.messages, "error") : test.reason;
          const said = test.ok ? textOf(test.messages, "result") : "";
          const success = !testError && (said === "true" || said.includes("SUCCESS"));
          testFeedback = {
            success,
            message: testError
              ? tracebackHeadline(testError).replace(/^AssertionError:?\s*/, "") || "The test failed. Try again!"
              : said && said !== "true" && said !== "false" ? said.replace("SUCCESS:", "").trim()
              : success ? "Great job! Your code passed the test." : "The test failed. Try again!",
          };
        }
        execCounterRef.current += 1;
        const count = execCounterRef.current;
        setCells((prev) => prev.map((c) => (c.id === cellId ? {
          ...c,
          status: error ? "error" : "idle",
          executionCount: error ? c.executionCount : count,
          output: error ? [printed.trimEnd(), error].filter(Boolean).join("\n") : [printed.trimEnd(), result].filter(Boolean).join("\n"),
          printedBeforeError: error ? printed.trimEnd() : undefined,
          matplotlibImages: images,
          testResult: testFeedback,
        } : c)));
      } catch (err) {
        setCells((prev) => prev.map((c) => (c.id === cellId ? { ...c, status: "error", output: `Could not run on this computer: ${err.message}` } : c)));
      } finally {
        stop();
        setIsExecuting(false);
        refreshKernelInfo();
      }
    },
    [cells, isExecuting, desktopKernel, refreshKernelInfo],
  );

  // codeNow: the cell's code, when the caller has it fresher than the notebook's state
  // (Shift+Enter reads it from the editor).
  const runCell = useCallback(
    async (cellId, codeNow) => {
      // OpenMAT cells run inside their embedded OpenMAT notebook, not here.
      if (cells.find((c) => c.id === cellId)?.lang === "openmat") return;
      if (runLocal && desktopKernel) return runCellLocal(cellId, codeNow);
      if (!pyodide || isExecuting) return;
      // Python runs on the page's thread, so code that never finishes freezes
      // the tab before React renders again. Hand the host the current cells
      // now, so it can save them before the run starts.
      onCellsChangeRef.current?.(cells, { beforeRun: true });
      setIsExecuting(true);
      setCells((prev) =>
        prev.map((c) =>
          c.id === cellId
            ? { ...c, status: "running", output: "", figureJson: null, matplotlibImages: [] }
            : c,
        ),
      );

      const found = cells.find((c) => c.id === cellId);
      const cell = codeNow == null ? found : { ...found, code: codeNow };
      let textOutput = "";

      // Capture stdout and stderr exactly as written. Python keeps text that
      // does not end in a new line (print(x, end=" ")) in its own buffer, so
      // flushOutput pushes it out after each run; the "batched" handler would
      // drop it until some later line ended.
      const decoder = new TextDecoder();
      const capture = {
        write: (buf) => {
          textOutput += decoder.decode(buf, { stream: true });
          return buf.length;
        },
      };
      pyodide.setStdout(capture);
      pyodide.setStderr(capture);
      const flushOutput = async () => {
        try {
          await pyodide.runPythonAsync("__import__('sys').stdout.flush(); __import__('sys').stderr.flush()");
        } catch { /* nothing to flush */ }
      };

      try {
        // 1. Run user code — preprocess to rejoin lines where a real newline was
        // embedded inside a string literal (happens with \n in JS template literals).
        const userCode = prepare(cell.code);
        let result;
        try {
          result = await pyodide.runPythonAsync(userCode);
        } finally {
          await flushOutput();
        }

        let testFeedback = null;

        // Inject last expression result as `_` so test code can reference it
        // (mirrors Python REPL behaviour where _ holds the last expression value)
        try {
          pyodide.globals.set('_', result ?? null);
        } catch { /* ignore if result is not a transferable type */ }

        // 2. Run test code if provided. Tests can also read what the cell
        // printed (`_stdout`) and its source (`_source`), so a challenge can
        // check output, not only the values it leaves behind.
        if (cell.testCode) {
          try {
            pyodide.globals.set('_stdout', textOutput);
            pyodide.globals.set('_source', cell.code);
            const testResult = await pyodide.runPythonAsync(prepare(cell.testCode));
            await flushOutput();
            // Look for 'SUCCESS' or True
            const isSuccess =
              testResult === true ||
              (typeof testResult === "string" &&
                testResult.includes("SUCCESS"));
            testFeedback = {
              success: isSuccess,
              message:
                typeof testResult === "string"
                  ? testResult.replace("SUCCESS:", "").trim()
                  : isSuccess
                    ? "Great job! Your code passed the test."
                    : "The test failed. Try again!",
            };
          } catch (testErr) {
            // Show the assertion's own message (the traceback's last line),
            // not the whole Pyodide traceback.
            testFeedback = {
              success: false,
              message: tracebackHeadline(String(testErr.message)).replace(/^AssertionError:?\s*/, "") || "The test failed. Try again!",
            };
          }
        }

        // Check if the return value is an opencalc figure
        const resultStr =
          result !== undefined && result !== null ? String(result) : "";
        const isFigure = isFigureOutput(resultStr);
        // A figure can also be printed — print(fig.show()) is used in lessons and taught in the
        // Help guide. Without this the printed figure appeared as a wall of raw JSON. The cell has
        // one figure slot: the returned figure wins, otherwise the last printed one is drawn and
        // its line removed from the text output.
        let printedFigure = null;
        if (!isFigure) {
          const lines = textOutput.split("\n");
          const idx = lines.map((l) => isFigureOutput(l)).lastIndexOf(true);
          if (idx !== -1) {
            printedFigure = lines[idx].trim();
            lines.splice(idx, 1);
            textOutput = lines.join("\n");
          }
        }

        // Capture any matplotlib figures rendered during the cell run
        let matplotlibImages = [];
        try {
          const proxy = await pyodide.runPythonAsync('_capture_matplotlib_figs()');
          if (proxy && proxy.toJs) {
            matplotlibImages = proxy.toJs({ create_proxies: false }) ?? [];
            proxy.destroy?.();
          }
        } catch { /* ignore if helper not available */ }

        execCounterRef.current += 1;
        setCells((prev) =>
          prev.map((c) =>
            c.id === cellId
              ? {
                  ...c,
                  status: "idle",
                  executionCount: execCounterRef.current,
                  output:
                    // Printed/warned text and the last expression's value are
                    // independent — a warning (e.g. pandas' pyarrow
                    // DeprecationWarning on every read_csv) must not hide the
                    // actual result, like a trailing df.head().
                    [textOutput.trimEnd(), !isFigure && resultStr ? resultStr : ""]
                      .filter(Boolean)
                      .join("\n"),
                  figureJson: isFigure ? resultStr : printedFigure,
                  matplotlibImages,
                  testResult: testFeedback,
                }
              : c,
          ),
        );
      } catch (err) {
        setCells((prev) =>
          prev.map((c) =>
            c.id === cellId
              ? {
                  ...c,
                  status: "error",
                  output:
                    (textOutput ? textOutput + "\n" : "") +
                    "Error: " +
                    err.message,
                  // What the cell printed before it failed, shown above the error.
                  printedBeforeError: textOutput.trimEnd(),
                  figureJson: null,
                  matplotlibImages: [],
                }
              : c,
          ),
        );
      } finally {
        setIsExecuting(false);
      }
    },
    [pyodide, cells, isExecuting, rawCode, runLocal, desktopKernel, runCellLocal],
  );

  // ── Run all cells in order ─────────────────────────────────────────────────
  // Challenge cells hold unfinished starter code, so Run All skips them;
  // learners run each challenge themselves once they have written it.
  const runAll = useCallback(async () => {
    for (const cell of cells.filter((c) => !c.challengeType && !c.proseOnly && c.lang !== "openmat")) {
      await new Promise((resolve) => {
        // Small delay between cells so state updates render
        setTimeout(resolve, 50);
      });
      await runCell(cell.id);
    }
  }, [cells, runCell]);

  // ── Reset variables (a notebook "restart") ────────────────────────────────
  // All notebooks on a page share one Pyodide kernel, so this clears every
  // name learners defined anywhere in it, then resets this notebook's outputs
  // and execution counts so the next run starts from a known-empty state.
  const resetVariables = useCallback(async () => {
    if (isExecuting) return;
    if (runLocal && desktopKernel) {
      await desktopKernel.restart();
      refreshKernelInfo();
    } else {
      if (!pyodide) return;
      await pyodide.runPythonAsync(
        "(lambda g: [g.pop(n) for n in [n for n in list(g) if n not in g.get('_oc_base_names', g)]])(globals())",
      );
    }
    execCounterRef.current = 0;
    setCells((prev) =>
      prev.map((c) => ({ ...c, output: "", status: "idle", figureJson: null, matplotlibImages: [], executionCount: undefined, testResult: null })),
    );
  }, [pyodide, isExecuting, runLocal, desktopKernel, refreshKernelInfo]);

  const addCell = () => {
    const newId =
      cells.length > 0 ? Math.max(...cells.map((c) => c.id)) + 1 : 1;
    setCells([
      ...cells,
      {
        id: newId,
        code: "# New cell\n",
        output: "",
        status: "idle",
        figureJson: null,
        matplotlibImages: [],
      },
    ]);
  };

  // Stable, so React.memo can skip every cell except the one being typed in.
  const updateCode = useCallback((id, code) =>
    setCells((prev) => prev.map((c) => (c.id === id ? { ...c, code } : c))), []);

  const addCellWithCode = (code) => {
    const newId = cells.length > 0 ? Math.max(...cells.map((c) => c.id)) + 1 : 1;
    setCells([
      ...cells,
      { id: newId, code, output: "", status: "idle", figureJson: null, matplotlibImages: [] },
    ]);
  };

  const loadSnippetFor = (name, ext) => {
    const path = `${UPLOAD_DIR}/${name}`;
    if (ext === "xlsx" || ext === "xls") {
      return `import pandas as pd\ndf = pd.read_excel("${path}")\ndf.head()`;
    }
    if (ext === "json") {
      return `import pandas as pd\ndf = pd.read_json("${path}")\ndf.head()`;
    }
    if (ext === "tsv") {
      return `import pandas as pd\ndf = pd.read_csv("${path}", sep="\\t")\ndf.head()`;
    }
    if (ext === "csv") {
      return `import pandas as pd\ndf = pd.read_csv("${path}")\ndf.head()`;
    }
    return `with open("${path}") as f:\n    text = f.read()\ntext[:500]`;
  };

  const handleDataFileUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !pyodide) return;
    setUploadError(null);
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    try {
      const buf = new Uint8Array(await file.arrayBuffer());
      try {
        pyodide.FS.mkdirTree(UPLOAD_DIR);
      } catch { /* already exists */ }
      if (ext === "xls") {
        // Legacy .xls — xlrd is a built Pyodide package, no micropip needed.
        await pyodide.loadPackage("xlrd");
      } else if (ext === "xlsx") {
        // openpyxl isn't in Pyodide's own built package set, but it's pure
        // Python, so micropip can pull the wheel straight from PyPI.
        await pyodide.loadPackage("micropip");
        const micropip = pyodide.pyimport("micropip");
        await micropip.install("openpyxl");
      }
      pyodide.FS.writeFile(`${UPLOAD_DIR}/${file.name}`, buf);
      setUploadedFiles((prev) => [
        ...prev.filter((f) => f.name !== file.name),
        { name: file.name, ext, size: file.size },
      ]);
    } catch (err) {
      setUploadError(`Could not load "${file.name}": ${err.message}`);
    }
  };

  const removeCell = useCallback((id) => {
    setCells((prev) => (prev.length > 1 ? prev.filter((c) => c.id !== id) : prev));
  }, []);

  const clearOutput = useCallback((id) =>
    setCells((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, output: "", figureJson: null, matplotlibImages: [] } : c,
      ),
    ), []);

  // runCell changes whenever the cells do; cells call it through this stable wrapper.
  const runCellRef = useRef(runCell);
  runCellRef.current = runCell;
  const runCellStable = useCallback((...args) => runCellRef.current(...args), []);

  // Shift+Enter moves to the next cell that has an editor, as Jupyter does.
  const editorsRef = useRef(new Map());
  const cellsRef = useRef(cells);
  cellsRef.current = cells;
  const registerEditor = useCallback((id, editor) => {
    if (editor) editorsRef.current.set(id, editor);
    else editorsRef.current.delete(id);
  }, []);
  const focusAfter = useCallback((id) => {
    const list = cellsRef.current;
    for (let i = list.findIndex((c) => c.id === id) + 1; i > 0 && i < list.length; i++) {
      const next = editorsRef.current.get(list[i].id);
      if (next) {
        next.focus();
        return next;
      }
    }
    return null;
  }, []);

  return {
    isLoading, loadError, disableRunAll, cells, isExecuting, desktopKernel,
    runLocal, kernelInfo, refreshKernelInfo, setupLog, setupBusy, setupError,
    setupEnvironment, typingHelp, chooseTypingHelp, chooseRunLocal, uploadedFiles, uploadError,
    dataFileInputRef, UPLOAD_DIR, runAll, resetVariables, addCell, updateCode,
    addCellWithCode, loadSnippetFor, handleDataFileUpload, removeCell, clearOutput, runCellStable,
    registerEditor, focusAfter,
  };
}
