// Plain text helpers for the Python notebook: no React, unit-tested beside
// this file. PythonNotebook.jsx draws; these decide what the text means.

type Cell = { status?: string; executionCount?: number | null }
type Colors = Record<string, string>

// Is this printed line an opencalc figure (JSON the notebook draws)?
export function isFigureOutput(str: unknown): boolean {
  if (typeof str !== "string") return false;
  const trimmed = str.trim();
  return (
    trimmed.startsWith('{"type":"opencalc_figure"') ||
    trimmed.startsWith('{"type": "opencalc_figure"')
  );
}

// Pulls the headline ("ExceptionType: message") out of a Python traceback so
// it can be shown prominently, with the full multi-line traceback available
// but secondary — rather than dumping the raw traceback as the only thing a
// student sees.
export function tracebackHeadline(output: string): string {
  const lines = output.trim().split('\n')
  return lines[lines.length - 1] || output
}

// The traceback of a cell error with Pyodide's own frames removed: only the
// frames in the learner's code (`File "<exec>"`) and the error itself remain.
export function cellTraceback(output: string): string {
  const start = output.indexOf('Traceback (most recent call last):')
  const text = start === -1 ? output.replace(/^[\s\S]*?Error: /, '') : output.slice(start)
  const out: string[] = []
  let keep = true
  for (const line of text.split('\n')) {
    const frame = line.match(/^ {2}File "(.+?)"/)
    if (frame) keep = frame[1] === '<exec>'
    else if (!line.startsWith('    ')) keep = true
    if (keep) out.push(line)
  }
  return out.join('\n').trim()
}

// The line of the learner's code where the error happened, if known.
export function errorLine(output: string): string | null {
  const lines = [...output.matchAll(/File "<exec>", line (\d+)/g)]
  return lines.length ? lines[lines.length - 1][1] : null
}

// A cell that has run and finished without an error.
export function ranWithoutError(cell: Cell): boolean {
  return cell.status === "idle" && cell.executionCount != null;
}

// ── Challenge difficulty color map ────────────────────────────────────────────
export function difficultyStyle(difficulty: string | undefined, C: Colors) {
  if (difficulty === "easy")
    return { bg: C.greenBg, border: C.greenBd, text: C.green };
  if (difficulty === "hard")
    return { bg: C.redBg, border: C.redBd, text: C.red };
  return { bg: C.amberBg, border: C.amberBd, text: C.amber }; // medium default
}

// One row of a Markdown table split into cells.
// table. A "|" inside `code` or escaped as "\|" does not split a cell.
export function splitTableRow(row: string): string[] {
  const cells: string[] = [];
  let cell = "", inCode = false;
  const s = row.trim().replace(/^\|/, "").replace(/\|$/, "");
  for (let k = 0; k < s.length; k++) {
    const ch = s[k];
    if (ch === "\\" && s[k + 1] === "|") { cell += "|"; k++; continue; }
    if (ch === "`") inCode = !inCode;
    if (ch === "|" && !inCode) { cells.push(cell.trim()); cell = ""; continue; }
    cell += ch;
  }
  cells.push(cell.trim());
  return cells;
}

// Rejoin lines broken inside Python string literals due to real \n in JS template literals.
// Handles single-quoted, double-quoted strings. Skips triple-quoted strings (they're fine).
export function fixPythonBrokenStrings(src: string): string {
  const rawLines = src.split(/\r?\n/);
  const out: string[] = [];
  let pending: string | null = null;
  let strCh: string | null = null; // '"' or "'"

  for (const line of rawLines) {
    const working: string = pending !== null ? pending + "\\n" + line : line;
    let inStr = false, ch: string | null = null;
    let i = 0;
    while (i < working.length) {
      const c = working[i];
      if (inStr) {
        if (c === "\\") { i += 2; continue; } // skip escape
        if (c === ch) { inStr = false; ch = null; }
      } else {
        if (c === "#") break; // comment
        // check for triple quote first
        if ((c === '"' || c === "'") && working[i + 1] === c && working[i + 2] === c) {
          // triple-quoted string — find its end (may span actual lines, but those are fine)
          const tripleQ = c + c + c;
          const end = working.indexOf(tripleQ, i + 3);
          if (end !== -1) { i = end + 3; continue; }
          else { i = working.length; break; } // unclosed triple — pass through as-is
        }
        if (c === '"' || c === "'") { inStr = true; ch = c; }
      }
      i++;
    }
    if (inStr) { pending = working; strCh = ch; }
    else { out.push(working); pending = null; strCh = null; }
  }
  if (pending !== null) out.push(pending);
  return out.join("\n");
}
