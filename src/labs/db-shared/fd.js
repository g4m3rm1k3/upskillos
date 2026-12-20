// Functional dependencies: the givens of a normalization problem, and everything that follows
// from them. A dependency is written as content writes it, 'a, b → c, d' or '(a, b) → c';
// the key, each column's normal-form verdict and the split are computed here, never stored,
// so the lab can't state an answer the dependencies don't support.

export function parseFd(text) {
  const [left, right] = text.split('→')
  const cols = s => s.replace(/[()]/g, '').split(',').map(c => c.trim()).filter(Boolean)
  return { from: cols(left), to: cols(right) }
}

export const parseFds = list => list.map(parseFd)

export const setLabel = cols => (cols.length === 1 ? cols[0] : `(${cols.join(', ')})`)

// Every column a set of columns decides, itself included.
export function closure(cols, fds) {
  const got = new Set(cols)
  let grew = true
  while (grew) {
    grew = false
    for (const fd of fds) {
      if (fd.from.every(c => got.has(c)) && fd.to.some(c => !got.has(c))) {
        fd.to.forEach(c => got.add(c))
        grew = true
      }
    }
  }
  return got
}

export const decidesAll = (cols, columns, fds) => {
  const got = closure(cols, fds)
  return columns.every(c => got.has(c))
}

// The smallest column sets that decide every column. Tables here are small enough to try all.
export function candidateKeys(columns, fds) {
  const keys = []
  const subsets = []
  for (let mask = 1; mask < 1 << columns.length; mask++) subsets.push(columns.filter((_, i) => mask & (1 << i)))
  subsets.sort((a, b) => a.length - b.length)
  for (const s of subsets) {
    if (keys.some(k => k.every(c => s.includes(c)))) continue
    if (decidesAll(s, columns, fds)) keys.push(s)
  }
  return keys
}

// What's wrong with a proposed key, in words; null when it is a candidate key.
export function checkKey(picked, columns, fds) {
  if (picked.length === 0) return 'Pick at least one column.'
  const got = closure(picked, fds)
  const missing = columns.filter(c => !got.has(c))
  if (missing.length) return `${setLabel(picked)} doesn’t decide ${missing.join(', ')}. Look for an arrow that reaches ${missing.length > 1 ? 'them' : 'it'}.`
  const spare = picked.find(c => decidesAll(picked.filter(x => x !== c), columns, fds))
  if (spare) return `It decides everything, but so does the set without ${spare}. A key has nothing spare.`
  return null
}

// The left side of the dependency that puts `col` on its right; content gives each column one.
export function determinantOf(col, fds) {
  const fd = fds.filter(f => f.to.includes(col)).sort((a, b) => a.from.length - b.from.length)[0]
  return fd ? fd.from : null
}

// 'whole': decided by the whole key. 'part': by part of a composite key (breaks 2NF).
// 'nonkey': by a column outside the key (breaks 3NF).
export function verdictOf(col, key, fds) {
  const det = determinantOf(col, fds)
  if (key.every(k => det.includes(k))) return 'whole'
  if (det.every(c => key.includes(c))) return 'part'
  return 'nonkey'
}

export const VERDICTS = [
  { id: 'whole', label: 'The whole key: fine' },
  { id: 'part', label: 'Part of the key: breaks 2NF' },
  { id: 'nonkey', label: 'A non-key column: breaks 3NF' },
]

// Why a verdict is wrong for a column, given its determinant.
export function verdictHint(col, key, fds) {
  const det = determinantOf(col, fds)
  const v = verdictOf(col, key, fds)
  const d = setLabel(det)
  if (v === 'whole') return `${d} is the key itself, so ${col} is a fact about the whole row.`
  if (v === 'part') return `${d} is inside the key ${setLabel(key)} but isn’t all of it: ${col} would repeat on every row that shares ${d}.`
  return `${d} isn’t in the key at all. The key reaches ${col} only through ${d}: key → ${d} → ${col}.`
}

// The split: one table per determinant, keyed by it, holding the columns it decides; the
// determinant that is the key keeps the original table. Columns that are another table's key
// are foreign keys.
export function decompose(columns, key, fds) {
  const groups = new Map()
  const add = (det, col) => {
    const id = det.join(',')
    if (!groups.has(id)) groups.set(id, { key: det, columns: [] })
    if (col) groups.get(id).columns.push(col)
  }
  add(key)
  for (const col of columns) {
    if (key.includes(col)) continue
    const v = verdictOf(col, key, fds)
    add(v === 'whole' ? key : determinantOf(col, fds), col)
  }
  const tables = [...groups.values()]
  const singleKeys = new Set(tables.filter(t => t.key.length === 1).map(t => t.key[0]))
  return tables.map(t => ({
    key: t.key,
    columns: [...t.key, ...t.columns],
    foreign: [...t.key, ...t.columns].filter(c => singleKeys.has(c) && !(t.key.length === 1 && t.key[0] === c)),
  }))
}
