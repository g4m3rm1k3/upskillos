// From the X-ray's raw steps to what the "Look inside" panel shows: each line of the program with its
// pieces in the order Python works them out, what goes into each piece, and a "what comes out?" question.
import { explain, explainLine } from './pyguide.js'

const starts = (a, b) => a.line < b.line || (a.line === b.line && a.col <= b.col)
const ends = (a, b) => a.endLine > b.endLine || (a.endLine === b.endLine && a.endCol >= b.endCol)
export const contains = (a, b) => a !== b && starts(a, b) && ends(a, b)

/** The source text of a step, on one line. */
export function fragment(code, s) {
  const lines = code.split('\n')
  if (s.line === s.endLine) return lines[s.line - 1].slice(s.col, s.endCol)
  return [lines[s.line - 1].slice(s.col), ...lines.slice(s.line, s.endLine - 1), lines[s.endLine - 1].slice(0, s.endCol)].map(t => t.trim()).join(' ')
}

/**
 * [{ line, endLine, text, stores, say, pieces }]: `say` only for a line without pieces. A plain name is
 * not a piece of its own (looking one up is no work), but it is listed among a piece's `inputs`.
 */
export function openLines(code, { steps, lines }) {
  const source = code.split('\n')
  const holds = (l, s) => l.line <= s.line && s.line <= l.endLine
  const pieces = steps.filter(s => s.op !== 'name').map(s => {
    const inside = steps.filter(x => contains(s, x))
    return { ...s, text: fragment(code, s), ...explain(s), inputs: inside.filter(x => !inside.some(y => contains(y, x))).map(x => ({ text: fragment(code, x), value: x.value })) }
  })
  const rows = lines.map(l => ({ ...l, text: source.slice(l.line - 1, l.endLine).join('\n'), pieces: [] }))
  for (const p of pieces) {
    const row = rows.filter(l => holds(l, p)).sort((a, b) => (a.endLine - a.line) - (b.endLine - b.line))[0]
    row?.pieces.push(p)
  }
  for (const row of rows) if (!row.pieces.length) row.say = explainLine(row, row.text)
  return rows
}

/** What kind of thing a value is, in the words the question uses; null when there is nothing to ask. */
export function kindOf(value) {
  if (!value || value.kind === 'none' || value.kind === 'object') return null
  if (value.type === 'DataFrame') return 'a table'
  const truth = value.dtype === 'bool'
  if (value.type === 'Series') return truth ? 'a column of True and False' : value.dtype === 'object' ? 'a column of text' : 'a column of numbers'
  if (value.type === 'array') return value.kind === 'table' ? 'a grid of numbers' : truth ? 'True or False for each item' : 'a list of numbers'
  if (value.type === 'whole number' || value.type === 'number') return 'one number'
  if (value.type === 'True or False') return 'one True or False'
  if (value.type === 'text') return 'a piece of text'
  if (value.type === 'groups') return 'the rows, sorted into groups'
  if (value.type === 'result') return 'a test result with several numbers in it'
  return null
}

// Wrong answers that could be argued to be right are never offered together.
const CLOSE = { 'a list of numbers': ['a column of numbers'], 'a column of numbers': ['a list of numbers'], 'a grid of numbers': ['a table', 'a list of numbers'], 'True or False for each item': ['a column of True and False'] }
const POOL = ['one number', 'a column of numbers', 'a table', 'a column of True and False', 'a list of numbers', 'one True or False']

/** Three choices for "what comes out of this piece?", or null. The same piece always gets the same ones. */
export function question(piece) {
  if (piece.op === 'attribute' || (piece.op === 'call' && piece.name === 'print')) return null
  const right = kindOf(piece.value)
  if (!right) return null
  const wrong = POOL.filter(k => k !== right && !CLOSE[right]?.includes(k))
  const at = (piece.id * 7 + piece.line) % wrong.length
  const options = [wrong[at], wrong[(at + 1) % wrong.length]]
  options.splice((piece.id + piece.line) % 3, 0, right)
  return { right, options }
}
