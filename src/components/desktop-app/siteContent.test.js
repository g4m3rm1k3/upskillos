// The desktop app's self-updating pages (desktop/app/site-content.cjs), on real files in a temporary folder.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'

const { createSiteContent } = createRequire(import.meta.url)(path.resolve('desktop/app/site-content.cjs'))
const sha = text => createHash('sha256').update(text).digest('hex')
const manifest = (v, builtAt, pages, needs = '0.0.0') => ({ v, builtAt, needs, files: Object.fromEntries(Object.entries(pages).map(([n, t]) => [n, [sha(t), Buffer.byteLength(t)]])) })

let root, bundledDir, asked, site
const OLD = { 'index.html': 'old page', 'assets/same.js': 'same', 'assets/Lesson 1 é.md': 'lesson' }
const NEW = { 'index.html': 'new page', 'assets/same.js': 'same', 'assets/Lesson 1 é.md': 'lesson, better' }
const publish = (pages, list) => { site = { ...pages, 'app-files.json': JSON.stringify(list) } }
const open = (appVersion = '0.1.9') => {
  const content = createSiteContent({ bundledDir, storeDir: path.join(root, 'store'), site: 'https://site.test/', appVersion,
    fetch: async url => {
      const name = decodeURIComponent(new URL(url).pathname.slice(1)); asked.push(name)
      return name in site ? new Response(site[name]) : new Response('', { status: 404 })
    } })
  content.start()
  return content
}
const page = (content, name = 'index.html') => fs.readFileSync(content.resolve(name), 'utf8')

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'site-content-')); bundledDir = path.join(root, 'dist'); asked = []
  for (const [n, t] of Object.entries(OLD)) { fs.mkdirSync(path.dirname(path.join(bundledDir, n)), { recursive: true }); fs.writeFileSync(path.join(bundledDir, n), t) }
  fs.writeFileSync(path.join(bundledDir, 'app-files.json'), JSON.stringify(manifest('version-1', 100, OLD)))
  publish(NEW, manifest('version-2', 200, NEW))
})
afterEach(() => fs.rmSync(root, { recursive: true, force: true }))

it('fetches only the changed files and uses them from the next start', async () => {
  const first = open()
  expect(await first.update()).toEqual({ ok: true, changed: 2 })
  expect(asked).not.toContain('assets/same.js')
  expect(page(first)).toBe('old page')            // nothing changes under a learner's hands
  const second = open(); second.confirm()
  expect(page(second)).toBe('new page')
  expect(page(second, 'assets/same.js')).toBe('same')
  expect(page(second, 'assets/Lesson 1 é.md')).toBe('lesson, better')
  expect(second.info()).toMatchObject({ from: 'site', v: 'version-2' })
  expect(await second.update()).toEqual({ ok: true, changed: 0 })
  expect(page(open())).toBe('new page')
})

it('goes back when the new pages do not open, and does not try them again', async () => {
  await open().update()
  const broken = open()
  expect(broken.revert()).toBe(true)
  expect(page(broken)).toBe('old page')
  expect(await broken.update()).toEqual({ ok: true, changed: 0 })
  expect(page(open())).toBe('old page')
})

it('gives up on new pages that never got as far as opening twice', async () => {
  await open().update()
  open(); open()
  expect(page(open())).toBe('old page')
})

it('keeps what it has when offline, when a file is wrong, and when the pages need a newer app', async () => {
  site = {}
  expect((await open().update()).ok).toBe(false)
  publish({ ...NEW, 'index.html': 'something else' }, manifest('version-2', 200, NEW))
  expect((await open().update()).ok).toBe(false)
  publish(NEW, manifest('version-2', 200, NEW, '0.1.10'))
  expect(await open('0.1.9').update()).toMatchObject({ ok: false, needs: '0.1.10' })
  expect(page(open())).toBe('old page')
})

it('prefers the exe when it is newer than the stored pages, and survives a deleted file', async () => {
  await open().update(); open().confirm()
  const stored = path.join(root, 'store', 'files'); fs.rmSync(path.join(stored, fs.readdirSync(stored)[0]))
  expect(page(open())).toBe('old page')
  await open().update(); open().confirm()
  expect(page(open())).toBe('new page')
  fs.writeFileSync(path.join(bundledDir, 'app-files.json'), JSON.stringify(manifest('version-3', 300, OLD)))
  expect(page(open())).toBe('old page')
})

it('never leaves its own folder', () => {
  const content = open()
  expect(content.resolve('../store/state.json')).toBeNull()
  expect(content.resolve('')).toBe(path.join(bundledDir, 'index.html'))
})

it('the list of files names the same content the same way, whatever version.json says', () => {
  const list = () => { execFileSync(process.execPath, ['scripts/write-site-manifest.mjs', bundledDir]); return JSON.parse(fs.readFileSync(path.join(bundledDir, 'app-files.json'), 'utf8')) }
  fs.writeFileSync(path.join(bundledDir, 'version.json'), '1'); const a = list()
  fs.writeFileSync(path.join(bundledDir, 'version.json'), '2'); const b = list()
  expect(a.v).toBe(b.v); expect(a.files['assets/same.js']).toEqual([sha('same'), 4])
  fs.writeFileSync(path.join(bundledDir, 'index.html'), 'x'); expect(list().v).not.toBe(a.v)
})
