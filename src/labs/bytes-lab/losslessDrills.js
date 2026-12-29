// Practice for the part on lossless compression. See drills.js for what make() returns.
import { huffman, runs } from './lossless.js'

const LETTERS = 'ABCDEFGH'
export const LOSSLESS_DRILLS = {
  runsize: {
    title: 'How big with runs?',
    make(pick) {
      const parts = Array.from({ length: pick(3, 6) }, (_, i) => LETTERS[(i * 3 + pick(0, 1)) % 8].repeat(pick(1, 7))), text = parts.join(''), n = runs([...text]).length
      return { q: `\`${text}\` is stored as runs, with one byte for how many and one for the letter. How many bytes?`, answer: n * 2, hint: 'Count the runs: a new one begins whenever the letter changes.', why: `${runs([...text]).map(r => `${r.count} × ${r.item}`).join(', ')}: ${n} runs of 2 bytes. As plain text it is ${text.length} bytes.` }
    },
  },
  countfiles: {
    title: 'Count the files',
    make(pick) {
      const n = pick(3, 10)
      return [
        { q: `How many different files of exactly **${n} bits** are there?`, answer: 2 ** n, hint: 'Each bit doubles the number of patterns.', why: `2 doubled up to ${n} bits: ${2 ** n}.` },
        { q: `How many files are **shorter** than ${n} bits, counting the empty one?`, answer: 2 ** n - 1, hint: '1 with no bits, 2 with one bit, 4 with two… Add them, or remember that the sum is one less than the next.', why: `${Array.from({ length: Math.min(n, 5) }, (_, i) => 2 ** i).join(' + ')}${n > 5 ? ' + …' : ''} = ${2 ** n - 1}, one less than the ${2 ** n} files of exactly ${n} bits.` },
      ][pick(0, 1)]
    },
  },
  surprisebits: {
    title: 'How many bits is it worth?',
    make(pick) {
      const p = pick(1, 7), size = 2 ** p, times = pick(2, 20)
      return [
        { q: `A letter is **1 in ${size}** of a text. How many bits should its code have?`, answer: p, hint: `How often do you halve ${size} until 1 is left?`, why: `${Array.from({ length: p + 1 }, (_, i) => size / 2 ** i).join(' → ')}: ${p} ${p === 1 ? 'halving' : 'halvings'}, so ${p} ${p === 1 ? 'bit' : 'bits'}.` },
        { q: `In a text of **${size * times}** letters, E occurs **${times}** times. How many bits should its code have?`, answer: p, hint: 'First find out: one in how many is an E?', why: `${size * times} ÷ ${times} = ${size}, so it is 1 in ${size}. Halving ${size} down to 1 takes ${p} ${p === 1 ? 'step' : 'steps'}.` },
      ][pick(0, 1)]
    },
  },
  codelength: {
    title: 'Count the bits',
    make(pick) {
      const [a, b, x, d] = [pick(6, 12), pick(3, 5), 2, 1].map(Number), text = [...'A'.repeat(a) + 'B'.repeat(b) + 'C'.repeat(x) + 'D'.repeat(d)]
      const codes = { A: '0', B: '10', C: '110', D: '111' }, bits = a + 2 * b + 3 * (x + d)
      return { q: `A text has **${a}** A, **${b}** B, **${x}** C and **${d}** D. The codes are A \`0\`, B \`10\`, C \`110\` and D \`111\`. How many bits is the text?`, answer: bits, hint: 'For each letter: how often it occurs, times the length of its code.', why: `${a} × 1 + ${b} × 2 + ${x} × 3 + ${d} × 3 = ${bits}. With 2 bits for every letter it would be ${2 * text.length}.${huffman(text).bits === bits ? '' : ` ${Object.keys(codes).length} codes.`}` }
    },
  },
  copyback: {
    title: 'Follow the pointer',
    make(pick) {
      const words = ['lemon', 'tree', 'paper', 'stone', 'water', 'ab', 'xyz'], word = words[pick(0, 6)], length = pick(2, 14), back = word.length
      return { q: `So far the text is \`${word}\`. Now comes **(${back}, ${length}, "!")**: go back ${back}, copy ${length}, then add the "!". How many characters are there afterwards?`, answer: word.length + length + 1, hint: 'What was there, what is copied, and the one that is added. It may copy more than there is.', why: `${word.length} + ${length} + 1 = ${word.length + length + 1}: \`${word}${word.repeat(8).slice(0, length)}!\`.${length > back ? ' The copy runs on into what it has just written.' : ''}` }
    },
  },
  fromerror: {
    title: 'Guess and correct',
    make(pick) {
      const left = pick(20, 235), e = pick(1, 15) * (pick(0, 1) ? 1 : -1), dot = left + e, stored = (e + 256) % 256
      return [
        { q: `The guess is "like the dot on the left", and that one is **${left}**. The dot itself is **${dot}**. The error is stored in a byte, so a negative one wraps around (add 256). What is stored?`, answer: stored, hint: `${dot} − ${left}, and add 256 if that is below zero.`, why: `${dot} − ${left} = ${String(e).replace('-', '−')}${e < 0 ? `, and ${String(e).replace('-', '−')} + 256 = ${stored}` : ''}.` },
        { q: `The dot on the left is **${left}**, and **${stored}** is stored for the next dot. What is that dot? (Guess "like the left one", and take away 256 if the sum doesn't fit in a byte.)`, answer: dot, hint: `${left} + ${stored}, held to a byte.`, why: `${left} + ${stored} = ${left + stored}${left + stored > 255 ? `, and ${left + stored} − 256 = ${dot}` : ''}.` },
      ][pick(0, 1)]
    },
  },
  ratio: {
    title: 'How well was it packed?',
    make(pick) {
      const packed = pick(3, 40) * 10, ratio = pick(2, 12)
      return [
        { q: `A file of **${(packed * ratio).toLocaleString('en')}** bytes is packed into **${packed}** bytes. What is the ratio, the old size divided by the new one?`, answer: ratio, hint: 'Old ÷ new.', why: `${(packed * ratio).toLocaleString('en')} ÷ ${packed} = ${ratio}. It is ${ratio} times smaller.` },
        { q: `A file of **${(packed * 10).toLocaleString('en')}** bytes becomes **${packed * 10 / 10 * (10 - ratio % 9 - 1) }** bytes. How many percent were saved?`, answer: (ratio % 9 + 1) * 10, hint: 'How many bytes are gone, as a share of the old size?', why: `${(packed * (ratio % 9 + 1)).toLocaleString('en')} of ${(packed * 10).toLocaleString('en')} bytes are gone: ${(ratio % 9 + 1) * 10} percent.` },
      ][pick(0, 1)]
    },
  },
}
