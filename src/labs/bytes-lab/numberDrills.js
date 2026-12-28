// Practice for the part on numbers below zero and decimals. See drills.js for what make() returns.
import { toBits } from './bits.js'
import { minus, signed } from './numbers.js'

const SIGNED_WORTHS = [-128, 64, 32, 16, 8, 4, 2, 1]
const POINT = [[2, '2'], [1, '1'], [0.5, '½'], [0.25, '¼'], [0.125, '⅛']]

export const NUMBER_DRILLS = {
  wrap: {
    title: 'What does the byte hold?',
    make(pick) {
      const a = pick(90, 255), b = pick(60, 255), sum = a + b
      return {
        q: `A byte holds **${a}**, and a program adds **${b}**. What does the byte hold now?`,
        answer: sum % 256,
        hint: 'Add them as usual. If the sum is more than 255, the bit worth 256 is lost.',
        why: sum > 255 ? `${a} + ${b} = ${sum}, which is too big. The bit worth 256 is lost: ${sum} − 256 = ${sum - 256}.` : `${a} + ${b} = ${sum}. That fits in a byte, so nothing is lost.`,
      }
    },
  },
  signedread: {
    title: 'Read a byte that can be negative',
    make(pick) {
      const byte = pick(0, 4) ? pick(129, 254) : pick(17, 126)
      return {
        q: `In a byte that can be negative, what number is \`${toBits(byte, 8)}\`?`,
        answer: signed(byte),
        hint: 'The worths from the left are −128, 64, 32, 16, 8, 4, 2, 1. Add the ones whose bit is on.',
        why: `${SIGNED_WORTHS.filter(w => byte & Math.abs(w)).map(minus).join(' + ')} = ${minus(signed(byte))}.`,
      }
    },
  },
  signedwrite: {
    title: 'Which byte stands for it?',
    make(pick) {
      const n = pick(1, 128)
      return {
        q: `Which byte, from 0 to 255, stands for **−${n}**?`,
        answer: 256 - n,
        hint: `Together with ${n} it must go round to 0. So the two add up to 256.`,
        why: `256 − ${n} = ${256 - n}. Added to ${n} in a byte, it gives 256, and that wraps to 0.`,
      }
    },
  },
  flagops: {
    title: 'What are the settings now?',
    make(pick) {
      const settings = pick(1, 14), flag = 2 ** pick(0, 3), on = Boolean(settings & flag)
      const [q, answer, why] = [
        [`settings | ${flag}`, settings | flag, on ? 'That bit was on already, so nothing changes' : 'That bit was off, and | switches it on'],
        [`settings ^ ${flag}`, settings ^ flag, `That bit was ${on ? 'on' : 'off'}, and ^ turns it over`],
        [`settings & ${flag}`, settings & flag, `& keeps only that bit, and it is ${on ? 'on' : 'off'}`],
        [`settings & (15 - ${flag})`, settings & (15 - flag), `The mask \`${toBits(15 - flag, 4)}\` clears that bit and keeps the rest${on ? '' : '. It was off already'}`],
      ][pick(0, 3)]
      return {
        q: `\`settings\` is \`${toBits(settings, 4)}\`, which is ${settings}. The flag ${flag} is \`${toBits(flag, 4)}\`. What number is \`${q}\`?`,
        answer,
        hint: 'Write the two rows of bits under each other and do one place at a time.',
        why: `${why}: \`${toBits(answer, 4)}\`, which is ${answer}.`,
      }
    },
  },
  readpoint: {
    title: 'Read bits with a point',
    make(pick) {
      const eighths = pick(1, 31), bits = toBits(eighths, 5), value = eighths / 8
      return {
        q: `What number is \`${bits.slice(0, 2)}.${bits.slice(2)}\`? Write it as an ordinary decimal number.`,
        answer: value,
        hint: 'Before the point the worths are 2 and 1. After it they are 0.5, 0.25 and 0.125.',
        why: `${POINT.filter((_, i) => bits[i] === '1').map(([w]) => w).join(' + ')} = ${value}.`,
      }
    },
  },
  movepoint: {
    title: 'How far does the point move?',
    make(pick) {
      const moved = pick(2, 9), number = pick(2 ** moved, 2 ** (moved + 1) - 1)
      return {
        q: `**${number}** is \`${number.toString(2)}\` in bits. How many places must the point move left, so that a single 1 stands before it?`,
        answer: moved,
        hint: 'The point starts at the right end. Count the bits it has to pass.',
        why: `There are ${moved + 1} bits, and one stays in front, so the point passes ${moved}. Each place is a doubling: 2 to the power ${moved} is ${2 ** moved}, the biggest worth in ${number}.`,
      }
    },
  },
}
