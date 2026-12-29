// Practice for the part on sending bytes. See drills.js for what make() returns.
import { GROUPS, inspect, protect, sumCheck } from './sending.js'
export const SENDING_DRILLS = {
  packetcount: {
    title: 'Count the packets',
    make(pick) {
      const size = pick(2, 14) * 100, n = pick(3, 30), rest = pick(1, size - 1), head = [20, 28, 40][pick(0, 2)], total = size * n + rest
      return [
        { q: `**${total.toLocaleString('en')}** bytes are sent in packets with up to **${size}** bytes of data each. How many packets?`, answer: n + 1, hint: 'How many full ones, and is anything left over?', why: `${n} full packets carry ${(n * size).toLocaleString('en')} bytes, and ${rest} are left for one more: ${n + 1}.` },
        { q: `A message is sent in **${n}** packets. Each has a header of **${head}** bytes. How many bytes are only headers?`, answer: n * head, hint: 'Every packet needs its own header.', why: `${n} × ${head} = ${n * head}. With bigger packets there would be fewer headers.` },
      ][pick(0, 1)]
    },
  },
  sumcheck: {
    title: 'Work out the check',
    make(pick) {
      const bytes = Array.from({ length: pick(3, 5) }, () => pick(20, 220)), sum = bytes.reduce((a, b) => a + b, 0)
      return { q: `The check is the sum of the bytes, kept in one byte (\`% 256\`). What is it for **${bytes.join(', ')}**?`, answer: sumCheck(bytes), hint: 'Add them, then take away 256 as often as you can.', why: `The sum is ${sum}${sum > 255 ? `, and ${sum} − ${Math.floor(sum / 256)} × 256 = ${sum % 256}` : ', which fits in a byte'}.` }
    },
  },
  crcstep: {
    title: 'One step of a CRC',
    make(pick) {
      const n = pick(1, 15), four = v => v.toString(2).padStart(4, '0'), moved = n >> 1, out = n & 1
      return { q: `A tiny register has four bits: \`${four(n)}\`. The pattern is \`1001\`. Do **one step**: move right, and if a 1 fell out, XOR with the pattern. Which **number** is in the register then?`, answer: out ? moved ^ 9 : moved, hint: `The bit that falls out is the last one, a ${out}. The places are worth 8, 4, 2, 1.`, why: `Moved right it is \`${four(moved)}\`. ${out ? `A 1 fell out, so XOR with \`1001\` gives \`${four(moved ^ 9)}\`, which is ${moved ^ 9}.` : `A 0 fell out, so that is all: ${moved}.`}` }
    },
  },
  whichplace: {
    title: 'Which bit is wrong?',
    make(pick) {
      const word = protect([pick(0, 1), pick(0, 1), pick(0, 1), pick(0, 1)]), place = pick(1, 7), got = word.map((b, i) => i + 1 === place ? 1 - b : b), { failing } = inspect(got)
      return { q: `A word arrives as \`${got.join(' ')}\` (places 1 to 7). Check 1 looks at places 1, 3, 5, 7; check 2 at 2, 3, 6, 7; check 4 at 4, 5, 6, 7. Each should find an **even** number of ones. At which place is the wrong bit?`, answer: place, hint: 'Count the ones for each check. Add the names of the checks that fail.', why: `${Object.entries(GROUPS).map(([p, g]) => `Check ${p}: ${g.map(q => got[q - 1]).join(' ')}, ${failing.includes(Number(p)) ? 'odd' : 'even'}`).join('. ')}. ${failing.join(' + ')}${failing.length > 1 ? ` = ${place}` : ''}: place ${place}.` }
    },
  },
  stillneeded: {
    title: 'Wait, or read?',
    make(pick) {
      const length = pick(5, 60), have = pick(1, length)
      return { q: `Every message has **4 bytes** in front that give its length. You have received the four bytes, and they say **${length}**, and then **${have}** ${have === 1 ? 'byte' : 'bytes'} of the message. How many more do you have to wait for?`, answer: length - have, hint: 'The length counts the message, without the four bytes.', why: `${length} − ${have} = ${length - have}.${length === have ? ' It is all there.' : ''}` }
    },
  },
  transfer: {
    title: 'How long does it take?',
    make(pick) {
      const speed = [8, 16, 40, 80, 100, 200][pick(0, 5)], seconds = pick(2, 30), mega = speed * seconds / 8
      return Number.isInteger(mega) && pick(0, 1)
        ? { q: `A line carries **${speed} megabits** a second. How many seconds does a file of **${mega} megabytes** take?`, answer: seconds, hint: 'Bits and bytes! First turn the megabytes into megabits.', why: `${mega} megabytes are ${mega * 8} megabits, and ${mega * 8} ÷ ${speed} = ${seconds}.` }
        : { q: `A line carries **${speed} megabits** a second. How many **megabytes** a second is that?`, answer: speed / 8, hint: 'Eight bits are a byte.', why: `${speed} ÷ 8 = ${speed / 8}.` }
    },
  },
}
