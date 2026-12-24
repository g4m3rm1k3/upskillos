// The iframe srcdoc for the Vue Studio runtime.
// Receives: postMessage({ type:'run', files: { 'src/App.vue': '...', 'src/main.ts': '...' } })
// Compiles each .vue file via @vue/compiler-sfc (loaded from CDN), resolves imports,
// mounts the app, and sends component tree + console output back to the parent.

const VUE_URL = 'https://cdn.jsdelivr.net/npm/vue@3/dist/vue.esm-browser.js'
const SFC_COMPILER_URL = 'https://cdn.jsdelivr.net/npm/@vue/compiler-sfc@3/dist/compiler-sfc.esm-browser.js'
const SUCRASE_URL = 'https://esm.sh/sucrase@3?bundle'

// Resolve a relative import path against the importer's directory.
// e.g. resolve('./Counter.vue', 'src/components/') → 'src/components/Counter.vue'
function resolvePath(importee, importer) {
  if (!importee.startsWith('.')) return importee
  const dir = importer.includes('/') ? importer.slice(0, importer.lastIndexOf('/') + 1) : ''
  const parts = (dir + importee).split('/')
  const resolved = []
  for (const part of parts) {
    if (part === '..') resolved.pop()
    else if (part !== '.') resolved.push(part)
  }
  return resolved.join('/')
}

export function resolveModulePath(importee, importer, available) {
  const base = resolvePath(importee, importer)
  const candidates = [
    base,
    `${base}.vue`, `${base}.ts`, `${base}.js`,
    `${base}/index.vue`, `${base}/index.ts`, `${base}/index.js`,
  ]
  return candidates.find(candidate => available[candidate])
}

