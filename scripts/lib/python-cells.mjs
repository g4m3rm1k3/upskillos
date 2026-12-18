// Which of a lesson's cells are Python, and what a cell's error means. Used by
// scripts/check_python_cells.mjs; run on its own by python-cells.test.mjs.

// These notebooks keep their cells in the same place, in other languages or for a real desktop.
const OTHER_NOTEBOOKS = new Set([
  'CppNotebook', 'GcodeNotebook', 'JSNotebook', 'NativeRunNotebook', 'OpenMatNotebook',
  'PySideNotebook', 'ScienceNotebook', 'SimNotebook', 'SQLNotebook',
])

const isPython = (cell) =>
  typeof cell?.code === 'string' && cell.startCode === undefined && cell.type !== 'markdown' &&
  ['python', 'py'].includes(String(cell.language ?? 'python').toLowerCase())

/** Every Python cell of a lesson, from any list called `cells` or `initialCells`. */
export function pythonCells(lesson) {
  const cells = []
  const walk = (value) => {
    if (!value || typeof value !== 'object' || OTHER_NOTEBOOKS.has(value.id ?? value.vizId)) return
    for (const [key, child] of Object.entries(value)) {
      if (Array.isArray(child) && (key === 'cells' || key === 'initialCells')) cells.push(...child.filter(isPython))
      walk(child)
    }
  }
  walk(lesson)
  return cells
}

/** Whether the learner has to complete this cell, so that it may stop with an error as it stands. */
export const isUnfinished = (cell) =>
  Boolean(cell.challengeType) || /___|\bTODO\b|\bpass\b|your code/i.test(cell.code)

// `x =`, `return # YOUR CODE HERE` and `x ___ 0` mark a blank that Python can't read as it stands.
const hasUnreadableBlank = ({ code }) => /___|=\s*(#.*)?$|\breturn\s+#/m.test(code)

/**
 * The problem to report for a cell that ended with `error` (Python's text, or null), or null.
 * `earlier` holds the cells above it: a name may come from one that the learner completes first.
 */
export function problemWith(cell, error, earlier = []) {
  if (cell.expectError) return error?.includes(cell.expectError) ? null : `It should end with ${cell.expectError}. It ended with: ${error ? headlineOf(error) : 'no error'}`
  if (!error) return null
  const headline = headlineOf(error)
  if (isUnfinished(cell)) {
    const isUnreadable = /^SyntaxError/.test(headline) && !cell.startsBroken && !hasUnreadableBlank(cell)
    return isUnreadable ? headline : null
  }
  const missing = headline.match(/^NameError: name '(\w+)'/)?.[1]
  const comesLater = missing && earlier.some((other) => isUnfinished(other) && new RegExp(`\\b${missing}\\b`).test(other.code))
  return comesLater ? null : headline
}

const headlineOf = (error) => error.trim().split('\n').pop()
