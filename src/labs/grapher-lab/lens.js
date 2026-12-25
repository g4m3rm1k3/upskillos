// "Open in CodeLens": a step's code as a small program that CodeLens can step through and chart.
// It holds the functions the step adds or changes, every earlier function they need (and only
// those), and a console.log of one of the step's example calls, so there is something to run.
// Comments: the step's line notes are written into the code as // comments above the lines they
// explain, the same comments the Copy button puts in the code to type.
import { STEPS } from './curriculum.js'
import { namesIn, topNames } from './modules.js'
import { referenceSource } from './reference.js'
import { sendToCodeLens } from '../codelens/handoff.js'
import { CALLS, LONG } from './lens-calls.js'

// What the lab gives every program (runner-core.js), written as plain code CodeLens can run: the
// view, the theme's colours, and a drawing context that writes down each call instead of drawing.
const LAB_GIVES = `const view = { xmin: -10, xmax: 10, ymin: -6.25, ymax: 6.25, width: 640, height: 400 }
const canvas = { width: 640, height: 400 }
const colors = { bg: '#fff', grid: '#e5e7eb', axis: '#6b7280', text: '#374151', ink: '#111827', curves: ['#2563eb', '#dc2626', '#16a34a', '#7c3aed', '#ea580c', '#0d9488'] }
function recorder(ops) {
  const note = name => (...args) => { ops.push([name, ...args]) }
  const methods = ['beginPath', 'closePath', 'moveTo', 'lineTo', 'arc', 'quadraticCurveTo', 'bezierCurveTo', 'rect', 'stroke', 'fill', 'fillRect', 'strokeRect', 'clearRect', 'fillText', 'save', 'restore', 'setLineDash', 'translate', 'scale', 'rotate', 'clip', 'drawImage', 'putImageData']
  const c = { ops: ops, measureText: text => ({ width: 7 * String(text).length }) }
  for (const m of methods) c[m] = note(m)
  return c
}
const ctx = recorder([])
function record(draw) { const ops = []; draw(recorder(ops)); return ops }
function animate(count, draw) { for (let i = 0; i < count; i = i + 1) draw(recorder([]), i); return count }`

const DEFINES =/^(?:function\s*\*?\s*([A-Za-z_$][\w$]*)|(?:const|let|var|class)\s+([A-Za-z_$][\w$]*))/

/** A bundled program split into its top-level definitions, in order: [{ name, text }]. */
export function definitions(source) {
  const out = []
  let current = null
  for (const line of source.split('\n')) {
    const m = DEFINES.exec(line)
    if (m) { current = { name: m[1] || m[2], lines: [line] }; out.push(current); continue }
    if (/^\/\/ ──/.test(line)) { current = null; continue }
    if (current) current.lines.push(line)
  }
  return out.map(d => ({ name: d.name, text: d.lines.join('\n').replace(/\s+$/, '') }))
}

/** Markdown and maths notation in a note, as plain text for a code comment. */
export const plainNote = text => text
  .replace(/\$([^$]+)\$/g, '$1').replace(/\\[a-z]+\{([^}]*)\}/gi, '$1').replace(/\\([a-z]+)/gi, '$1')
  .replace(/\*\*([^*]+)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1').replace(/\s+/g, ' ').trim()

/** Break a note into comment lines of about `width` characters, indented like the code line. */
function commentLines(note, indent, width = 64) {
  const words = plainNote(note).split(' '), lines = []
  let line = ''
  for (const word of words) {
    if (line && (indent + '// ' + line + ' ' + word).length > width) { lines.push(line); line = word } else line = line ? `${line} ${word}` : word
  }
  if (line) lines.push(line)
  return lines.map(l => `${indent}// ${l}`)
}

/**
 * Code with each explained line's note written above it as // comments (each note used once).
 * Returns the text and, for each of its lines, the index of the code line it is or comments on,
 * so highlights of new lines can follow their comments.
 */
export function commented(code, explain = []) {
  const notes = explain.map(e => ({ code: e.code.trim(), meaning: e.meaning, used: false }))
  const lines = [], origin = []
  code.split('\n').forEach((line, i) => {
    const text = line.trim()
    const note = text && notes.find(n => !n.used && (n.code === text || (n.code.length >= 8 && text.includes(n.code))))
    if (note) {
      note.used = true
      for (const c of commentLines(note.meaning, line.match(/^\s*/)[0])) { lines.push(c); origin.push(i) }
    }
    lines.push(line); origin.push(i)
  })
  return { text: lines.join('\n'), origin }
}
export const withComments = (code, explain) => commented(code, explain).text

/** The call CodeLens runs for a step: a shorter example where lens-calls.js names one, else its first try-it call or check. */
export const lensCall = step => CALLS[step.id] ?? step.tryIt?.[0] ?? step.checks?.[0]?.call ?? ''
/** True when every example of the step is longer than CodeLens steps through (it shows the first 25,000 steps). */
export const lensIsLong = step => LONG.has(step.id)

/** The program for step `index`: the earlier functions it needs, its own code (with comments), and a call. */
export function lensProgram(index, call = lensCall(STEPS[index])) {
  const step = STEPS[index]
  const defs = definitions(`${LAB_GIVES}\n${referenceSource(index + 1)}`)
  const byName = new Map(defs.map(d => [d.name, d]))
  const own = step.code.map(op => op.append ?? op.code ?? '').join('\n')
  const mine = new Set([...topNames(own), ...step.code.filter(op => op.replace).map(op => op.replace)])
  const want = new Set()
  const queue = [...mine, ...namesIn(`${own}\n${call}`).used]
  while (queue.length) {
    const name = queue.pop()
    if (want.has(name) || !byName.has(name)) continue
    want.add(name)
    queue.push(...namesIn(byName.get(name).text).used)
  }
  const body = defs.filter(d => want.has(d.name)).map(d => mine.has(d.name) ? withComments(d.text, step.explain) : d.text).join('\n\n')
  const header = `// ${step.title}: ${plainNote(step.objective)}\n// The step's own code is commented line by line; the functions without comments come from earlier steps.`
  return `${header}\n\n${body}${call ? `\n\n// One of the step's examples:\nconsole.log(${call})` : ''}\n`
}

/** Send step `index` to CodeLens, with a way back to this step. */
export function openStepInCodeLens(index, call) {
  sendToCodeLens(lensProgram(index, call), 'js', { path: `#/lab/grapher-lab?step=${STEPS[index].id}`, label: 'Back to Grapher Lab' })
}
