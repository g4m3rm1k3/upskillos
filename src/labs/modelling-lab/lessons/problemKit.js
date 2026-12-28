// Small helpers the problem makers share.
export const pick = (random, list) => list[Math.floor(random() * list.length)]
export const range = (from, to, by = 1) => Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, i) => from + i * by)
export const round = (value, places = 2) => { const f = 10 ** places; return (Math.round((value + Number.EPSILON) * f) / f) || 0 }
/** A minus sign for a hyphen, and commas in numbers from 10,000 on. */
export const show = (value) => String(value).replace('-', '−').replace(/^−?\d{5,}/, digits => digits.replace(/\B(?=(\d{3})+$)/g, ','))

/** A question with one right choice, in mixed order. */
export function choice(random, { ask, answer, others, steps }) {
  const choices = [answer, ...others]
  for (let i = choices.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [choices[i], choices[j]] = [choices[j], choices[i]] }
  return { ask, answer, choices, steps }
}
