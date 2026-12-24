// The learner's project is a set of files, { 'tokens.js': '...', ... }, that grows one step at a time.
// Operations (after reference.js has filled in which file each one goes to):
//   { file, append: code }              add a block at the end of a file (the file is made if new)
//   { file, replace: 'name', code }     swap a top-level function or table for a new version
//   { file, import: [names], from }     add names to the file's import from another file
// Applying steps 1..n gives the reference project after step n, which drives "Insert it for me",
// "Reset to the start of this step", the widgets and the tests.

/** Find `function name(` or `const name =` (with or without export) at the start of a line; return [start, end) of the whole block. */
export function findFunction(source, name) {
  const match = new RegExp(`^(?:export\\s+)?(?:function ${name}\\s*\\(|const ${name}\\s*=)`, 'm').exec(source)
  if (!match) return null
  const open = source.indexOf('{', match.index + match[0].length)
  if (open < 0) return null
  let depth = 0, quote = null
  for (let i = open; i < source.length; i++) {
    const ch = source[i]
    if (quote) {
      if (ch === '\\') i++
      else if (ch === quote) quote = null
      continue
    }
    if (ch === '"' || ch === "'" || ch === '`') quote = ch
    else if (ch === '/' && source[i + 1] === '/') { const nl = source.indexOf('\n', i); i = nl < 0 ? source.length : nl }
    else if (ch === '{') depth++
    else if (ch === '}' && --depth === 0) return [match.index, i + 1]
  }
  return null
}

/** The file that defines `name`, or null. */
export const fileWith = (files, name) => Object.keys(files).find(file => findFunction(files[file], name)) ?? null

/** Add names to a file's import line from `from`, or add a new import line after the others. */
export function addImport(text, names, from) {
  const lines = text.split('\n')
  const pattern = new RegExp(`^import\\s*\\{[^}]*\\}\\s*from\\s*['"]\\./${from.replace(/\./g, '\\.')}['"]`)
  const at = lines.findIndex(line => pattern.test(line))
  if (at >= 0) {
    const have = lines[at].match(/\{([^}]*)\}/)[1].split(',').map(s => s.trim()).filter(Boolean)
    lines[at] = `import { ${[...have, ...names.filter(n => !have.includes(n))].join(', ')} } from './${from}'`
    return lines.join('\n')
  }
  let last = -1
  lines.forEach((line, i) => { if (/^import\b/.test(line)) last = i })
  const line = `import { ${names.join(', ')} } from './${from}'`
  if (last >= 0) { lines.splice(last + 1, 0, line); return lines.join('\n') }
  // No imports yet: after the file's opening comment lines, then a blank line.
  let top = 0
  while (top < lines.length && /^\/\//.test(lines[top])) top++
  lines.splice(top, 0, line, ...(lines[top]?.trim() ? [''] : []))
  return lines.join('\n')
}

/** Apply one operation to the files. Returns new files, or throws if a replace has no target. */
export function applyOp(files, op) {
  const out = { ...files }
  if (op.import) {
    out[op.file] = addImport(out[op.file] ?? '', op.import, op.from)
    return out
  }
  if (op.append !== undefined) {
    const base = (out[op.file] ?? '').replace(/\s+$/, '')
    out[op.file] = base ? `${base}\n\n${op.append.trim()}\n` : `${op.append.trim()}\n`
    return out
  }
  const file = op.file && findFunction(out[op.file] ?? '', op.replace) ? op.file : fileWith(out, op.replace)
  if (!file) throw new Error(`There is no ${op.replace} to change yet.`)
  const range = findFunction(out[file], op.replace)
  out[file] = out[file].slice(0, range[0]) + op.code.trim() + out[file].slice(range[1])
  return out
}

export const applyOps = (files, ops) => ops.reduce(applyOp, files)

/** Lines of `next` that are new compared with `previous` (matched by trimmed text), as a Set of indexes. */
export function newLines(previous, next) {
  const old = new Map()
  for (const line of previous.split('\n')) old.set(line.trim(), (old.get(line.trim()) || 0) + 1)
  const fresh = new Set()
  next.split('\n').forEach((line, i) => {
    const key = line.trim(), left = old.get(key) || 0
    if (left > 0) old.set(key, left - 1)
    else if (key) fresh.add(i)
  })
  return fresh
}

/**
 * The changes from one version of a block to the next, as hunks
 * [{ before, removed, added, at }]: `before` is the index (in the new version) of the last unchanged
 * line above the change, or -1; `at` is where the added lines start in the new version.
 * Lines are compared exactly, by a longest-common-subsequence match.
 */
export function diffLines(oldText, newText) {
  const a = oldText.split('\n'), b = newText.split('\n')
  const n = a.length, m = b.length
  const L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1])
  const hunks = []
  let i = 0, j = 0, current = null, lastSame = -1
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) { if (current) hunks.push(current); current = null; lastSame = j; i++; j++; continue }
    current ??= { before: lastSame, at: j, removed: [], added: [] }
    if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) current.added.push(b[j++])
    else current.removed.push(a[i++])
  }
  if (current) hunks.push(current)
  return hunks
}
