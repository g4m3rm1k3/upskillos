// When each thing in the app was first there, so "What's new" fills itself in.
//
// docs/generated/first-seen.json records the date an entry (a lab, a page, a tool, a lesson, …) was first
// found. An entry that isn't in it yet gets today's date the next time the facts are generated, which
// GitHub does after every push to main (.github/workflows/keep-current.yml). Nobody writes a date by hand.
//
// src/data/whatsNewFeed.json is what the app loads: the newest entries, and the new lessons counted per
// course and week. It holds ids only; names and descriptions come from the registries, so they can't go stale.

const NEWEST = 60
const LESSON_GROUPS = 12
// Everything older than the record carries this date. It says "before we kept count", so it is never news.
const BASELINE = '2026-06-01'

/** The Monday of a date's week, as YYYY-MM-DD. */
export function weekOf(date) {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7))
  return d.toISOString().slice(0, 10)
}

/** The record with today's date for each id it doesn't have, and without ids that are gone. Sorted, so changes are easy to read. */
export function updateFirstSeen(record, ids, today) {
  return Object.fromEntries([...new Set(ids)].sort().map(id => [id, record[id] ?? today]))
}

/** A lesson's id is "lesson:<course or series id>/<rest>", with the kind of its collection in front: "course:python". */
export const lessonId = (collection, rest) => `lesson:${collection}/${rest}`
const collectionOf = id => id.slice('lesson:'.length).split('/')[0]

export function newestFeed(record) {
  const newestFirst = (a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id)
  const items = Object.entries(record).filter(([id, date]) => !id.startsWith('lesson:') && date > BASELINE).map(([id, date]) => ({ id, date }))
  const groups = new Map()
  for (const [id, date] of Object.entries(record)) {
    if (!id.startsWith('lesson:') || date <= BASELINE) continue
    const collection = collectionOf(id)
    // A new course is news itself; its first lessons are not news again.
    if (record[collection] && weekOf(record[collection]) === weekOf(date)) continue
    const key = `${collection}@${weekOf(date)}`
    const g = groups.get(key) ?? { id: collection, date, lessons: 0 }
    groups.set(key, { ...g, date: g.date > date ? g.date : date, lessons: g.lessons + 1 })
  }
  return {
    items: items.sort(newestFirst).slice(0, NEWEST),
    lessons: [...groups.values()].sort(newestFirst).slice(0, LESSON_GROUPS),
  }
}
