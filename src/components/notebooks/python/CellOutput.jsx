// What a Python notebook cell shows after it runs: its output, figures,
// errors with the learner's traceback, and the expected-output check.
import { useState } from "react";
import FigureRenderer from "../FigureRenderer";
import { compareOutput } from "../compareOutput.js";
import { useReportBug } from "../../../hooks/useReportBug.js";
import { tracebackHeadline, cellTraceback, errorLine, ranWithoutError } from "./notebookText";

// ── ExpectedOutput ────────────────────────────────────────────────────────────
// A type-along cell (typeIt, from a lesson's ```python type block) can carry the output its
// reference code prints. Before running, it stays folded, so the learner can predict first;
// after a run, it says whether the learner's output matches, and where it first differs.
export function ExpectedOutput({ cell, C }) {
  if (!cell.typeIt || cell.expectedOutput == null) return null;
  // A successful run puts the cell back to "idle" with an execution count.
  const ran = cell.status === "error" || (cell.status === "idle" && cell.executionCount != null);
  const result = ran && cell.status !== "error" ? compareOutput(cell.output, cell.expectedOutput) : null;
  const box = { margin: "0 16px 12px", borderRadius: 8, fontSize: 13, lineHeight: 1.6 };
  const pre = (text) => (
    <pre style={{ margin: "6px 0 0", padding: "8px 10px", background: C.surface2, borderRadius: 6, fontSize: 12, overflowX: "auto", whiteSpace: "pre" }}>{text}</pre>
  );
  if (!ran) {
    return (
      <details style={{ ...box, padding: "6px 12px", border: `0.5px solid ${C.border}`, color: C.hint }}>
        <summary style={{ cursor: "pointer" }}>Expected output (predict it first, then run your code)</summary>
        {pre(cell.expectedOutput)}
      </details>
    );
  }
  if (cell.status === "error") {
    return (
      <div style={{ ...box, padding: "8px 12px", border: `1px solid ${C.amberBd}`, background: C.amberBg, color: C.amber }}>
        Your code stopped with an error, so there's no output to compare yet. Read the last line of the error, compare your code with the code above, and run it again.
      </div>
    );
  }
  if (result.matches) {
    return (
      <div role="status" style={{ ...box, padding: "8px 12px", border: `1px solid ${C.tealBd ?? C.border}`, background: C.tealBg ?? C.surface2, color: C.teal }}>
        ✓ Your output matches the expected output.
      </div>
    );
  }
  return (
    <div role="status" style={{ ...box, padding: "8px 12px", border: `1px solid ${C.amberBd}`, background: C.amberBg, color: C.text }}>
      <div style={{ color: C.amber, fontWeight: 600 }}>Your output differs from the expected output, first at line {result.line}.</div>
      <div style={{ fontFamily: "monospace", fontSize: 12, marginTop: 4 }}>
        <div>yours:    {result.yours === undefined ? "(no line)" : JSON.stringify(result.yours)}</div>
        <div>expected: {result.expected === undefined ? "(no line)" : JSON.stringify(result.expected)}</div>
      </div>
      <div style={{ marginTop: 6, color: C.hint }}>Look for a typo in the code you typed: a missing line, a different number, or a print in a different place. The whole expected output:</div>
      {pre(cell.expectedOutput)}
    </div>
  );
}

