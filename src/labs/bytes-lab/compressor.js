// The rules behind the part on a compressor of one's own: scoring, guesses for a row of numbers, and
// packing the errors in as few bits as each group needs. The Python in compressorTasks.js does the same.
export const weissman = (ratio, time, standardRatio, standardTime) => ratio / standardRatio * Math.log(standardTime) / Math.log(time)

// Random-looking numbers that are the same every time, and the same in Python (xorshift, 32 bits).
const RANDOM = (() => { let s = 2463534242; return Array.from({ length: 7000 }, () => { s = (s ^ (s << 13)) >>> 0; s = (s ^ (s >>> 17)) >>> 0; s = (s ^ (s << 5)) >>> 0; return s }) })()
const jitter = (i, span) => Math.floor(RANDOM[i] / 65536) % span
const wave = (i, turns, height) => Math.round(height * Math.sin(2 * Math.PI * i / turns))
export const DATA = {
  temperatures: Array.from({ length: 1000 }, (_, i) => 1500 + wave(i, 288, 800) + jitter(i, 9) - 4),
  music: Array.from({ length: 1000 }, (_, i) => 32768 + wave(i, 100, 9000) + wave(i, 67, 4000)),
  'a clock': Array.from({ length: 1000 }, (_, i) => 100 + i * 60 + jitter(i, 3)),
  noise: Array.from({ length: 1000 }, (_, i) => (jitter(i, 256) * 256 + jitter(i + 5000, 256))),
}
export const GUESS = {
  'always 0': () => 0,
  'the same again': (v, i) => i ? v[i - 1] : 0,
  'on in a line': (v, i) => i > 1 ? 2 * v[i - 1] - v[i - 2] : i ? v[0] : 0,
}
export const misses = (values, guess) => values.map((v, i) => v - GUESS[guess](values, i))
/** Small numbers for small errors of either sign: 0, −1, 1, −2, 2 become 0, 1, 2, 3, 4. */
export const fold = n => n >= 0 ? 2 * n : -2 * n - 1
export const unfold = n => n % 2 ? -(n + 1) / 2 : n / 2
export const widthOf = n => n ? Math.floor(Math.log2(n)) + 1 : 0
/** Bits for a list: groups of 16, each with 5 bits that say how wide its numbers are. */
export function packedBits(values, guess, group = 16) {
  const all = misses(values, guess).map(fold), groups = []
  for (let i = 0; i < all.length; i += group) { const part = all.slice(i, i + group); groups.push({ width: widthOf(Math.max(...part)), count: part.length }) }
  return { groups, bits: groups.reduce((s, g) => s + 5 + g.width * g.count, 0) }
}
