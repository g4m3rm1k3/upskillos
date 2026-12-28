// Practice for the part on pictures. See drills.js for what make() returns.
import { hexOf } from './pictures.js'
import { minus } from './numbers.js'

export const PICTURE_DRILLS = {
  dotplace: {
    title: 'Find the dot',
    make(pick) {
      const width = [8, 10, 12, 20, 64][pick(0, 4)], y = pick(1, 9), x = pick(0, width - 1), at = y * width + x
      return [
        { q: `A picture has **${width}** dots in a row. Which place in the line has the dot in **row ${y}, column ${x}**? Count everything from 0.`, answer: at, hint: `${y} full rows come before it. How many dots is that?`, why: `${y} × ${width} = ${y * width} dots in the rows before it, and ${x} more: ${at}.` },
        { q: `A picture has **${width}** dots in a row. In which **row** is the dot at place **${at}** in the line? Count from 0.`, answer: y, hint: `How many full rows of ${width} fit before place ${at}?`, why: `${at} is ${y} full rows of ${width}, and ${x} left over. So it is in row ${y}, column ${x}.` },
      ][pick(0, 1)]
    },
  },
  hexcolour: {
    title: 'Read a colour',
    make(pick) {
      const rgb = [pick(0, 255), pick(0, 255), pick(0, 255)], i = pick(0, 2), hex = hexOf(rgb), two = hex.slice(1 + i * 2, 3 + i * 2)
      return {
        q: `A colour is written \`${hex}\`. How much **${['red', 'green', 'blue'][i]}** is in it, from 0 to 255?`,
        answer: rgb[i],
        hint: `Two digits for red, two for green, two for blue. You need \`${two}\`: the left digit counts 16s, and A to F are 10 to 15.`,
        why: `The digits are \`${two}\`: ${parseInt(two[0], 16)} × 16 + ${parseInt(two[1], 16)} = ${rgb[i]}.`,
      }
    },
  },
  farfrom: {
    title: 'Inside or outside?',
    make(pick) {
      const cx = pick(10, 30), cy = pick(10, 30), a = pick(1, 9), b = pick(1, 9), x = cx + (pick(0, 1) ? a : -a), y = cy + (pick(0, 1) ? b : -b)
      return {
        q: `The middle of a disc is at column **${cx}**, row **${cy}**. For the dot at column **${x}**, row **${y}**, what is (steps across)² + (steps down)²?`,
        answer: a * a + b * b,
        hint: 'Find the two differences first. Whether you go left or right, up or down doesn\'t matter.',
        why: `${a} across and ${b} down or up: ${a} × ${a} + ${b} × ${b} = ${a * a} + ${b * b} = ${a * a + b * b}. If that is less than the radius times itself, the dot is inside.`,
      }
    },
  },
  editdot: {
    title: 'What is the dot now?',
    make(pick) {
      const v = pick(5, 250), change = pick(20, 90) * (pick(0, 1) ? 1 : -1), sum = v + change, held = Math.max(0, Math.min(255, sum))
      return pick(0, 3) === 0
        ? { q: `A dot is **${v}**. What is it in the negative?`, answer: 255 - v, hint: 'Black becomes white: 0 becomes 255, and the rest follow.', why: `255 − ${v} = ${255 - v}.` }
        : { q: `A dot is **${v}**. The picture is made ${change > 0 ? 'brighter' : 'darker'} by **${Math.abs(change)}**, and every value is held between 0 and 255. What is the dot now?`, answer: held, hint: 'Work out the sum first. Then ask whether it still fits in a byte.', why: `${v} ${change > 0 ? '+' : '−'} ${Math.abs(change)} = ${minus(sum)}.${sum !== held ? ` That is outside 0 to 255, so it is held at ${held}.` : ' That fits, so it stays.'}` }
    },
  },
  fourbytes: {
    title: 'Read a size from a header',
    make(pick) {
      const n = pick(257, 4000), high = Math.floor(n / 256), low = n % 256
      return {
        q: `In a PNG header the width is the four bytes **0 0 ${high} ${low}**. How many dots wide is the picture?`,
        answer: n,
        hint: 'The last byte counts ones, and the one before it counts groups of 256.',
        why: `${high} × 256 + ${low} = ${n}. The two zeros in front are there for pictures more than 65,535 dots wide.`,
      }
    },
  },
}
