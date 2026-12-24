// Before the masterclass, a learner's project was one file, grapher.js. This splits a saved grapher.js
// into the files of layout.js, puts export in front of what other files use, and writes the import
// lines, so nobody loses their work. A block whose name has no home goes to leftover.js.
import { FILE_ORDER, HOME } from './layout.js'
import { addImport } from './project.js'
import { crossUses } from './modules.js'

const START = /^(?:export\s+)?(?:function\s*\*?\s*([A-Za-z_$][\w$]*)|(?:const|let|var|class)\s+([A-Za-z_$][\w$]*))/

/** Split one old project text into blocks: [{ name, text }], each with the comment lines just above it. */
function blocks(text) {
  const lines = text.split('\n'), starts = []
  lines.forEach((line, i) => { const m = START.exec(line); if (m) starts.push([i, m[1] || m[2]]) })
  if (!starts.length) return text.trim() ? [{ name: null, text }] : []
  return starts.map(([start, name], k) => {
    let from = start
    while (from > 0 && /^\/\//.test(lines[from - 1])) from--
    if (k === 0) from = 0
    const to = k + 1 < starts.length ? starts[k + 1][0] : lines.length
    let end = to
    if (k + 1 < starts.length) while (end > start + 1 && /^\/\//.test(lines[end - 1])) end--
    return { name, text: lines.slice(from, end).join('\n').trim() }
  })
}

/** { 'calculator.js': ..., ... } from an old single-file project. */
export function splitProject(text) {
  const files = {}
  for (const block of blocks(text)) {
    const file = HOME[block.name] ?? 'leftover.js'
    files[file] = files[file] ? `${files[file]}\n\n${block.text}\n` : `${block.text}\n`
  }
  const ordered = {}
  for (const file of [...FILE_ORDER, 'leftover.js']) if (files[file]) ordered[file] = files[file]
  const uses = crossUses(ordered)
  const shared = new Set(Object.values(uses).flatMap(u => Object.keys(u)))
  for (const file of Object.keys(ordered)) ordered[file] = ordered[file].replace(/^(?:function\s+|const\s+)([A-Za-z_$][\w$]*)/gm, (line, name) => shared.has(name) ? `export ${line}` : line)
  for (const [file, used] of Object.entries(uses)) {
    const byHome = {}
    for (const [name, home] of Object.entries(used)) (byHome[home] ??= []).push(name)
    for (const [from, names] of Object.entries(byHome)) ordered[file] = addImport(ordered[file], names, from)
  }
  return ordered
}
