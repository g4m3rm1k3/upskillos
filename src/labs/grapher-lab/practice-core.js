// Shared by the toolkit and the review: a seeded random source, so one seed always makes the same
// question, and number formatting for the worked solutions. A generator is
//   { id, title, make(r) -> { prompt, answer, hint, solution, tolerance?, data? }, verify?(data, E) }
// where `r` is a source from rng(seed) and verify, used only by the tests, recomputes the answer
// another way (often with the reference engine E) so a slip in a formula cannot go unnoticed.

/** mulberry32: a small, fast, seeded random source. */
export function rng(seed) {
  let a = seed >>> 0
  const next = () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const raw = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1))
  /** A whole number in [lo, hi], not in `avoid`. */
  const int = (lo, hi, avoid = []) => { for (;;) { const n = raw(lo, hi); if (!avoid.includes(n)) return n } }
  return {
    next, int,
    pick: list => list[Math.floor(next() * list.length)],
    sign: () => (next() < 0.5 ? -1 : 1),
    /** A whole number in [lo, hi] that is not 0 (and not in `avoid`). */
    nz: (lo, hi, avoid = []) => { for (;;) { const n = int(lo, hi); if (n !== 0 && !avoid.includes(n)) return n } },
  }
}

export const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a }
export const lcm = (a, b) => Math.abs(a * b) / gcd(a, b)

/** A number for prose: whole numbers as they are, others to 4 decimals, minus as −. */
export function fmt(n) {
  const s = Number.isInteger(n) ? String(n) : String(Number(n.toFixed(4)))
  return s.replace('-', '−')
}
/** p/q in lowest terms, as text: "7/12", "−3/4", "5". */
export function frac(p, q) {
  if (q < 0) { p = -p; q = -q }
  const g = gcd(p, q) || 1
  return q / g === 1 ? fmt(p / g) : `${fmt(p / g)}/${q / g}`
}
/** A number to multiply or raise: negatives in brackets, (−4). */
export const pn = n => (n < 0 ? `(${fmt(n)})` : fmt(n))
/** "+ 3" or "− 3", for writing a term after another. */
export const term = n => (n < 0 ? `− ${fmt(-n)}` : `+ ${fmt(n)}`)
/** A polynomial a x^2 + b x + c as maths text, skipping zero terms. */
export function poly(coeffs, v = 'x') {
  const deg = coeffs.length - 1
  const parts = []
  coeffs.forEach((c, i) => {
    const p = deg - i
    if (c === 0) return
    const mag = Math.abs(c), sign = c < 0 ? '-' : '+'
    const body = p === 0 ? String(mag) : `${mag === 1 ? '' : mag}${v}${p === 1 ? '' : `^${p}`}`
    parts.push(parts.length ? ` ${sign} ${body}` : `${c < 0 ? '-' : ''}${body}`)
  })
  return parts.join('') || '0'
}

/** Make one question from a generator and a seed. */
export const makeItem = (gen, seed) => ({ ...gen.make(rng(seed)), gen: gen.id, seed })
