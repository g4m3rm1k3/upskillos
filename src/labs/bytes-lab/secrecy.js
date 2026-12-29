// The rules behind the part on secrecy: XOR with a key, how such a message is broken, and why packing
// comes before scrambling. For learning only: real secrets need a tested library. No React here.
import { utf8 } from './bits.js'

/** XOR every byte with the key, which begins again when it is used up. */
export const scramble = (bytes, key) => key.length ? bytes.map((b, i) => b ^ key[i % key.length]) : bytes

/** The same characters that the learner's Python counts: a readable English text is full of them. */
export const COMMON = utf8(' etaoinshr')
export const looksLikeText = bytes => bytes.filter(b => COMMON.includes(b)).length
/** Every key of one byte with its score, the best first. */
export const allKeys = bytes => Array.from({ length: 256 }, (_, key) => ({ key, score: looksLikeText(scramble(bytes, [key])) })).sort((a, b) => b.score - a.score || a.key - b.key)
/** What share of the bytes is the same as the one `by` places further on? */
export function sameAfter(bytes, by) {
  let same = 0
  for (let i = by; i < bytes.length; i++) if (bytes[i] === bytes[i - by]) same++
  return same / (bytes.length - by)
}

/** A row of bytes that looks random and is the same each time (xorshift32). Not for secrets. */
export function noise(count, seed = 2463534242) {
  let x = seed
  return Array.from({ length: count }, () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return x >>> 24 })
}

export const LETTER = `The keeper of the old lighthouse wrote in his book every evening. He wrote about the wind and the height of the waves, and about the ships that passed in the night. Nobody had asked him to do it. When the light was switched to a machine, they told him that he could go home. He stayed for one more winter, because the machine did not know how to write. In the spring a young woman came to see the tower. She read the books from the first page to the last, and it took her nine days. Then she asked where the other half was. There was no other half, he said. There were only the nights when nothing happened, and he had left those pages empty. She turned back to them and looked at them for a long time.`
