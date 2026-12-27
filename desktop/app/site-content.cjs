// The lessons, labs and pages the desktop app shows, kept as new as upskillos.io.
//
// The exe carries a full copy of the site ("bundled"), so it works with no internet from the first
// start. While it runs, update() compares that copy with the site's app-files.json (path, SHA-256
// and size of every file, written by scripts/write-site-manifest.mjs) and downloads only the files
// it doesn't have. The new copy is used from the next start, never in the middle of a session.
//
// A new copy has to prove itself: main.cjs calls confirm() once the app has drawn its header, and
// revert() when it hasn't. A copy that was started twice without a confirm() is dropped too, and
// its version is not tried again. The app then runs the last good copy, or the bundled one.
//
// Pages keep their address (opencalc://app/), so saved progress is the same in every copy.
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')

const MANIFEST = 'app-files.json'
const SHA = /^[0-9a-f]{64}$/
const AT_ONCE = 8

const numbers = (v) => String(v ?? '').split('.').map((n) => parseInt(n, 10) || 0)
function olderThan(a, b) {
  const [x, y] = [numbers(a), numbers(b)]
  for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) < (y[i] ?? 0)
  return false
}

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch { return null }
}

// Written beside its final name first, so a crash can't leave half a file under the real one.
function writeWhole(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(`${file}.part`, data)
  fs.renameSync(`${file}.part`, file)
}

function valid(manifest) {
  return !!manifest && typeof manifest.v === 'string' && /^[\w-]{6,64}$/.test(manifest.v) && Number.isFinite(manifest.builtAt)
    && !!manifest.files?.['index.html']
    && Object.values(manifest.files).every((f) => Array.isArray(f) && SHA.test(f[0]) && Number.isInteger(f[1]))
}

