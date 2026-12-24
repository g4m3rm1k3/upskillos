// The learner's project is several files that import from each other. This module does what a bundler
// such as Rollup or Vite does before code runs: it checks that every file's imports and exports line up,
// then joins the files into one program, in an order where each file comes after the files it imports.
// The checks are the ones a real JavaScript module system makes, with friendlier messages.
//
// The import syntax the lab reads is the common one: import { a, b } from './file.js'
// Exports are written in front of a definition: export function f() {} or export const T = {}.

const ID_START = /[A-Za-z_$]/
const ID_PART = /[\w$]/
const TOP = /^(?:export\s+)?(?:function\s*\*?\s*([A-Za-z_$][\w$]*)|(?:const|let|var|class)\s+([A-Za-z_$][\w$]*))/gm
const EXPORTED = /^export\s+(?:function\s*\*?\s*|const\s+|let\s+|var\s+|class\s+)([A-Za-z_$][\w$]*)/gm
const IMPORT = /^import\s*\{([^}]*)\}\s*from\s*(['"])\.\/([\w.-]+)\2\s*;?\s*$/

/** Top-level names a file defines (lines that start with function, const, let, var or class). */
export const topNames = text => [...text.matchAll(TOP)].map(m => m[1] || m[2])
/** Names a file exports. */
export const exportsOf = text => [...text.matchAll(EXPORTED)].map(m => m[1])

/** The file's import lines: [{ line, from, names }] plus { line, bad: true } for lines the lab cannot read. */
export function importsOf(text) {
  const out = []
  text.split('\n').forEach((source, line) => {
    if (!/^import\b/.test(source)) return
    const m = IMPORT.exec(source.trim())
    if (!m) { out.push({ line, bad: true, source }); return }
    out.push({ line, from: m[3], names: m[1].split(',').map(s => s.trim()).filter(Boolean) })
  })
  return out
}

/** Tokens without strings and comments: identifiers (kind 'id') and punctuation (kind 'p'). */
function scan(text) {
  const out = [], stack = []
  let i = 0, depth = 0
  const template = k => {
    while (k < text.length) {
      if (text[k] === '\\') { k += 2; continue }
      if (text[k] === '`') { out.push({ kind: 's' }); return k + 1 }
      if (text[k] === '$' && text[k + 1] === '{') { stack.push(depth); return k + 2 }
      k++
    }
    return k
  }
  while (i < text.length) {
    const ch = text[i]
    if (ch === '/' && text[i + 1] === '/') { const end = text.indexOf('\n', i); i = end < 0 ? text.length : end; continue }
    if (ch === '/' && text[i + 1] === '*') { const end = text.indexOf('*/', i + 2); i = end < 0 ? text.length : end + 2; continue }
    if (ch === '"' || ch === "'") {
      i++
      while (i < text.length && text[i] !== ch && text[i] !== '\n') i += text[i] === '\\' ? 2 : 1
      i++; out.push({ kind: 's' }); continue
    }
    if (ch === '`') { i = template(i + 1); continue }
    if (ch === '}' && stack.length && depth === stack[stack.length - 1]) { stack.pop(); i = template(i + 1); continue }
    if (ID_START.test(ch)) { let j = i; while (j < text.length && ID_PART.test(text[j])) j++; out.push({ kind: 'id', v: text.slice(i, j) }); i = j; continue }
    if (/\d/.test(ch)) { let j = i; while (j < text.length && /[\w.]/.test(text[j])) j++; out.push({ kind: 'n' }); i = j; continue }
    if (/\s/.test(ch)) { i++; continue }
    if (ch === '{') depth++
    if (ch === '}') depth--
    const multi = ['=>', '...', '?.'].find(p => text.startsWith(p, i) && !(p === '?.' && /\d/.test(text[i + 2])))
    if (multi) { out.push({ kind: 'p', v: multi === '?.' ? '.' : multi }); i += multi.length; continue }
    out.push({ kind: 'p', v: ch }); i++
  }
  return out
}

const BIND_BEFORE = new Set(['(', ',', '...', '{', '['])

/** Names a file uses, and names it declares anywhere (variables, parameters, functions). */
export function namesIn(text) {
  const tokens = scan(text), used = new Set(), local = new Set()
  const v = k => tokens[k]?.v
  // Collect parameter or destructuring names between an opening bracket at `open` and its match.
  const bindings = (open, close) => {
    let level = 0
    for (let k = open; k < tokens.length; k++) {
      if (['(', '[', '{'].includes(v(k))) level++
      else if ([')', ']', '}'].includes(v(k)) && --level === 0) return k
      else if (tokens[k].kind === 'id' && BIND_BEFORE.has(v(k - 1))) local.add(tokens[k].v)
    }
    return close
  }
  tokens.forEach((token, k) => {
    if (token.kind !== 'id') {
      if (token.v === '=>') {
        if (tokens[k - 1]?.kind === 'id') local.add(v(k - 1))
        else if (v(k - 1) === ')') {
          let level = 0
          for (let j = k - 1; j >= 0; j--) {
            if (v(j) === ')') level++
            else if (v(j) === '(' && --level === 0) { bindings(j); break }
          }
        }
      }
      return
    }
    const name = token.v
    if (['let', 'const', 'var', 'class'].includes(name)) {
      if (tokens[k + 1]?.kind === 'id') local.add(v(k + 1))
      else if (v(k + 1) === '{' || v(k + 1) === '[') bindings(k + 1)
      return
    }
    if (name === 'function') {
      let j = k + 1
      if (v(j) === '*') j++
      if (tokens[j]?.kind === 'id') { local.add(v(j)); j++ }
      if (v(j) === '(') bindings(j)
      return
    }
    if (name === 'catch' && v(k + 1) === '(') { bindings(k + 1); return }
    if (v(k - 1) === '.') return
    if (v(k + 1) === ':' && (v(k - 1) === '{' || v(k - 1) === ',')) return
    used.add(name)
  })
  return { used, local }
}

/** For each file, the names it uses that another file defines: { file: { name: homeFile } }. */
export function crossUses(files) {
  const home = {}
  for (const [file, text] of Object.entries(files)) for (const name of topNames(text)) home[name] ??= file
  const out = {}
  for (const [file, text] of Object.entries(files)) {
    const own = new Set(topNames(text)), { used, local } = namesIn(stripModuleSyntax(text))
    out[file] = {}
    for (const name of used) if (home[name] && home[name] !== file && !own.has(name) && !local.has(name)) out[file][name] = home[name]
  }
  return out
}

/** The file as plain script: import lines blanked (line numbers kept) and export keywords removed. */
export const stripModuleSyntax = text => text.split('\n').map(line => /^import\b/.test(line) ? '' : line.replace(/^export\s+(?=function|const|let|var|class)/, '')).join('\n')

/** Everything wrong with how the files fit together, as [{ file, message }]. Empty when the project is fine. */
export function checkProject(files) {
  const problems = []
  const names = Object.keys(files)
  for (const file of names) {
    try { new Function(stripModuleSyntax(files[file])) } catch (e) { problems.push({ file, message: `${file} has a typo the browser cannot read: ${e.message}. Look near the last lines you typed in ${file}.` }) }
    for (const imp of importsOf(files[file])) if (imp.bad) problems.push({ file, message: `${file}, line ${imp.line + 1}: the lab reads imports written like import { name } from './file.js'. This line is different: ${imp.source.trim()}` })
  }
  if (problems.length) return problems
  const defined = {}
  for (const file of names) for (const name of topNames(files[file])) {
    if (defined[name] && defined[name] !== file) problems.push({ file, message: `${name} is defined in both ${defined[name]} and ${file}. A name lives in one file; delete one of them.` })
    defined[name] ??= file
  }
  const uses = crossUses(files)
  for (const file of names) {
    const imported = new Set()
    for (const imp of importsOf(files[file])) {
      if (!files[imp.from]) { problems.push({ file, message: `${file} imports from './${imp.from}', but there is no file called ${imp.from}.` }); continue }
      const exported = new Set(exportsOf(files[imp.from]))
      for (const name of imp.names) {
        imported.add(name)
        if (!exported.has(name)) problems.push({ file, message: topNames(files[imp.from]).includes(name)
          ? `${file} imports ${name} from ${imp.from}, but ${imp.from} does not export it. Put export in front of its definition in ${imp.from}.`
          : `${file} imports ${name} from ${imp.from}, but ${imp.from} has no ${name}.` })
      }
    }
    for (const [name, home] of Object.entries(uses[file])) if (!imported.has(name)) problems.push({ file, message: `${file} uses ${name}, which lives in ${home}. Add it to the import from './${home}' at the top of ${file}.` })
  }
  return problems
}

/** The files in run order: each file after the files it imports (when imports go in a circle, file order decides). */
export function runOrder(files) {
  const order = [], seen = new Set()
  const visit = file => {
    if (seen.has(file) || !files[file]) return
    seen.add(file)
    for (const imp of importsOf(files[file])) if (!imp.bad) visit(imp.from)
    order.push(file)
  }
  Object.keys(files).forEach(visit)
  return order
}

/** One program from all the files, the way a bundler joins modules into one script. */
export const bundle = files => runOrder(files).map(file => `// ── ${file} ──\n${stripModuleSyntax(files[file])}`).join('\n')

/** Check, then bundle. Returns { source } or { error } with the first problem. Accepts an old single-file project too. */
export function prepare(files) {
  if (typeof files === 'string') files = { 'grapher.js': files }
  const problems = checkProject(files)
  return problems.length ? { error: problems[0].message, problems } : { source: bundle(files) }
}
