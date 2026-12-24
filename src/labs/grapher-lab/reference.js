// The reference project, step by step. A step's code says what to add or change; this module works
// out the rest the way a careful programmer would:
//   - which file each piece goes in (layout.js; a step can also say `file`),
//   - `export` in front of every definition another file uses (at the moment it is defined), and
//   - the import lines each file needs after the step.
// The result, expandedOps(i), is what the lesson shows and what "Insert it for me" applies.
import { STEPS } from './curriculum.js'
import { HOME } from './layout.js'
import { applyOp, fileWith, findFunction } from './project.js'
import { bundle, crossUses, importsOf, topNames } from './modules.js'

/** The file a new block goes in: the home of the first name it defines that has one. */
function homeOf(code, step) {
  for (const name of topNames(code)) if (HOME[name]) return HOME[name]
  throw new Error(`${step.id}: ${topNames(code)[0] ?? 'this code'} has no home file. Add it to layout.js.`)
}

const place = (files, op, step) => ({ ...op, file: op.file ?? (op.append !== undefined ? homeOf(op.append, step) : fileWith(files, op.replace)) })

// Every name that some file other than its own ever uses gets exported where it is defined.
let exported = null
function exportedNames() {
  if (exported) return exported
  exported = new Set()
  let files = {}
  for (const step of STEPS) {
    for (const op of step.code) files = applyOp(files, place(files, op, step))
    for (const uses of Object.values(crossUses(files))) for (const name of Object.keys(uses)) exported.add(name)
  }
  return exported
}

const withExports = code => code.replace(/^(?:function\s+|const\s+)([A-Za-z_$][\w$]*)/gm, (line, name) => exportedNames().has(name) ? `export ${line}` : line)

let built = null
function build() {
  if (built) return built
  const snapshots = [{}], expanded = []
  let files = {}
  for (const step of STEPS) {
    const ops = []
    for (const raw of step.code) {
      const op = place(files, raw, step)
      const code = op.append !== undefined ? { append: withExports(op.append) } : { code: withExports(op.code) }
      const full = { ...op, ...code, newFile: op.append !== undefined && !(op.file in files) }
      ops.push(full)
      files = applyOp(files, full)
    }
    // Imports the changed files now need, grouped by the file they come from.
    const imports = []
    for (const [file, uses] of Object.entries(crossUses(files))) {
      const have = new Set(importsOf(files[file]).flatMap(imp => imp.names || []))
      const byHome = {}
      for (const [name, home] of Object.entries(uses)) if (!have.has(name)) (byHome[home] ??= []).push(name)
      for (const [from, names] of Object.entries(byHome)) imports.push({ file, import: names, from })
    }
    for (const op of imports) files = applyOp(files, op)
    expanded.push([...imports, ...ops])
    snapshots.push(files)
  }
  built = { snapshots, expanded, sources: [] }
  return built
}

const trivial = line => !line || /^[)}\]]+[;,)]*$/.test(line) || /^}?\s*else\s*{?$/.test(line) || line.startsWith('//')
const matchesNote = (line, note) => note.length >= 4 && (line === note || line.includes(note) || (note.includes(line) && line.length >= 8))

/**
 * Lines a step adds or changes that no line note explains. Import lines and the export keyword have
 * notes written by the lab, so they never count; nor do closing brackets, else and comments.
 */
export function unexplainedLines(index) {
  const step = STEPS[index], notes = step.explain.map(e => e.code.trim())
  let files = referenceFiles(index)
  const fresh = []
  for (const op of expandedOps(index)) {
    if (op.import) continue
    let lines
    if (op.append !== undefined) lines = op.append.split('\n')
    else {
      const range = findFunction(files[op.file] ?? '', op.replace)
      const old = range ? files[op.file].slice(range[0], range[1]) : ''
      const oldSet = new Set(old.split('\n').map(l => l.trim().replace(/^export\s+/, '')))
      lines = op.code.split('\n').filter(l => !oldSet.has(l.trim().replace(/^export\s+/, '')))
    }
    files = applyOp(files, op)
    for (const raw of lines) {
      const line = raw.trim()
      if (trivial(line) || notes.some(note => matchesNote(line.replace(/^export\s+/, ''), note.replace(/^export\s+/, '')))) continue
      fresh.push(line)
    }
  }
  return fresh
}

/** The operations of step `index` with files, exports and imports filled in. */
export const expandedOps = index => build().expanded[index]
/** The reference files after the first `count` steps. */
export const referenceFiles = count => build().snapshots[count]
/** The reference project after the first `count` steps as one program (for widgets and tests). */
export function referenceSource(count) {
  const b = build()
  return (b.sources[count] ??= bundle(b.snapshots[count]))
}
