// Writes dist/app-files.json after a build: every file of the site with its SHA-256 and size.
// The desktop app reads it to fetch only the files it doesn't have (desktop/app/site-content.cjs).
// Runs at the end of `npm run build` and of the desktop builds.
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const dist = path.resolve(process.argv[2] ?? 'dist')
const files = {}
for (const entry of readdirSync(dist, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue
  const full = path.join(entry.parentPath, entry.name), name = path.relative(dist, full).replaceAll('\\', '/')
  if (name === 'app-files.json') continue
  const data = readFileSync(full)
  files[name] = [createHash('sha256').update(data).digest('hex'), data.length]
}
const names = Object.keys(files).sort()
// version.json is new in every build, so it doesn't count: the same content is the same version.
const v = createHash('sha256').update(names.filter(n => n !== 'version.json').map(n => `${n} ${files[n][0]}\n`).join('')).digest('hex').slice(0, 16)
const needs = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).desktopMinimum ?? '0.0.0'
writeFileSync(path.join(dist, 'app-files.json'), JSON.stringify({ v, builtAt: Date.now(), needs, files: Object.fromEntries(names.map(n => [n, files[n]])) }))
console.log(`dist/app-files.json: ${names.length} files, version ${v}`)
