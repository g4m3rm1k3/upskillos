// Insert Grapher Lab problems (lines of JS object literals) into problems.js, before a marker line.
// Usage: node scripts/grapher-problems.mjs <lines.txt> "<marker line, e.g. '  // Module 7'>"
// Problems whose ids already exist are replaced, so the script can be run again after a fix.
// Afterwards run: npx vitest run src/labs/grapher-lab/problems.test.js
import fs from 'fs'
import path from 'path'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..')
const file = path.join(root, 'src/labs/grapher-lab/problems.js')
const raw = fs.readFileSync(file, 'utf8'), crlf = raw.includes('\r\n')
let lines = raw.replace(/\r\n/g, '\n').split('\n')
const add = fs.readFileSync(process.argv[2], 'utf8').replace(/\r\n/g, '\n').replace(/\n+$/, '').split('\n')
const marker = process.argv[3]
const ids = add.map(l => /id: '([^']+)'/.exec(l)?.[1]).filter(Boolean)
const comments = new Set(add.filter(l => l.trim().startsWith('//')))
lines = lines.filter(l => !ids.some(id => l.includes(`id: '${id}'`)) && !comments.has(l))
const at = lines.indexOf(marker)
if (at < 0) { console.error('Marker not found:', marker); process.exit(1) }
lines.splice(at, 0, ...add)
const text = lines.join('\n')
fs.writeFileSync(file, crlf ? text.replace(/\n/g, '\r\n') : text)
console.log(`Inserted ${ids.length} problems before ${marker.trim()}`)
