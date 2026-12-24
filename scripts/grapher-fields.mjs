// Add teaching fields (recall, project, proof, explainBack, ...) to Grapher Lab steps.
// Usage: node scripts/grapher-fields.mjs <fields.json>
// fields.json: { "<step id>": { "<field>": <value>, ... }, ... }
// Each field is written as `field: <JSON>,` just before the step's `code: [`. A field the step already
// has is an error, so nothing is written twice. Afterwards run: npx vitest run src/labs/grapher-lab
import fs from 'fs'
import path from 'path'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..')
const dir = path.join(root, 'src/labs/grapher-lab/steps')
const additions = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))

for (const file of fs.readdirSync(dir)) {
  const full = path.join(dir, file)
  const raw = fs.readFileSync(full, 'utf8'), crlf = raw.includes('\r\n')
  let text = raw.replace(/\r\n/g, '\n'), changed = false
  for (const [id, fields] of Object.entries(additions)) {
    const at = text.indexOf(`id: '${id}'`)
    if (at < 0) continue
    const nextStep = text.indexOf('\n  {\n    id:', at + 1)
    const block = text.slice(at, nextStep < 0 ? text.length : nextStep)
    const code = text.indexOf('\n    code: [', at)
    if (code < 0 || (nextStep >= 0 && code > nextStep)) throw new Error(`${id}: no code: [ found`)
    for (const field of Object.keys(fields)) if (new RegExp(`\\n    ${field}: `).test(block)) throw new Error(`${id} already has ${field}`)
    const lines = Object.entries(fields).map(([field, value]) => `\n    ${field}: ${JSON.stringify(value)},`).join('')
    text = text.slice(0, code) + lines + text.slice(code)
    changed = true
    delete additions[id]
  }
  if (changed) fs.writeFileSync(full, crlf ? text.replace(/\n/g, '\r\n') : text)
}
const left = Object.keys(additions)
if (left.length) { console.error('Steps not found:', left.join(', ')); process.exit(1) }
console.log('Fields added.')
