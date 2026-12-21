// Sending the bench's table to the Spreadsheet Lab: the table goes on a new sheet at A1, and the
// spreadsheet formulas of the open tool go beside it, live where they only use cells and functions,
// as text where they name a value the learner must fill in (such as t or n).
export const HANDOFF_KEY = 'upskillos.statistics-lab.bench-handoff'

/** True when a formula refers only to cells, functions, numbers and text: it calculates as written. */
export function isLiveFormula(f) {
  if (!/^=/.test(f) || /\s{2,}=/.test(f) || /[^\x20-\x7e]/.test(f)) return false
  const rest = f.slice(1).replace(/"[^"]*"/g, '').replace(/\b[A-Z][A-Z0-9.]*\(/g, '(').replace(/\$?\b[A-Z]{1,3}\$?\d+\b/g, '').replace(/\b(TRUE|FALSE)\b/g, '')
  return !/[A-Za-z_]/.test(rest)
}

/** The rows the Spreadsheet Lab puts on its new sheet: the header, then the data, as cell text. */
export const sheetRows = table => [table.columns.map(asText), ...table.rows.map(r => r.map(c => (c === null ? '' : typeof c === 'number' ? String(c) : asText(c))))]

// Text a spreadsheet would read as something else (a formula, number, date or TRUE) keeps a leading '.
const asText = s => (/^\s*[=+\-]|^\s*\d|^\s*\.\d|^\s*(true|false)\s*$/i.test(s) ? `'${s}` : s)

export function writeHandoff(table, formulas, toolLabel) {
  const payload = {
    name: table.name || 'Data Bench',
    rows: sheetRows(table),
    tool: toolLabel,
    formulas: (formulas ?? []).filter(([, f]) => f).map(([label, f]) => ({ label, formula: f, live: isLiveFormula(f) })),
  }
  localStorage.setItem(HANDOFF_KEY, JSON.stringify(payload))
}