/** @param {{ bundledDir: string, storeDir: string, site: string, appVersion: string, fetch: typeof fetch }} options */
function createSiteContent({ bundledDir, storeDir, site, appVersion, fetch }) {
  const stateFile = path.join(storeDir, 'state.json')
  const manifestFile = (v) => path.join(storeDir, 'manifests', `${v}.json`)
  // The extension stays, because it decides the type the page is told.
  const storeFile = (name, sha) => path.join(storeDir, 'files', sha + (/\.[a-z0-9]{1,8}$/i.exec(name)?.[0] ?? ''))

  const bundled = readJson(path.join(bundledDir, MANIFEST))
  const bundledBySha = new Map(Object.entries(valid(bundled) ? bundled.files : {}).map(([name, [sha]]) => [sha, name]))
  let state = { good: null, next: null, tries: 0, bad: [], ...readJson(stateFile) }
  let active = null   // the manifest in use, or null for the bundled copy
  let busy = false

  const save = () => writeWhole(stateFile, JSON.stringify(state))
  const local = (name, [sha, size]) => {
    if (bundledBySha.has(sha)) return path.join(bundledDir, bundledBySha.get(sha))
    const file = storeFile(name, sha)
    try { return fs.statSync(file).size === size ? file : null } catch { return null }
  }
  // A stored copy is usable when it is whole and newer than the one in the exe.
  const usable = (v) => {
    const manifest = v && readJson(manifestFile(v))
    if (!valid(manifest) || (bundled && manifest.builtAt <= bundled.builtAt)) return null
    return Object.entries(manifest.files).every(([name, f]) => local(name, f)) ? manifest : null
  }
  const reject = (v) => { state = { ...state, next: null, tries: 0, bad: [...state.bad.filter((b) => b !== v), v].slice(-20) } }

  function start() {
    if (state.next) {
      const manifest = usable(state.next)
      if (manifest && state.tries < 2) {
        state.tries += 1; active = manifest; save()
        return
      }
      if (manifest) reject(state.next); else state = { ...state, next: null, tries: 0 }
    }
    active = usable(state.good)
    if (!active) state.good = null
    if (fs.existsSync(stateFile)) save()
  }

  function confirm() {
    if (!state.next || active?.v !== state.next) return
    state = { ...state, good: state.next, next: null, tries: 0 }
    save(); clean()
  }

  /** Leaves a copy that didn't work. True when there was one to leave, so the page must be reloaded. */
  function revert() {
    if (!state.next || active?.v !== state.next) return false
    reject(state.next); active = usable(state.good); save()
    return true
  }

  // Removes stored files that no copy needs any more.
  function clean() {
    const keep = new Set(['state.json'])
    for (const v of [state.good, state.next].filter(Boolean)) {
      keep.add(path.basename(manifestFile(v)))
      for (const [name, [sha]] of Object.entries(readJson(manifestFile(v))?.files ?? {})) keep.add(path.basename(storeFile(name, sha)))
    }
    for (const folder of ['files', 'manifests']) {
      const dir = path.join(storeDir, folder)
      for (const f of fs.existsSync(dir) ? fs.readdirSync(dir) : []) if (!keep.has(f)) fs.rmSync(path.join(dir, f), { force: true })
    }
  }

  /** The file on disk for a path of the site, such as 'assets/index.js'. */
  function resolve(name) {
    const file = name || 'index.html'
    const entry = active?.files && Object.hasOwn(active.files, file) ? active.files[file] : null
    if (entry) return local(file, entry)
    if (active) return null
    const full = path.join(bundledDir, file)
    return full.startsWith(bundledDir + path.sep) ? full : null
  }

  async function get(name, version) {
    const url = new URL(name.split('/').map(encodeURIComponent).join('/'), site)
    url.searchParams.set('v', version)
    const response = await fetch(url.href, { cache: 'no-store' })
    if (!response.ok) throw new Error(`${name}: ${response.status}`)
    return Buffer.from(await response.arrayBuffer())
  }

  /** Fetches the site's newest copy for the next start. Never throws: offline just means "not now". */
  async function update() {
    if (busy) return { ok: false, reason: 'busy' }
    busy = true
    try {
      const manifest = JSON.parse((await get(MANIFEST, String(Date.now()))).toString('utf8'))
      if (!valid(manifest)) return { ok: false, reason: 'not a list of files' }
      if (olderThan(appVersion, manifest.needs)) return { ok: false, reason: 'needs a newer app', needs: manifest.needs }
      const now = active ?? bundled
      if ([now?.v, state.next, ...state.bad].includes(manifest.v) || (now && manifest.builtAt <= now.builtAt)) return { ok: true, changed: 0 }

      const wanted = new Map()
      for (const [name, f] of Object.entries(manifest.files)) if (!local(name, f)) wanted.set(storeFile(name, f[0]), [name, f])
      const queue = [...wanted]
      await Promise.all(Array.from({ length: AT_ONCE }, async () => {
        for (let job = queue.pop(); job; job = queue.pop()) {
          const [file, [name, [sha]]] = job
          try {
            const data = await get(name, manifest.v)
            // Also what happens when the site is replaced by a newer build half way: try again later.
            if (crypto.createHash('sha256').update(data).digest('hex') !== sha) throw new Error(`${name} is not the file on the list`)
            writeWhole(file, data)
          } catch (e) { queue.length = 0; throw e }
        }
      }))
      writeWhole(manifestFile(manifest.v), JSON.stringify(manifest))
      state = { ...state, next: manifest.v, tries: 0 }; save()
      return { ok: true, changed: wanted.size }
    } catch (e) {
      return { ok: false, reason: String(e?.message ?? e) }
    } finally { busy = false }
  }

  const info = () => ({ from: active ? 'site' : 'app', v: (active ?? bundled)?.v ?? null, builtAt: (active ?? bundled)?.builtAt ?? null, waiting: !!state.next && active?.v !== state.next })
  return { start, confirm, revert, resolve, update, info }
}

module.exports = { createSiteContent }
