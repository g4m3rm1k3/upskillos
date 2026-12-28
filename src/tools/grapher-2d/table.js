// A table of points: reading what is typed or pasted, and the window that shows all of it.
export const EMPTY_ROWS = Array.from({ length: 4 }, () => ['', ''])

/** A cell as a number: 1.5, −2, 1/3, 2e3. NaN when it isn't one. */
export function readCell(cell) {
  const text = String(cell ?? '').trim().replace(/[−–—]/g, '-')
  const parts = text.split('/').map(part => /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(part.trim()) ? Number(part) : NaN)
  return parts.length === 2 ? parts[0] / parts[1] : parts.length === 1 ? parts[0] : NaN
}

/** The rows that are complete, as [x, y], in the order of the table. */
export const pointsOf = rows => (rows ?? []).map(row => row.map(readCell)).filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y))

/** Rows copied from a spreadsheet, a CSV file or plain text. Headings are left out. Null if it isn't a table. */
export function readPaste(text) {
  const rows = text.trim().split(/\r?\n/).map(line => {
    const mark = ['\t', ';', ','].find(m => line.includes(m))
    return (mark ? line.split(mark) : line.trim().split(/\s+/)).map(cell => cell.trim().replace(/^"|"$/g, ''))
  })
  const good = rows.filter(row => row.length >= 2 && Number.isFinite(readCell(row[0])) && Number.isFinite(readCell(row[1]))).map(row => row.slice(0, 2))
  return good.length ? good : null
}

/** A round step that gives about ten lines. */
function niceStep(span) {
  const rough = span / 10, power = 10 ** Math.floor(Math.log10(rough))
  return Number(([1, 2, 5, 10].find(n => n * power >= rough * 0.999) * power).toPrecision(6))
}

/** A window with every point in it, and some room round the edge. */
export function windowFor(points) {
  const side = values => {
    const low = Math.min(...values), high = Math.max(...values)
    const room = high > low ? (high - low) * 0.1 : Math.abs(low) * 0.1 || 1
    const step = niceStep(high - low + 2 * room)
    const tidy = n => Number(n.toPrecision(12))
    return { min: tidy(Math.floor((low - room) / step) * step), max: tidy(Math.ceil((high + room) / step) * step), step }
  }
  const x = side(points.map(p => p[0])), y = side(points.map(p => p[1]))
  return { xMin: x.min, xMax: x.max, xStep: x.step, yMin: y.min, yMax: y.max, yStep: y.step }
}

export const outside = (points, s) => points.filter(([x, y]) => x < s.xMin || x > s.xMax || y < s.yMin || y > s.yMax).length
