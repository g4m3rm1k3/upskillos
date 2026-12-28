// What to bring back, and when. An item is a recall card (`card:kpa/air`) or a kind of problem
// (`kind:toF`). Each climbs through the same boxes as in the Linear Algebra Lab: right moves it to
// 1, 3, 7, 21 and then 60 days from now, wrong brings it back in ten minutes.
import { schedule } from '../linear-algebra-lab/review.js'

/** Everything a lesson can ask again. An item's `id` differs between lessons, and its `key` is what the lesson's own record uses. */
const listed = new Map()
export function itemsOf(lesson) {
  if (!listed.has(lesson.id)) listed.set(lesson.id, list(lesson).map(item => ({ ...item, lesson: lesson.id, id: `${lesson.id}/${item.key}` })))
  return listed.get(lesson.id)
}
const list = (lesson) => [
  ...lesson.glossary.flatMap(entry => entry.cards.map(card => ({
    key: `card:${entry.id}/${card.id}`, step: entry.step, term: entry.id,
    make: () => ({ ...card, unit: card.unit ?? '', answer: card.answer ?? card.accept[0], steps: [`**${entry.term}.** ${entry.means}`, entry.example] }),
  }))),
  ...Object.entries(lesson.kinds).map(([kind, { step, make }]) => ({ key: `kind:${kind}`, step, problem: true, make: () => make(Math.random) })),
]

const isDue = (entry, now) => !entry || entry.due <= now

/** Items of the steps whose practice is finished, that are new or due, weakest first. `all` holds the progress of each lesson. */
export function dueItems(lessons, all, now = Date.now()) {
  const box = item => all[item.lesson].review[item.key]?.box ?? 0
  return lessons.flatMap(lesson => {
    const { practice, review } = all[lesson.id]
    const taught = lesson.steps.filter(step => step.problems.every(kind => practice[kind])).map(step => step.id)
    return itemsOf(lesson).filter(item => taught.includes(item.step) && isDue(review[item.key], now))
  }).sort((a, b) => box(a) - box(b))
}

/** Two recall cards and a problem from before this step, earlier lessons included: due first, then the weakest. */
export function lookBack(lessons, index, all, now = Date.now(), random = Math.random) {
  const here = lessons.at(-1), before = here.steps.slice(0, index).map(step => step.id)
  const ranked = lessons.flatMap(itemsOf).filter(item => item.lesson !== here.id || before.includes(item.step))
    .map(item => ({ item, entry: all[item.lesson].review[item.key], tie: random() }))
    .map(({ item, entry, tie }) => ({ item, late: isDue(entry, now) ? 0 : 1, box: entry?.box ?? 0, tie }))
    .sort((a, b) => a.late - b.late || a.box - b.box || a.tie - b.tie).map(r => r.item)
  return [...ranked.filter(item => !item.problem).slice(0, 2), ...ranked.filter(item => item.problem).slice(0, 1)]
}

/** The new review record. Right before it was due changes nothing: seeing it twice in an hour isn't remembering. */
export function answered(review, key, right, now = Date.now()) {
  if (right && !isDue(review[key], now)) return review
  return { ...review, [key]: schedule(review[key], right, now) }
}

export const nextDue = (all) => Math.min(...Object.values(all).flatMap(({ review }) => Object.values(review)).map(entry => entry.due))
