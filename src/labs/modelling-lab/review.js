// What to bring back, and when. An item is a recall card (`card:kpa/air`) or a kind of problem
// (`kind:toF`). Each climbs through the same boxes as in the Linear Algebra Lab: right moves it to
// 1, 3, 7, 21 and then 60 days from now, wrong brings it back in ten minutes.
import { schedule } from '../linear-algebra-lab/review.js'
import { GLOSSARY } from './lessons/temperatureGlossary.js'
import { KINDS } from './lessons/temperatureProblems.js'

export const ITEMS = [
  ...GLOSSARY.flatMap(entry => entry.cards.map(card => ({
    key: `card:${entry.id}/${card.id}`, step: entry.step, term: entry.id,
    make: () => ({ ...card, unit: card.unit ?? '', answer: card.answer ?? card.accept[0], steps: [`**${entry.term}.** ${entry.means}`, entry.example] }),
  }))),
  ...Object.entries(KINDS).map(([kind, { step, make }]) => ({ key: `kind:${kind}`, step, problem: true, make: () => make(Math.random) })),
]

const isDue = (entry, now) => !entry || entry.due <= now

/** Items of the steps whose practice is finished, that are new or due, weakest first. */
export function dueItems(steps, progress, now = Date.now()) {
  const taught = steps.filter(step => step.problems.every(kind => progress.practice[kind])).map(step => step.id)
  return ITEMS.filter(item => taught.includes(item.step) && isDue(progress.review[item.key], now))
    .sort((a, b) => (progress.review[a.key]?.box ?? 0) - (progress.review[b.key]?.box ?? 0))
}

/** Two recall cards and a problem from the steps before this one: due first, then the weakest. */
export function lookBack(steps, index, progress, now = Date.now(), random = Math.random) {
  const before = steps.slice(0, index).map(step => step.id)
  const ranked = ITEMS.filter(item => before.includes(item.step))
    .map(item => ({ item, late: isDue(progress.review[item.key], now) ? 0 : 1, box: progress.review[item.key]?.box ?? 0, tie: random() }))
    .sort((a, b) => a.late - b.late || a.box - b.box || a.tie - b.tie).map(r => r.item)
  return [...ranked.filter(item => !item.problem).slice(0, 2), ...ranked.filter(item => item.problem).slice(0, 1)]
}

/** The new review record. Right before it was due changes nothing: seeing it twice in an hour isn't remembering. */
export function answered(review, key, right, now = Date.now()) {
  if (right && !isDue(review[key], now)) return review
  return { ...review, [key]: schedule(review[key], right, now) }
}

export const nextDue = (review) => Math.min(...Object.values(review).map(entry => entry.due))
