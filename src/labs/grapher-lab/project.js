// The learner's project, grapher.js, grows one step at a time. Each step's code is a list of
// operations: { append: code } adds a block at the end; { replace: 'name', code } swaps the
// top-level function called `name` for a new version. Applying steps 1..n gives the reference
// project after step n, which drives "Insert it for me", "Reset to the start of this step",
// the widgets and the tests.

/** Find `function name(` or `const name =` at the start of a line; return [start, end) of the whole block. */
export function findFunction(source, name) {
  const match = new RegExp(`^(?:function ${name}\\s*\\(|const ${name}\\s*=)`, 'm').exec(source)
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

/** Apply one operation to a source text. Returns the new text, or throws if a replace has no target. */
export function applyOp(source, op) {
  if (op.append !== undefined) {
    const base = source.replace(/\s+$/, '')
    return base ? `${base}\n\n${op.append.trim()}\n` : `${op.append.trim()}\n`
  }
  const range = findFunction(source, op.replace)
  if (!range) throw new Error(`There is no function ${op.replace} to replace yet.`)
  return source.slice(0, range[0]) + op.code.trim() + source.slice(range[1])
}

export const applyStep = (source, step) => step.code.reduce(applyOp, source)

/** The reference project after the first `count` steps. */
export function snapshot(steps, count) {
  return steps.slice(0, count).reduce(applyStep, '')
}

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
