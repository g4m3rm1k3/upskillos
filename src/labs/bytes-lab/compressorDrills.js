// Practice for the part on a compressor of one's own. See drills.js for what make() returns.
import { fold, unfold, widthOf } from './compressor.js'
const minus = n => String(n).replace('-', '−')
export const COMPRESSOR_DRILLS = {
  score: {
    title: 'Work out a score',
    make(pick) {
      const std = pick(2, 5), k = pick(1, 4), a = pick(2, 4), b = pick(1, 4), r = std * k * a / 1, exact = k * a * b / a
      return { q: `The standard has a ratio of **${std}** and takes **${(10 ** b).toLocaleString('en')}** ms. Yours has a ratio of **${r}** and takes **${(10 ** a).toLocaleString('en')}** ms. What is your Weissman score? (The logarithm of ${(10 ** b).toLocaleString('en')} is ${b}, and of ${(10 ** a).toLocaleString('en')} it is ${a}.)`, answer: exact, hint: 'Your ratio ÷ the standard\'s ratio, times the standard\'s logarithm ÷ your logarithm.', why: `${r} ÷ ${std} = ${k * a}, times ${b} ÷ ${a}: ${exact}.` }
    },
  },
  folded: {
    title: 'Fold the sign away',
    make(pick) {
      const n = pick(1, 40) * (pick(0, 1) ? 1 : -1), m = pick(3, 60), w = pick(5, 200)
      return [
        { q: `Errors are folded: 0, −1, 1, −2, 2 become 0, 1, 2, 3, 4. What does **${minus(n)}** become?`, answer: fold(n), hint: 'A positive number is doubled. For a negative one, double it without the sign and take away 1.', why: n > 0 ? `2 × ${n} = ${fold(n)}.` : `2 × ${-n} − 1 = ${fold(n)}.` },
        { q: `A folded error is **${m}**. What was the error?`, answer: unfold(m), hint: 'Even numbers came from zero and above, odd ones from below zero.', why: m % 2 ? `Odd, so it was negative: (${m} + 1) ÷ 2 = ${(m + 1) / 2}, so ${minus(unfold(m))}.` : `Even, so ${m} ÷ 2 = ${m / 2}.` },
        { q: `The biggest folded error in a group is **${w}**. How many bits does each number of the group need?`, answer: widthOf(w), hint: '1 bit holds up to 1, 2 bits up to 3, 3 bits up to 7…', why: `${widthOf(w)} bits hold up to ${2 ** widthOf(w) - 1}, and ${widthOf(w) - 1} only up to ${2 ** (widthOf(w) - 1) - 1}.` },
      ][pick(0, 2)]
    },
  },
  groupbits: {
    title: 'What does a group cost?',
    make(pick) {
      const w = pick(2, 9), extra = pick(0, 1), groups = pick(2, 20)
      return extra
        ? { q: `A group has 16 numbers of **${w} bits**, and 5 bits in front that say how wide they are. How many bits do **${groups}** such groups take?`, answer: groups * (5 + 16 * w), hint: `One group is 5 + 16 × ${w}.`, why: `5 + ${16 * w} = ${5 + 16 * w}, times ${groups} = ${groups * (5 + 16 * w)} bits. With 16 bits each it would be ${groups * 256}.` }
        : { q: `In a group of 16, fifteen numbers would fit in **${w}** bits, and one needs **${w + 4}**. All get the same width. How many bits do the 16 numbers take, without the 5 in front?`, answer: 16 * (w + 4), hint: 'The widest one decides.', why: `16 × ${w + 4} = ${16 * (w + 4)}. One big error makes the whole group expensive. That is why the groups are small.` }
    },
  },
  countbits: {
    title: 'How small could it get?',
    make(pick) {
      const n = [100, 200, 500, 1000][pick(0, 3)], b = pick(2, 9) * 8 / 8, bytes = n * b / 8
      return Number.isInteger(bytes)
        ? { q: `**${n.toLocaleString('en')}** errors need **${b} bits** each. How many bytes is that?`, answer: bytes, hint: 'All the bits, divided by 8.', why: `${n.toLocaleString('en')} × ${b} = ${(n * b).toLocaleString('en')} bits, and ÷ 8 = ${bytes.toLocaleString('en')} bytes. With two bytes each it would be ${(n * 2).toLocaleString('en')}.` }
        : { q: `**${n.toLocaleString('en')}** numbers of two bytes are packed into **${b} bits** each. How many **bits** are saved?`, answer: n * (16 - b), hint: 'Two bytes are 16 bits.', why: `16 − ${b} = ${16 - b} bits for each number, times ${n.toLocaleString('en')}: ${(n * (16 - b)).toLocaleString('en')}.` }
    },
  },
}
