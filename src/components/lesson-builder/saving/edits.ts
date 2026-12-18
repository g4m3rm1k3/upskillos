/**
 * What changed between two versions of a value, and how to apply that change to a third.
 *
 * The builder edits a *view* of a lesson: only the fields it has editors for, tidied into one
 * shape. The lesson itself holds more than that. So an edit is never "save the view". It is
 * "find what differs between the view before and the view after, and make that difference to
 * the lesson", which leaves every field the builder doesn't know about alone.
 */

export type Fields = Record<string, unknown>

/** A value that the file must import, such as a diagram, rather than write out. */
export interface ImportedFile { importPath: string }

export function isFields(value: unknown): value is Fields {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function isImportedFile(value: unknown): value is ImportedFile {
  return isFields(value) && typeof value.importPath === 'string' && Object.keys(value).length === 1
}

export function same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, i) => same(item, b[i]))
  }
  if (!isFields(a) || !isFields(b)) return false
  return changedKeys(a, b).length === 0
}

/** The keys whose values differ. A key holding `undefined` counts as missing. */
export function changedKeys(before: Fields, after: Fields): string[] {
  const keys = new Set([...Object.keys(before), ...Object.keys(after)])
  return [...keys].filter(key => {
    // The raw-data editors work on JSON, which cannot show a function. One that has
    // gone missing was not removed by the author.
    if (typeof before[key] === 'function' && after[key] === undefined) return false
    return !same(before[key], after[key])
  })
}

function sharedFields(a: unknown, b: unknown): number {
  if (!isFields(a) || !isFields(b)) return 0
  return Object.keys(a).filter(key => same(a[key], b[key])).length
}

/**
 * For each item of the new list, the index it had in the old list, or null if it is new.
 * Unchanged items are matched first, wherever they moved to. An edited item is matched with
 * the unclaimed old item it has most in common with.
 */
export function matchItems(before: unknown[], after: unknown[]): (number | null)[] {
  const origins: (number | null)[] = after.map((item, i) => (i < before.length && same(before[i], item) ? i : null))
  const unclaimed = new Set(before.keys())
  for (const origin of origins) if (origin !== null) unclaimed.delete(origin)

  const claim = (i: number, origin: number | undefined) => {
    if (origin === undefined) return
    origins[i] = origin
    unclaimed.delete(origin)
  }
  const unmatched = () => [...after.keys()].filter(i => origins[i] === null)

  for (const i of unmatched()) claim(i, [...unclaimed].find(origin => same(before[origin], after[i])))

  for (const i of unmatched()) {
    let best: number | undefined
    let bestScore = 0
    for (const origin of unclaimed) {
      const score = sharedFields(before[origin], after[i])
      if (score > bestScore) { best = origin; bestScore = score }
    }
    claim(i, best)
  }

  // Nothing in common, but one old item is left for each new one: they were rewritten in place.
  const rest = unmatched()
  if (rest.length === unclaimed.size) rest.forEach(i => claim(i, [...unclaimed][0]))
  return origins
}

/** `value` with the change from `before` to `after` made to it. */
export function applyEdits(value: unknown, before: unknown, after: unknown): unknown {
  if (same(before, after)) return value

  if (isFields(value) && isFields(before) && isFields(after) && !isImportedFile(after)) {
    const result: Fields = { ...value }
    for (const key of changedKeys(before, after)) {
      if (after[key] === undefined) delete result[key]
      else result[key] = applyEdits(value[key], before[key], after[key])
    }
    return result
  }

  if (Array.isArray(value) && Array.isArray(before) && Array.isArray(after) && value.length === before.length) {
    return matchItems(before, after).map((origin, i) =>
      origin === null ? after[i] : applyEdits(value[origin], before[origin], after[i]))
  }

  return after
}
