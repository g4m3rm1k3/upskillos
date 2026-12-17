// PythonNotebook.jsx
// Interactive Python notebook with Pyodide + Monaco Editor.
// Detects opencalc Figure output and renders it via FigureRenderer.
// Drop-in replacement for the provided PythonNotebook component.

import React, { useState, useEffect, useRef, useCallback } from "react";
import { terminalText } from "./terminalText.js";
import { useThemeColors } from '../../hooks/useThemeColors';
import { useGlobalTheme } from '../../context/ThemeContext.jsx';
import { isFigureOutput, tracebackHeadline, fixPythonBrokenStrings } from "./python/notebookText";
import { getPyodide } from "./python/pyodideLoader.js";
import CellComponent from "./python/NotebookCell.jsx";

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

// ── Main notebook ─────────────────────────────────────────────────────────────
export default function PythonNotebook({ params, onParamChange, onCellsChange }) {
  const C = useThemeColors();
  const { themeStyles } = useGlobalTheme();
  const monacoTheme = themeStyles?.monaco || (C.dark ? "open-calc-dark" : "open-calc-light");
  const [pyodide, setPyodide] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [showHelp, setShowHelp] = useState(false);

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

  // ── Loading screen ─────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: 60,
          gap: 16,
          fontFamily: "sans-serif",
        }}
      >
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: "50%",
            borderWidth: 3,
            borderStyle: "solid",
            borderRightColor: C.teal,
            borderBottomColor: C.teal,
            borderLeftColor: C.teal,
            borderTopColor: "transparent",
            animation: "spin 1s linear infinite",
          }}
        />
        <div style={{ fontSize: 14, fontWeight: 500, color: C.text }}>
          Loading Python runtime...
        </div>
        <div style={{ fontSize: 12, color: C.hint }}>
          Downloading Pyodide (WebAssembly) — first load takes ~10s
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div style={{ padding: 24, fontFamily: "sans-serif" }}>
        <div
          style={{
            background: C.redBg,
            border: `1px solid ${C.redBd}`,
            borderRadius: 10,
            padding: "12px 16px",
            color: C.red,
          }}
        >
          <div style={{ fontWeight: 500, marginBottom: 4 }}>
            Failed to load Python runtime
          </div>
          <div style={{ fontSize: 12 }}>{loadError}</div>
        </div>
      </div>
    );
  }

  // ── Main UI ────────────────────────────────────────────────────────────────
  return (
    <div
      className="px-0 sm:px-3 py-3"
      style={{
        width: "100%",
        fontFamily: "sans-serif",
        boxSizing: "border-box",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 8,
          padding: "4px 4px 12px",
          marginBottom: 8,
          borderBottom: `0.5px solid ${C.border}`,
        }}
      >
        <div>
          <div
            style={{
              fontSize: 15,
              fontWeight: 500,
              color: C.text,
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <span
              style={{
                background: C.teal,
                borderRadius: 6,
                padding: "3px 7px",
                fontSize: 12,
                color: "#fff",
              }}
            >
              {"<>"}
            </span>
            Python Notebook
          </div>
          <div style={{ fontSize: 11, color: C.hint, marginTop: 2 }}>
            Python 3.x · WebAssembly · opencalc visualisation library loaded
          </div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          <button
            onClick={() => setShowHelp(!showHelp)}
            style={{
              fontSize: 12,
              padding: "6px 10px",
              borderRadius: 8,
              cursor: "pointer",
              border: `0.5px solid ${showHelp ? C.teal : C.border}`,
              background: showHelp ? C.tealBg : "transparent",
              color: showHelp ? C.teal : C.muted,
              transition: "all 0.2s",
            }}
          >
            {showHelp ? "✕ Close Help" : "Help & API"}
          </button>
          {!disableRunAll && (
            <button
              onClick={runAll}
              disabled={isExecuting}
              title="Runs every cell in order, except challenge cells"
              style={{
                fontSize: 12,
                padding: "6px 10px",
                borderRadius: 8,
                cursor: "pointer",
                border: "none",
                background: C.teal,
                color: "#fff",
                opacity: isExecuting ? 0.5 : 1,
              }}
            >
              ▶ Run all
            </button>
          )}
          <label
            title="Suggestions while you type, parameter hints, and closing brackets and quotes added for you"
            style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, color: C.muted, cursor: "pointer" }}
          >
            <input type="checkbox" checked={typingHelp} onChange={(e) => chooseTypingHelp(e.target.checked)} />
            Autocomplete
          </label>
          {desktopKernel && runLocal && (setupBusy || setupError || (kernelInfo?.env && !kernelInfo.env.ready && !kernelInfo.python?.chosen)) && (
            <div style={{ flexBasis: "100%", order: 99, marginTop: 4, padding: "8px 10px", borderRadius: 8, border: `0.5px solid ${setupError ? C.amberBd : C.border}`, background: C.surface2, fontSize: 12, color: C.text, lineHeight: 1.5 }}>
              <div>
                {setupBusy ? "Setting up this computer's notebook environment: " : "This computer's notebook environment is not set up yet: "}
                {(kernelInfo?.env?.packages ?? []).join(", ")}, in a private Python environment (about 1 GB to download; a few minutes).
                {" "}Until it is ready, cells run on {kernelInfo?.python ? `your Python ${kernelInfo.python.version}` : "your Python"}.
              </div>
              {setupError && <div style={{ color: C.amber, marginTop: 4 }}>{setupError}</div>}
              {!setupBusy && (
                <button
                  onClick={setupEnvironment}
                  style={{ marginTop: 6, fontSize: 12, padding: "4px 10px", borderRadius: 8, cursor: "pointer", border: `0.5px solid ${C.border}`, background: "transparent", color: C.text }}
                >
                  {setupError ? "Try again" : "Set it up"}
                </button>
              )}
              {setupLog && (
                <pre style={{ margin: "6px 0 0", maxHeight: 160, overflow: "auto", fontSize: 11, color: C.muted, whiteSpace: "pre-wrap" }}>
                  {terminalText(setupLog).split("\n").slice(-12).join("\n")}
                </pre>
              )}
            </div>
          )}
          {desktopKernel && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: C.muted }}>
              Runs on
              <select
                value={runLocal ? "local" : "browser"}
                onChange={(e) => chooseRunLocal(e.target.value === "local")}
                disabled={isExecuting}
                title="The browser's Python (Pyodide) runs anywhere; your computer's Python has your installed packages (TensorFlow, gymnasium) and your files"
                style={{ fontSize: 12, padding: "5px 6px", borderRadius: 8, border: `0.5px solid ${C.border}`, background: "transparent", color: C.text }}
              >
                <option value="browser">this page (Pyodide)</option>
                <option value="local">this computer</option>
              </select>
              {runLocal && kernelInfo && (
                <>
                  <span
                    title={`Python: ${kernelInfo.python?.exe ?? "none found"}\nFolder: ${kernelInfo.cwd}\nImports and open() find files in the folder.`}
                    style={{ fontSize: 11, color: kernelInfo.python ? C.muted : C.amber }}
                  >
                    {kernelInfo.python ? `Python ${kernelInfo.python.version}` : "no Python found"} · {String(kernelInfo.cwd ?? "").split(/[\\/]/).pop()}
                  </span>
                  <button
                    onClick={async () => { await desktopKernel.chooseFolder(); refreshKernelInfo(); }}
                    disabled={isExecuting}
                    title="Choose the folder the cells run in (restarts Python)"
                    style={{ fontSize: 11, padding: "4px 8px", borderRadius: 8, cursor: "pointer", border: `0.5px solid ${C.border}`, background: "transparent", color: C.muted }}
                  >
                    Folder…
                  </button>
                  <button
                    onClick={async () => { await desktopKernel.choosePython(); refreshKernelInfo(); }}
                    disabled={isExecuting}
                    title="Choose which python.exe runs the cells, e.g. a virtual environment with TensorFlow (restarts Python)"
                    style={{ fontSize: 11, padding: "4px 8px", borderRadius: 8, cursor: "pointer", border: `0.5px solid ${C.border}`, background: "transparent", color: C.muted }}
                  >
                    Python…
                  </button>
                  {kernelInfo.env?.ready && !kernelInfo.python?.chosen && !setupBusy && (
                    <button
                      onClick={setupEnvironment}
                      disabled={isExecuting}
                      title="Install the notebook packages again, or update them"
                      style={{ fontSize: 11, padding: "4px 8px", borderRadius: 8, cursor: "pointer", border: `0.5px solid ${C.border}`, background: "transparent", color: C.muted }}
                    >
                      Reinstall packages
                    </button>
                  )}
                  {kernelInfo.python?.chosen && (
                    <button
                      onClick={async () => { await desktopKernel.useSystemPython(); refreshKernelInfo(); }}
                      disabled={isExecuting}
                      title="Go back to the Python on PATH"
                      style={{ fontSize: 11, padding: "4px 8px", borderRadius: 8, cursor: "pointer", border: `0.5px solid ${C.border}`, background: "transparent", color: C.muted }}
                    >
                      Use PATH Python
                    </button>
                  )}
                </>
              )}
            </span>
          )}
          <button
            onClick={resetVariables}
            disabled={isExecuting}
            title="Clears every variable defined in this page's Python session, like restarting a Jupyter kernel"
            style={{
              fontSize: 12,
              padding: "6px 10px",
              borderRadius: 8,
              cursor: "pointer",
              border: `0.5px solid ${C.border}`,
              background: "transparent",
              color: C.muted,
              opacity: isExecuting ? 0.5 : 1,
            }}
          >
            ↺ Reset variables
          </button>
          <button
            onClick={addCell}
            style={{
              fontSize: 12,
              padding: "6px 10px",
              borderRadius: 8,
              cursor: "pointer",
              border: `0.5px solid ${C.border}`,
              background: "transparent",
              color: C.muted,
            }}
          >
            + Add cell
          </button>
          <button
            onClick={() => dataFileInputRef.current?.click()}
            title="Upload a CSV, Excel, JSON, or text file to use in your code"
            style={{
              fontSize: 12,
              padding: "6px 10px",
              borderRadius: 8,
              cursor: "pointer",
              border: `0.5px solid ${C.border}`,
              background: "transparent",
              color: C.muted,
            }}
          >
            ⇧ Upload data
          </button>
          <input
            ref={dataFileInputRef}
            type="file"
            accept=".csv,.tsv,.xlsx,.xls,.json,.txt"
            style={{ display: "none" }}
            onChange={handleDataFileUpload}
          />
        </div>
      </div>

      {/* Uploaded data files */}
      {(uploadedFiles.length > 0 || uploadError) && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 6,
            padding: "8px 4px",
            marginBottom: 8,
            marginTop: -4,
          }}
        >
          <span style={{ fontSize: 11, color: C.hint, marginRight: 2 }}>Files:</span>
          {uploadedFiles.map((f) => (
            <button
              key={f.name}
              onClick={() => addCellWithCode(loadSnippetFor(f.name, f.ext))}
              title={`Insert a cell that loads ${f.name} (${UPLOAD_DIR}/${f.name})`}
              style={{
                fontSize: 11,
                padding: "4px 8px",
                borderRadius: 999,
                cursor: "pointer",
                border: `0.5px solid ${C.tealBd}`,
                background: C.tealBg,
                color: C.teal,
                display: "flex",
                alignItems: "center",
                gap: 4,
              }}
            >
              📄 {f.name} <span style={{ opacity: 0.7 }}>+ insert load code</span>
            </button>
          ))}
          {uploadError && (
            <span style={{ fontSize: 11, color: C.red }}>{uploadError}</span>
          )}
        </div>
      )}

      {/* API Help Panel */}
      {showHelp && (
        <div
          style={{
            background: C.surface,
            border: `1px solid ${C.tealBd}`,
            borderRadius: 12,
            padding: 20,
            marginBottom: 20,
            animation: "fadeIn 0.3s ease-out",
            boxShadow: "0 10px 25px -5px rgba(45,212,191,0.1)",
          }}
        >
          <h3
            style={{
              fontSize: 16,
              fontWeight: 700,
              color: C.teal,
              marginBottom: 16,
            }}
          >
            opencalc Visualization Library
          </h3>
          <div
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}
          >
            <div>
              <h4
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: C.text,
                  marginBottom: 8,
                }}
              >
                The Figure Engine
              </h4>
              <p
                style={{
                  fontSize: 12,
                  color: C.muted,
                  lineHeight: 1.5,
                  marginBottom: 12,
                }}
              >
                Create a <code>Figure</code> object and chain methods to draw.
                End with <code>.show()</code>.
              </p>
              <pre
                style={{
                  fontSize: 11,
                  background: C.surface2,
                  padding: 12,
                  borderRadius: 8,
                  color: C.blue,
                  border: `0.5px solid ${C.border}`,
                  overflowX: "auto",
                }}
              >
                {`from opencalc import Figure
fig = Figure(xmin=-5, xmax=5)
fig.grid().axes()
fig.plot(lambda x: x**2, color='teal')
fig.point([2, 4], label="(2,4)")
fig.show()`}
              </pre>
            </div>
            <div style={{ fontSize: 12, color: C.text }}>
              <h4
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: C.text,
                  marginBottom: 8,
                }}
              >
                Common Methods
              </h4>
              <ul style={{ paddingLeft: 16, spaceY: 6, color: C.muted }}>
                <li>
                  <code>.grid(step=1)</code>: Draw a background grid
                </li>
                <li>
                  <code>.axes()</code>: Draw X/Y coordinate axes
                </li>
                <li>
                  <code>.vector([x,y], origin=[0,0])</code>: Draw an arrow
                </li>
                <li>
                  <code>.plot(fn, color='blue')</code>: Plot math functions
                </li>
                <li>
                  <code>.parametric(xfn, yfn, steps=300)</code>: Parametric
                  curves
                </li>
                <li>
                  <code>.riemann(fn, a, b, n=10)</code>: Draw integral rects
                </li>
                <li>
                  <code>.transformed_grid(matrix)</code>: Linear transformations
                </li>
              </ul>
              <h4
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: C.text,
                  marginTop: 16,
                  marginBottom: 8,
                }}
              >
                Quick Helpers
              </h4>
              <p style={{ fontSize: 11, color: C.muted }}>
                <code>quick_plot(fn)</code>
                <br />
                <code>quick_vectors(v1, v2, ...)</code>
                <br />
                <code>quick_transform(matrix, vector=v)</code>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Cells */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {cells.map((cell) => (
          <CellComponent
            key={cell.id}
            cell={cell}
            C={C}
            monacoTheme={monacoTheme}
            onRun={runCellStable}
            onClear={clearOutput}
            onRemove={removeCell}
            onUpdate={updateCode}
            isExecuting={isExecuting}
            isOnlyCell={cells.length <= 1}
            typingHelp={typingHelp}
            registerEditor={registerEditor}
            focusAfter={focusAfter}
          />
        ))}
      </div>

      {/* Add cell button */}
      <button
        onClick={addCell}
        style={{
          width: "100%",
          marginTop: 12,
          padding: 16,
          border: `1.5px dashed ${C.border}`,
          borderRadius: 12,
          background: "transparent",
          color: C.hint,
          fontSize: 13,
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
        }}
      >
        + Add cell
      </button>

      {/* Footer */}
      <div
        style={{
          marginTop: 24,
          paddingTop: 16,
          borderTop: `0.5px solid ${C.border}`,
          textAlign: "center",
        }}
      >
        <div style={{ fontSize: 12, color: C.hint, marginBottom: 8 }}>
          All cells share a single Python kernel. Variables persist between
          cells.
        </div>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: 12,
            fontSize: 11,
            color: C.hint,
          }}
        >
          {[
            "Python 3.11+",
            "WebAssembly",
            "opencalc viz library",
            "Shift+Enter to run",
          ].map((t) => (
            <span
              key={t}
              style={{ display: "flex", alignItems: "center", gap: 4 }}
            >
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  background: C.teal,
                  display: "inline-block",
                }}
              />
              {t}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
