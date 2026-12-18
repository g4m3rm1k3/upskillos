// PythonNotebook.jsx
// Interactive Python notebook with Pyodide + Monaco Editor.
// Detects opencalc Figure output and renders it via FigureRenderer.
// Drop-in replacement for the provided PythonNotebook component.

import { useState } from "react";
import { terminalText } from "./terminalText.js";
import { useThemeColors } from '../../hooks/useThemeColors';
import { useGlobalTheme } from '../../context/ThemeContext.jsx';
import { usePythonNotebook } from "./python/usePythonNotebook.js";
import CellComponent from "./python/NotebookCell.jsx";

// ── Main notebook ─────────────────────────────────────────────────────────────
export default function PythonNotebook({ params, onParamChange, onCellsChange }) {
  const C = useThemeColors();
  const { themeStyles } = useGlobalTheme();
  const monacoTheme = themeStyles?.monaco || (C.dark ? "open-calc-dark" : "open-calc-light");
  const [showHelp, setShowHelp] = useState(false);
  const {
    isLoading, loadError, disableRunAll, cells, isExecuting, desktopKernel,
    runLocal, kernelInfo, refreshKernelInfo, setupLog, setupBusy, setupError,
    setupEnvironment, typingHelp, chooseTypingHelp, chooseRunLocal, uploadedFiles, uploadError,
    dataFileInputRef, UPLOAD_DIR, runAll, resetVariables, addCell, updateCode,
    addCellWithCode, loadSnippetFor, handleDataFileUpload, removeCell, clearOutput, runCellStable,
    registerEditor, focusAfter,
  } = usePythonNotebook({ params, onCellsChange });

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
                color: "var(--app-on-accent)",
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
                color: "var(--app-on-accent)",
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
