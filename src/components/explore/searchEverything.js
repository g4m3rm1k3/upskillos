import { matchItem } from '../../data/catalogSearch.js'
import { ENTRIES } from '../../data/everything.js'

const words = text => text.toLowerCase().split(/[^a-z0-9+#]+/).filter(Boolean)

// Best first: the most typed words found (the kind counts, so "html reference" prefers a reference on
// HTML), then a name that starts with the words, then one that has them, then a description.
function rank(entry, q) {
  const name = entry.label.toLowerCase()
  const text = [name, entry.kind, entry.key, entry.desc, ...entry.tags].join(' ').toLowerCase()
  const missing = words(q).filter(w => !text.includes(w)).length
  const place = name.startsWith(q) ? 0 : name.includes(q) ? 1 : words(q).some(w => w.length > 2 && name.includes(w)) ? 2 : 3
  return missing * 10 + place
}

/** The entries for a search, best first. A misspelled word is tried only when nothing matches as typed. */
export function searchEverything(query, entries = ENTRIES) {
  const q = query.trim().toLowerCase()
  if (!q) return entries
  const find = options => entries.filter(e => matchItem(e, q, { kind: e.kind }, options))
  const exact = find()
  const found = exact.length ? exact : find({ fuzzy: true })
  return found.map((e, i) => [rank(e, q), i, e]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(([, , e]) => e)
}