// ── CellOutput ────────────────────────────────────────────────────────────────
export function CellOutput({ cell, C }) {
  const hasMatplotlib = cell.matplotlibImages && cell.matplotlibImages.length > 0;
  const { submit: submitReport, submitting: reportSubmitting, canSubmit: canReport } = useReportBug();
  const [reportStatus, setReportStatus] = useState('idle'); // idle | done | error
  if (!cell.output && !cell.figureJson && !hasMatplotlib) return null;
  // Lessons mark deliberate error demonstrations with expectError: "NameError" etc.
  const isExpectedError =
    cell.status === "error" &&
    !!cell.expectError &&
    tracebackHeadline(cell.output).includes(cell.expectError);

  const report = async () => {
    try {
      await submitReport({
        title: `Notebook cell error: ${tracebackHeadline(cell.output)}`.slice(0, 120),
        description: `Cell "${cell.cellTitle ?? cell.id}" failed:\n\n${cell.output}`,
        category: 'bug',
      });
      setReportStatus('done');
    } catch {
      setReportStatus('error');
    }
  };

  return (
    <div style={{ borderTop: `0.5px solid ${ranWithoutError(cell) ? C.greenBd : C.border}`, background: ranWithoutError(cell) ? C.greenBg : undefined }}>
      <div
        style={{
          fontSize: 10,
          color: ranWithoutError(cell) ? C.green : C.hint,
          padding: "6px 14px 2px",
          fontFamily: "monospace",
          fontWeight: 500,
        }}
      >
        Out [{cell.id}]{ranWithoutError(cell) ? " · ran" : ""}
      </div>

      {/* opencalc Figure canvas */}
      {cell.figureJson && (
        <div style={{ padding: "0 14px 10px" }}>
          <FigureRenderer figureJson={cell.figureJson} C={C} />
        </div>
      )}

      {/* matplotlib figures — captured as PNG via Agg backend */}
      {hasMatplotlib && (
        <div style={{ padding: "6px 14px 10px", display: "flex", flexDirection: "column", gap: 8 }}>
          {cell.matplotlibImages.map((src, i) => (
            <img
              key={i}
              src={src}
              alt={`Figure ${i + 1}`}
              style={{ maxWidth: "100%", borderRadius: 8, display: "block", border: `1px solid ${C.border}` }}
            />
          ))}
        </div>
      )}

      {/* Text output */}
      {cell.output && cell.status !== "error" && (
        <pre
          style={{
            margin: 0,
            padding: "4px 14px 12px",
            fontFamily: "monospace",
            fontSize: 13,
            lineHeight: 1.6,
            color: C.text,
            background: "transparent",
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
          }}
        >
          {cell.output}
        </pre>
      )}

      {/* Error output — headline first, full traceback collapsed, with a report action */}
      {cell.output && cell.status === "error" && (
        <div style={{ padding: "4px 14px 12px" }}>
          {cell.printedBeforeError && (
            <pre style={{ margin: "0 0 8px", fontFamily: "monospace", fontSize: 13, lineHeight: 1.6, color: C.text, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
              {cell.printedBeforeError}
            </pre>
          )}
          {isExpectedError && (
            <p style={{ margin: "0 0 6px", fontSize: 12, lineHeight: 1.5, color: C.amber, fontWeight: 600 }}>
              Expected error — this cell is meant to fail so you can read the message. Follow the instructions above to fix it.
            </p>
          )}
          <p style={{ margin: "0 0 6px", fontFamily: "monospace", fontSize: 13, lineHeight: 1.6, color: C.red, fontWeight: 600, wordBreak: "break-word" }}>
            {errorLine(cell.output) && `Line ${errorLine(cell.output)}: `}
            {tracebackHeadline(cell.output)}
          </p>
          <details>
            <summary style={{ fontSize: 11, color: C.hint, cursor: "pointer" }}>Show full traceback</summary>
            <pre style={{ margin: "6px 0 0", fontFamily: "monospace", fontSize: 12, lineHeight: 1.5, color: C.red, opacity: 0.85, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
              {cellTraceback(cell.output)}
            </pre>
          </details>
          {isExpectedError ? null : reportStatus === "done" ? (
            <p style={{ fontSize: 11, color: C.teal, marginTop: 6 }}>✓ Reported — thanks for flagging it.</p>
          ) : canReport ? (
            <button
              onClick={report}
              disabled={reportSubmitting}
              style={{ fontSize: 11, color: C.hint, background: "none", border: "none", padding: 0, marginTop: 6, cursor: "pointer", textDecoration: "underline" }}
            >
              {reportSubmitting ? "Reporting…" : reportStatus === "error" ? "Couldn't report — try again?" : "Report this"}
            </button>
          ) : (
            <p style={{ fontSize: 11, color: C.hint, marginTop: 6 }}>Sign in to report this error.</p>
          )}
        </div>
      )}

      {/* Test Feedback Banner */}
      {cell.testResult && (
        <div
          style={{
            margin: "0 14px 14px",
            padding: "12px 16px",
            borderRadius: 10,
            background: cell.testResult.success ? C.tealBg : C.redBg,
            border: `1px solid ${cell.testResult.success ? C.tealBd : C.redBd}`,
            display: "flex",
            alignItems: "center",
            gap: 12,
            animation: "slideIn 0.3s ease-out",
          }}
        >
          <span style={{ fontSize: 20 }}>
            {cell.testResult.success ? "🎉" : "❌"}
          </span>
          <div style={{ flex: 1 }}>
            <div
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: cell.testResult.success ? C.teal : C.red,
              }}
            >
              {cell.testResult.success
                ? "Challenge Complete!"
                : "Not quite there yet"}
            </div>
            <div
              style={{
                fontSize: 12,
                color: cell.testResult.success ? C.teal : C.red,
                opacity: 0.8,
              }}
            >
              {cell.testResult.message}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
