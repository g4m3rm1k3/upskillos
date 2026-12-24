// Add line notes to Grapher Lab steps, in the order the lines appear in the step's code.
// Usage: node scripts/grapher-notes.mjs <notes.json>
// notes.json: { "<step id>": [["<code line>", "<meaning>"], ...], ... }
// Each existing note is one source line inside `explain: [ ... ]`; new notes are written the same way.
// Afterwards run: npx vitest run src/labs/grapher-lab
import fs from 'fs'
import path from 'path'
import { pathToFileURL } from 'url'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..')
const lab = path.join(root, 'src/labs/grapher-lab')
const { STEPS } = await import(pathToFileURL(path.join(lab, 'curriculum.js')))
const additions = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))
const quote = s => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`

for (const file of fs.readdirSync(path.join(lab, 'steps'))) {
  const full = path.join(lab, 'steps', file)
  const raw = fs.readFileSync(full, 'utf8'), crlf = raw.includes('\r\n')
  let text = raw.replace(/\r\n/g, '\n'), changed = false
  for (const [id, notes] of Object.entries(additions)) {
    const at = text.indexOf(`id: '${id}'`)
    if (at < 0) continue
    const step = STEPS.find(s => s.id === id)
    const code = step.code.map(op => op.append ?? op.code).join('\n')
    for (const [line] of notes) if (!code.includes(line.trim())) throw new Error(`${id}: the code has no line ${line}`)
    const start = text.indexOf('explain: [', at), end = text.indexOf('\n    ],', start)
    const lines = text.slice(start, end).split('\n').slice(1)
    const entries = lines.map((source, i) => ({ source, code: step.explain[i].code.trim() }))
    for (const [line, meaning] of notes) entries.push({ source: `      { code: ${quote(line.trim())}, meaning: ${quote(meaning)} },`, code: line.trim() })
    const position = c => { const k = code.indexOf(c); return k < 0 ? Infinity : k }
    entries.sort((a, b) => position(a.code) - position(b.code))
    text = text.slice(0, start) + 'explain: [\n' + entries.map(e => e.source).join('\n') + text.slice(end)
    changed = true
    delete additions[id]
  }
  if (changed) fs.writeFileSync(full, crlf ? text.replace(/\n/g, '\r\n') : text)
}
const left = Object.keys(additions)
if (left.length) { console.error('Steps not found:', left.join(', ')); process.exit(1) }
console.log('Notes added.')
