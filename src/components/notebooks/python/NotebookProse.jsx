// The lesson text around a Python notebook cell: reference code, tables,
// code blocks, "The math" boxes and embedded OpenMAT notebooks.
import { useMemo, lazy, Suspense } from "react";
import Prism from "../../../utils/prism.js";
import "prismjs/themes/prism-tomorrow.css";
import "prismjs/components/prism-python";
import { parseProse } from "../../math/parseProse.jsx";
import { withAlpha } from "../../../hooks/useThemeColors";
import { splitTableRow } from "./notebookText";

// ── Reference code block ──────────────────────────────────────────────────
// Read-only, syntax-highlighted display of a cell's `solution` — used by
// `typeIt` cells (see below) to show the target code between the prose and
// the editor without ever writing it into the editor for the learner.
export function ReferenceCodeBlock({ code, C }) {
  const html = useMemo(() => {
    try {
      return Prism.highlight(code, Prism.languages.python, "python");
    } catch {
      return null;
    }
  }, [code]);

  return (
    <div
      style={{
        margin: "0 16px 12px",
        borderRadius: 8,
        overflow: "hidden",
        border: `1px solid ${C.purpleBd}`,
      }}
    >
      <div
        style={{
          padding: "6px 12px",
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: "0.07em",
          textTransform: "uppercase",
          color: C.purple,
          background: C.purpleBg,
          borderBottom: `1px solid ${C.purpleBd}`,
        }}
      >
        Type this into the editor below
      </div>
      <pre
        style={{
          margin: 0,
          padding: "12px 14px",
          fontSize: 13,
          lineHeight: 1.6,
          overflowX: "auto",
          background: "#1e1e1e",
        }}
      >
        {html ? (
          <code className="language-python" style={{ fontFamily: "monospace" }} dangerouslySetInnerHTML={{ __html: html }} />
        ) : (
          <code style={{ fontFamily: "monospace", color: "#d4d4d4" }}>{code}</code>
        )}
      </pre>
    </div>
  );
}