// Rewrite `import ... from 'vue'` and `import ... from './Foo.vue'` in compiled JS.
export function rewriteImports(code, importer, moduleMap) {
  return code
    .replace(/from\s+['"]vue['"]/g, `from '${VUE_URL}'`)
    .replace(/from\s+['"](\.{1,2}\/[^'"]+)['"]/g, (original, specifier) => {
      const resolved = resolveModulePath(specifier, importer, moduleMap)
      return resolved ? `from '${moduleMap[resolved]}'` : original
    })
}

export function computeDependencyGraph(files) {
  const nodes = Object.keys(files).map(filename => ({
    id: filename,
    label: filename.split('/').pop(),
    isEntry: /\/main\.[jt]s$/.test(filename),
  }))
  const edges = []
  for (const [filename, content] of Object.entries(files)) {
    for (const match of content.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
      const target = resolveModulePath(match[1], filename, files)
      if (target) edges.push({ from: filename, to: target })
    }
  }
  return { nodes, edges }
}

export const SANDBOX_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>*,*::before,*::after{box-sizing:border-box}body{margin:0;overflow-x:hidden}</style>
<style id="__vue_styles__"></style>
</head>
<body>
<div id="app"></div>
<p id="__empty__" style="display:none;margin:24px;font:14px/1.6 system-ui,sans-serif;color:#64748b"></p>
<div id="__err__" style="position:fixed;bottom:0;left:0;right:0;background:#fee2e2;color:#991b1b;font:13px/1.5 monospace;padding:8px 12px;display:none;white-space:pre-wrap;z-index:9999;max-height:40%;overflow:auto"></div>
<script>
// The preview is sandboxed without allow-same-origin, so the browser's own
// localStorage and sessionStorage throw a SecurityError when touched. Lessons
// 09 and 12 save to localStorage, so give the preview an in-memory stand-in
// with the same methods: saving works while the preview stays open.
for (const name of ['localStorage', 'sessionStorage']) {
  let works = false
  try { window[name].length; works = true } catch {}
  if (works) continue
  const data = new Map()
  const store = {
    get length() { return data.size },
    key: i => [...data.keys()][i] ?? null,
    getItem: k => (data.has(String(k)) ? data.get(String(k)) : null),
    setItem: (k, v) => { data.set(String(k), String(v)) },
    removeItem: k => { data.delete(String(k)) },
    clear: () => data.clear(),
  }
  try { Object.defineProperty(window, name, { value: store, configurable: true }) } catch {}
}
</script>
<script type="module">
// ── Console intercept ─────────────────────────────────────────────────────────
const _origLog   = console.log
const _origWarn  = console.warn
const _origError = console.error
const _send = (level, args) =>
  parent.postMessage({ type: 'log', level, args: args.map(a => {
    try { return typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a) } catch { return String(a) }
  })}, '*')
console.log   = (...a) => { _origLog(...a);   _send('log',   a) }
console.warn  = (...a) => { _origWarn(...a);  _send('warn',  a) }
console.error = (...a) => { _origError(...a); _send('error', a) }

// ── Error display ─────────────────────────────────────────────────────────────
const errBox = document.getElementById('__err__')
window.onerror = (msg, _src, line, col) => {
  const text = line ? \`\${msg} (line \${line}:\${col})\` : msg
  errBox.textContent = text
  errBox.style.display = 'block'
  parent.postMessage({ type: 'error', message: text }, '*')
  return true
}
window.onunhandledrejection = e => {
  const msg = e.reason?.message ?? String(e.reason)
  errBox.textContent = msg
  errBox.style.display = 'block'
  parent.postMessage({ type: 'error', message: msg }, '*')
}

// ── Vue DevTools hook (must exist before Vue loads) ───────────────────────────
const _devHook = {
  _apps: [],
  enabled: true,
  emit(event, ...args) {
    if (event === 'app:init') {
      _devHook._apps.push(args[0])
      // Snapshot the component tree once on mount
      setTimeout(() => {
        try { parent.postMessage({ type: 'tree', tree: snapshotTree(args[0]._instance) }, '*') } catch(_) {}
      }, 50)
    } else if (event === 'component:updated') {
      try {
        const tree = snapshotTree(args[0])
        if (tree) parent.postMessage({ type: 'reactive-update', tree }, '*')
      } catch(_) {}
    }
  },
  on() {}, off() {}, once() {},
}
window.__VUE_DEVTOOLS_GLOBAL_HOOK__ = _devHook

// Forward user clicks to host — include element info for code-specific explanations
document.addEventListener('click', (e) => {
  const el = e.target
  parent.postMessage({
    type: 'user-click',
    tag: el.tagName?.toLowerCase() ?? 'unknown',
    text: (el.textContent ?? '').slice(0, 60).trim(),
    id: el.id || null,
  }, '*')
}, true)

function snapshotTree(instance) {
  if (!instance) return null
  const name = instance.type?.name ?? instance.type?.__name ?? (instance.type === Object ? 'Anonymous' : 'Component')
  const data = {}
  try {
    if (instance.setupState) {
      for (const [k, v] of Object.entries(instance.setupState)) {
        if (k.startsWith('__')) continue
        try { data[k] = JSON.parse(JSON.stringify(v?.value ?? v)) } catch { data[k] = String(v) }
      }
    }
  } catch(_) {}
  const children = childComponentInstances(instance.subTree).map(snapshotTree).filter(Boolean)
  return { name, data, children }
}

function childComponentInstances(vnode, result = []) {
  if (!vnode) return result
  if (Array.isArray(vnode)) {
    for (const child of vnode) childComponentInstances(child, result)
    return result
  }
  if (vnode.component) {
    result.push(vnode.component)
    return result
  }
  if (Array.isArray(vnode.children)) {
    for (const child of vnode.children) childComponentInstances(child, result)
  }
  return result
}

// ── SFC compiler (loaded on first Run, cached thereafter) ─────────────────────
let compiler = null
async function getCompiler() {
  if (compiler) return compiler
  compiler = await import('${SFC_COMPILER_URL}')
  return compiler
}

// ── Module resolution helpers ─────────────────────────────────────────────────
function resolvePath(importee, importer) {
  if (!importee.startsWith('.')) return importee
  const dir = importer.includes('/') ? importer.slice(0, importer.lastIndexOf('/') + 1) : ''
  const parts = (dir + importee).split('/')
  const resolved = []
  for (const p of parts) {
    if (p === '..') resolved.pop()
    else if (p !== '.') resolved.push(p)
  }
  return resolved.join('/')
}

function resolveModulePath(importee, importer, available) {
  const base = resolvePath(importee, importer)
  const candidates = [
    base,
    \`\${base}.vue\`, \`\${base}.ts\`, \`\${base}.js\`,
    \`\${base}/index.vue\`, \`\${base}/index.ts\`, \`\${base}/index.js\`,
  ]
  return candidates.find(candidate => available[candidate])
}

function rewriteImports(code, importer, moduleMap) {
  const VUE_URL = '${VUE_URL}'
  return code
    .replace(/from\\s+['"]vue['"]/g, \`from '\${VUE_URL}'\`)
    .replace(/from\\s+['"](\\.{1,2}\\/[^'"]+)['"]/g, (original, spec) => {
      const resolved = resolveModulePath(spec, importer, moduleMap)
      const url = resolved ? moduleMap[resolved] : null
      // Return blob URL if found; keep original if not (so error messages are readable)
      return url ? \`from '\${url}'\` : original
    })
}

// Local (non-'vue') import specifiers a compiled file depends on, resolved to
// absolute paths — used to order blob-URL creation by actual dependency edges
// rather than by path depth (two files at the same depth can still import
// each other, e.g. a component importing a same-level composable).
function extractLocalDeps(code, importer, available) {
  const deps = []
  const re = /from\\s+['"](\\.{1,2}\\/[^'"]+)['"]/g
  let m
  while ((m = re.exec(code))) {
    const resolved = resolveModulePath(m[1], importer, available)
    if (resolved) deps.push(resolved)
  }
  return deps
}

// Topological sort (post-order DFS): each file is only pushed after all of
// its local dependencies, so their blob URLs already exist in moduleMap by
// the time this file's imports are rewritten. Falls back gracefully on
// cycles (rare for lesson code) by breaking the cycle at the revisit point.
function topoSortByDeps(compiled) {
  const order = []
  const visited = new Set()
  const visiting = new Set()
  function visit(filename) {
    if (visited.has(filename) || visiting.has(filename) || !compiled[filename]) return
    visiting.add(filename)
    for (const dep of extractLocalDeps(compiled[filename].code, filename, compiled)) {
      visit(dep)
    }
    visiting.delete(filename)
    visited.add(filename)
    order.push(filename)
  }
  for (const filename of Object.keys(compiled)) visit(filename)
  return order
}

// Sucrase: proper TypeScript stripping (loaded lazily on first Run)
let _sucraseTransform = null
async function getStripTS() {
  if (_sucraseTransform) return _sucraseTransform
  try {
    const { transform } = await import('${SUCRASE_URL}')
    _sucraseTransform = (code) => transform(code, { transforms: ['typescript'] }).code
  } catch(_) {
    // Fallback regex stripper if sucrase fails to load
    _sucraseTransform = (code) => {
      let s = code.replace(/^\\s*import\\s+type\\s+[^\\n]+\\n/gm, '')
      s = s.replace(/^\\s*export\\s+type\\s+[^\\n]+\\n/gm, '')
      s = s.replace(/^\\s*(interface|type)\\s+\\w[\\s\\S]*?^}/gm, '')
      s = s.replace(/\\sas\\s+[A-Za-z][\\w<>|&\\[\\]]*(?=[^\\w])/g, '')
      s = s.replace(/:\\s*[A-Za-z][\\w<>\\[\\]|&?,\\s]*(?=\\s*[=,;)\\n{])/g, '')
      s = s.replace(/<[A-Za-z][\\w,\\s<>|&\\[\\]]*>(?=\\s*[(,;\\n])/g, '')
      return s
    }
  }
  return _sucraseTransform
}

// ── Compile + run ─────────────────────────────────────────────────────────────
const blobUrls = []

// A mounted app whose template is empty renders nothing, and a blank white
// pane reads as "the preview is broken". Say what happened instead, and hide
// the note as soon as the app puts anything on the page.
const emptyHint = document.getElementById('__empty__')
let emptyWatch = null
function showEmptyHint() {
  const app = document.getElementById('app')
  const isEmpty = () => !app.textContent.trim() && !app.querySelector('img,svg,canvas,input,button,textarea,select,video,iframe')
  emptyWatch?.disconnect()
  if (!isEmpty()) { emptyHint.style.display = 'none'; return }
  emptyHint.textContent = 'The app is running, but it has drawn nothing yet: its <template> is empty. Put an element inside it in App.vue, for example <h1>Hello</h1>, then press Run.'
  emptyHint.style.display = 'block'
  emptyWatch = new MutationObserver(() => { if (!isEmpty()) { emptyHint.style.display = 'none'; emptyWatch.disconnect() } })
  emptyWatch.observe(app, { childList: true, subtree: true, characterData: true })
}

async function run(files) {
  emptyWatch?.disconnect()
  emptyHint.style.display = 'none'
  // Clean up old blob URLs
  for (const url of blobUrls) URL.revokeObjectURL(url)
  blobUrls.length = 0

  // Reset error display and app mount point
  errBox.style.display = 'none'
  errBox.textContent = ''
  // Unmount tracked Vue apps before replacing the DOM so Vue's scheduler
  // doesn't try to patch elements that are about to be removed.
  for (const app of _devHook._apps) { try { app.unmount() } catch(_) {} }
  _devHook._apps = []
  const oldApp = document.getElementById('app')
  if (oldApp && oldApp.parentNode) {
    const fresh = document.createElement('div')
    fresh.id = 'app'
    oldApp.parentNode.replaceChild(fresh, oldApp)
  }
  document.getElementById('__vue_styles__').textContent = ''

  const [{ parse, compileScript, compileTemplate, compileStyleAsync }, stripTS] = await Promise.all([getCompiler(), getStripTS()])

  // Phase 1a: compile all .vue files → { code, styles }
  const compiled = {} // filename → { code, styles }
  const entryKey = Object.keys(files).find(f => /\\/main\\.[jt]s$/.test(f))

  for (const [filename, source] of Object.entries(files)) {
    if (!filename.endsWith('.vue')) continue
    const id = filename.replace(/[^a-z0-9]/gi, '_')
    const { descriptor, errors } = parse(source, { filename })
    if (errors.length) {
      console.error('Parse error in ' + filename + ': ' + errors[0].message)
      return
    }

    let scriptCode = ''
    if (descriptor.scriptSetup || descriptor.script) {
      const isTS = (descriptor.scriptSetup?.lang ?? descriptor.script?.lang) === 'ts'
      try {
        const result = compileScript(descriptor, {
          id,
          inlineTemplate: true,
          isProd: false,
          sourceMap: false,
        })
        // compileScript preserves TypeScript in output when lang="ts"; strip it
        scriptCode = isTS ? stripTS(result.content) : result.content
      } catch(e) {
        console.error('Compile error in ' + filename + ': ' + e.message)
        return
      }
    }
    // A template-only component is valid Vue. compileScript cannot generate its
    // render function when both script blocks are absent (or empty), so compile
    // the template directly instead of mounting an empty component definition.
    if (!scriptCode && descriptor.template) {
      const result = compileTemplate({
        source: descriptor.template.content,
        filename,
        id,
        scoped: descriptor.styles.some(style => style.scoped),
      })
      if (result.errors.length) {
        console.error('Template compile error in ' + filename + ': ' + result.errors[0])
        return
      }
      const renderCode = result.code.replace('export function render', 'function render')
      scriptCode = renderCode + '\\nexport default { render }'
    }
    // A completely empty SFC still needs a valid module.
    if (!scriptCode) scriptCode = 'export default {}'

    // The browser compiler normally relies on a bundler plugin to attach the
    // scope id. The studio is that bundler, so attach it before creating the
    // module blob or <style scoped> selectors will never match the template.
    if (descriptor.styles.some(style => style.scoped)) {
      scriptCode = scriptCode.replace('export default', 'const __sfc__ =')
      scriptCode += '\\n__sfc__.__scopeId = "data-v-' + id + '"\\nexport default __sfc__'
    }

    const styleTexts = []
    for (const style of descriptor.styles) {
      try {
        const r = await compileStyleAsync({ source: style.content, id, filename, scoped: style.scoped ?? false })
        if (r.errors.length) console.warn('Style warning in ' + filename + ': ' + r.errors[0])
        else styleTexts.push(r.code)
      } catch(_) {}
    }

    compiled[filename] = { code: scriptCode, styles: styleTexts }
  }

  // Phase 1b: compile non-entry .ts/.js helper files
  for (const [filename, source] of Object.entries(files)) {
    if (filename === entryKey) continue
    if (!filename.endsWith('.ts') && !filename.endsWith('.js')) continue
    compiled[filename] = { code: filename.endsWith('.ts') ? stripTS(source) : source, styles: [] }
  }

  // Phase 2: create blob URLs.
  // Order by actual import dependencies (topological sort) so that every
  // leaf module already has a blob URL in moduleMap before the files that
  // import it get their imports rewritten — this holds regardless of path
  // depth, including two files at the same depth importing each other.
  const moduleMap = {}
  const depthSorted = topoSortByDeps(compiled)

  for (const filename of depthSorted) {
    const { code, styles } = compiled[filename]
    document.getElementById('__vue_styles__').textContent += styles.join('\\n')
    const rewritten = rewriteImports(code, filename, moduleMap)
    const url = URL.createObjectURL(new Blob([rewritten], { type: 'text/javascript' }))
    blobUrls.push(url)
    moduleMap[filename] = url
  }

  // Phase 3: run the entry file
  if (!entryKey) { console.error('No main.ts or main.js found'); return }
  let entryCode = files[entryKey]
  if (entryKey.endsWith('.ts')) entryCode = stripTS(entryCode)
  entryCode = rewriteImports(entryCode, entryKey, moduleMap)

  const entryUrl = URL.createObjectURL(new Blob([entryCode], { type: 'text/javascript' }))
  blobUrls.push(entryUrl)

  try {
    await import(entryUrl)
    showEmptyHint()
    parent.postMessage({ type: 'ready' }, '*')
  } catch(e) {
    console.error(e.message ?? String(e))
  }
}

// ── Message listener ──────────────────────────────────────────────────────────
window.addEventListener('message', ({ data }) => {
  if (data?.type === 'run') run(data.files).catch(e => console.error(String(e)))
})

parent.postMessage({ type: 'sandbox-ready' }, '*')
</script>
</body>
</html>`
