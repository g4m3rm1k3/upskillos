// Helpers for the "Your turn, by hand" exercises: a seeded random source, so a learner can ask for
// fresh numbers and a test can replay any seed, and generators that keep the arithmetic friendly
// (whole-number means), so the exercise is about the idea, not long division.

export function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const int = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1))
export const pick = (rng, list) => list[Math.floor(rng() * list.length)]

// n whole numbers between lo and hi whose mean is a whole number. Not all equal.
export function wholeMean(rng, n, lo, hi) {
  for (;;) {
    const xs = Array.from({ length: n - 1 }, () => int(rng, lo, hi))
    const sum = xs.reduce((a, b) => a + b, 0)
    for (let last = lo; last <= hi; last++) {
      if ((sum + last) % n === 0 && new Set([...xs, last]).size > 1) {
        // Put the closing value somewhere in the middle, so the list does not look built.
        const at = int(rng, 0, n - 1)
        return [...xs.slice(0, at), last, ...xs.slice(at)]
      }
    }
  }
}

export const sum = xs => xs.reduce((a, b) => a + b, 0)
export const mean = xs => sum(xs) / xs.length
export const sorted = xs => [...xs].sort((a, b) => a - b)
export function median(xs) {
  const s = sorted(xs), n = s.length
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2
}
export const round = (x, dp = 2) => Math.round(x * 10 ** dp) / 10 ** dp
export const list = xs => xs.join(', ')
// A number written the way a person would: no trailing .0, a real minus sign.
export const show = (x, dp = 2) => String(round(x, dp)).replace('-', '−')