// ── Prose table ───────────────────────────────────────────────────────────
// A Markdown table ("| a | b |" rows, then a "|---|---|" separator) as an HTML
// table. A "|" inside `code` or escaped as "\|" does not split a cell.
export function ProseTable({ text, C, first }) {
  const rows = text.split("\n").map(splitTableRow);
  const isSeparator = (r) => r.every((c) => /^:?-{2,}:?$/.test(c));
  const hasHead = rows.length > 1 && isSeparator(rows[1]);
  const head = hasHead ? rows[0] : null;
  const body = rows.filter((r, k) => !isSeparator(r) && !(hasHead && k === 0));
  const cellStyle = { padding: "7px 12px", borderBottom: `1px solid ${C.border}`, textAlign: "left", verticalAlign: "top" };
  return (
    <div style={{ margin: first ? 0 : "14px 0 0", overflowX: "auto" }}>
      <table style={{ borderCollapse: "collapse", fontSize: 14, color: C.text, lineHeight: 1.6, minWidth: "60%" }}>
        {head && (
          <thead>
            <tr style={{ background: C.surface2 }}>
              {head.map((c, k) => <th key={k} style={{ ...cellStyle, fontWeight: 650 }}>{parseProse(c)}</th>)}
            </tr>
          </thead>
        )}
        <tbody>
          {body.map((r, k) => (
            <tr key={k}>{r.map((c, j) => <td key={j} style={cellStyle}>{parseProse(c)}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ProseCodeBlock({ lang, code, C, index }) {
  const html = useMemo(() => {
    try {
      if (Prism.languages[lang]) {
        return Prism.highlight(code, Prism.languages[lang], lang);
      }
      return null;
    } catch {
      return null;
    }
  }, [code, lang]);

  return (
    <div
      style={{
        margin: index === 0 ? "0 0 4px" : "14px 0 4px",
        borderRadius: 7,
        overflow: "hidden",
        border: `1px solid ${C.border}`,
      }}
    >
      {lang && (
        <div
          style={{
            padding: "3px 10px",
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: "0.07em",
            textTransform: "uppercase",
            color: C.muted,
            background: `linear-gradient(90deg, ${C.surface2} 0%, ${C.surface} 100%)`,
            borderBottom: `1px solid ${C.border}`,
          }}
        >
          {lang}
        </div>
      )}
      <pre
        style={{
          margin: 0,
          padding: "10px 14px",
          fontSize: 13.5,
          lineHeight: 1.6,
          overflowX: "auto",
          background: C.bg,
          color: C.text,
          fontFamily: "monospace",
        }}
      >
        {html ? (
          <code className={`language-${lang}`} dangerouslySetInnerHTML={{ __html: html }} />
        ) : (
          <code>{code}</code>
        )}
      </pre>
    </div>
  );
}

// OpenMAT notebook embedded in a lesson. Loaded on demand, and its cells are
// memoised on the code so re-renders of the lesson keep the cell's output.
const OpenMatNotebookLazy = lazy(() => import("../OpenMatNotebook"));
export function EmbeddedOpenMat({ code, C }) {
  const initialCells = useMemo(() => [{ id: 1, cellTitle: "OpenMAT", prose: [], code }], [code]);
  return (
    <Suspense fallback={<div style={{ padding: 12, fontSize: 13, color: C.muted }}>Loading OpenMAT…</div>}>
      <OpenMatNotebookLazy params={{ initialCells }} />
    </Suspense>
  );
}

// "The math" box: lines inside a ::: math block. "- " lines are a list of
// symbols, an "In code:" line bridges to the code, other lines (usually
// display math) are paragraphs.
export function MathBox({ text, C, first }) {
  const lines = text.split("\n").slice(1);
  const blocks = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { blocks.push(null); continue; }
    const last = blocks[blocks.length - 1];
    if (line.startsWith("- ")) {
      if (last && last.kind === "list") last.items.push(line.slice(2));
      else blocks.push({ kind: "list", items: [line.slice(2)] });
    } else if (/^in code:/i.test(line)) {
      blocks.push({ kind: "code", text: line.replace(/^in code:\s*/i, "") });
    } else if (last && last.kind === "para") {
      last.text += " " + line;
    } else {
      blocks.push({ kind: "para", text: line });
    }
  }
  return (
    <div
      style={{
        margin: first ? "0 0 4px" : "16px 0 4px",
        padding: "12px 16px 12px",
        borderRadius: 10,
        background: C.purpleBg,
        border: `1px solid ${withAlpha(C.purpleBd, "44")}`,
        borderLeft: `4px solid ${C.purple}`,
        color: C.text,
        fontSize: 15,
        lineHeight: 1.7,
      }}
    >
      <span style={{ display: "block", marginBottom: 4, fontSize: 11, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: C.purple }}>
        The math
      </span>
      {blocks.filter(Boolean).map((b, j) =>
        b.kind === "list" ? (
          <ul key={j} style={{ margin: "6px 0 0", paddingLeft: 22, listStyleType: "disc" }}>
            {b.items.map((it, k) => (
              <li key={k} style={{ marginBottom: 3 }}>{parseProse(it)}</li>
            ))}
          </ul>
        ) : b.kind === "code" ? (
          <div key={j} style={{ marginTop: 8, paddingTop: 8, borderTop: `1px dashed ${withAlpha(C.purpleBd, "55")}`, fontSize: 14 }}>
            <span style={{ fontWeight: 700, color: C.purple }}>In code: </span>
            {parseProse(b.text)}
          </div>
        ) : (
          <div key={j} style={{ marginTop: j === 0 ? 0 : 6 }}>{parseProse(b.text)}</div>
        ),
      )}
    </div>
  );
}

// Inline colours for lesson prose; the values come from CSS variables set on
// the prose container, so they follow the light/dark theme.
export const NB_PROSE_CSS = `
.nb-prose strong { color: var(--nb-strong); font-weight: 700; }
.nb-prose li::marker { color: var(--nb-accent); }
.nb-prose p code, .nb-prose li code, .nb-prose div > code {
  color: var(--nb-code); background: var(--nb-code-bg);
  padding: 0.1em 0.35em; border-radius: 4px; font-size: 0.88em;
}
`;
