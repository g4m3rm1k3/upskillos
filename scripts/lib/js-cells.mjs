// The JavaScript notebook cells in a lesson.

// Same "cells"/"initialCells" walk as check_python_cells.mjs, but picks out
// the opposite cell shape: a "startCode" field marks a JS sandbox cell
// (Python cells use "code" with no "startCode" — see that script).
export function extractJsCells(lesson) {
  const cells = []
  function walk(value, key) {
    if (value == null || typeof value !== 'object') return
    if (Array.isArray(value)) {
      if (key === 'cells' || key === 'initialCells') {
        for (const item of value) {
          if (item && (typeof item.startCode === 'string' || item.checks)) cells.push(item)
        }
      }
      value.forEach(v => walk(v, key))
      return
    }
    for (const [k, v] of Object.entries(value)) walk(v, k)
  }
  walk(lesson, null)
  return cells
}

/** What to call a cell in a report. */
export const cellName = (cell) =>
  cell.cellTitle ?? cell.id ?? cell.instruction?.split('\n')[0].replace(/^#+\s*/, '') ?? '?'
