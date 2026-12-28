// Practice for the part on files and streams. See drills.js for what make() returns.
import { ALPHABET, base64, fromBytes } from './files.js'
import { toBits } from './bits.js'

export const FILE_DRILLS = {
  readorder: {
    title: 'Read two bytes',
    make(pick) {
      const a = pick(1, 40), b = pick(1, 255), big = pick(0, 1) === 1
      return {
        q: `A file holds the two bytes \`${a} ${b}\`. The number was written with the **${big ? 'big' : 'small'} part first**. What is it?`,
        answer: fromBytes([a, b], big ? 'big' : 'little'),
        hint: `One of them counts ones, and the other counts groups of 256. Which one is the big part here?`,
        why: big ? `${a} × 256 + ${b} = ${a * 256 + b}.` : `${a} + ${b} × 256 = ${b * 256 + a}.`,
      }
    },
  },
  fieldstart: {
    title: 'Where does the next one begin?',
    make(pick) {
      const names = ['Ana', 'Ben', 'Zoë', 'Mia', 'José', 'Li', 'Omar', 'Renée']
      const one = names[pick(0, 7)], two = names[pick(0, 7)], size = n => new TextEncoder().encode(n).length
      const fixed = pick(0, 2) === 0
      if (fixed) { const width = pick(8, 40), n = pick(3, 500); return { q: `Every record takes exactly **${width}** bytes. At which byte does record number **${n}** begin? Count records and bytes from 0.`, answer: width * n, hint: `How many records come before it, and how long is each?`, why: `${n} records of ${width} bytes come before it: ${n} × ${width} = ${width * n}. With a fixed size you can jump there without reading the others.` } }
      return {
        q: `A file holds names, each with **one length byte in front**: first **${one}**, then **${two}**, then a third. At which byte does the length of the **third** name stand? Count from 0, and mind letters that take two bytes.`,
        answer: 2 + size(one) + size(two),
        hint: 'One length byte and the bytes of the name, twice. ë and é take two bytes each.',
        why: `1 + ${size(one)} for ${one} and 1 + ${size(two)} for ${two}: ${2 + size(one) + size(two)}.`,
      }
    },
  },
  headerfield: {
    title: 'Read a field from a header',
    make(pick) {
      const gif = pick(0, 1) === 1, w = pick(260, 2000), h = pick(260, 2000), askW = pick(0, 1) === 1
      const two = n => gif ? `${n % 256} ${Math.floor(n / 256)}` : `0 0 ${Math.floor(n / 256)} ${n % 256}`
      const n = askW ? w : h
      return {
        q: gif ? `A GIF begins \`71 73 70 56 57 97 ${two(w)} ${two(h)}\`. The width stands at byte 6 and the height at byte 8, two bytes each, **small part first**. What is the **${askW ? 'width' : 'height'}**?` : `In a PNG, bytes 16 to 23 are \`${two(w)} ${two(h)}\`: the width and then the height, four bytes each, **big part first**. What is the **${askW ? 'width' : 'height'}**?`,
        answer: n,
        hint: `Take \`${two(n)}\`. Which byte counts groups of 256?`,
        why: `${Math.floor(n / 256)} × 256 + ${n % 256} = ${n}.`,
      }
    },
  },
  sixslot: {
    title: 'Six bits for a character',
    make(pick) {
      const v = pick(0, 61), size = pick(2, 60)
      if (pick(0, 2) === 0) return { q: `How many characters of Base64 do **${size} bytes** become, together with the \`=\` at the end?`, answer: base64(Array(size).fill(0)).length, hint: 'Each group of three bytes makes four characters. A group that isn\'t full makes four as well.', why: `${size} bytes are ${Math.ceil(size / 3)} groups of three${size % 3 ? ', the last one not full' : ''}, and ${Math.ceil(size / 3)} × 4 = ${Math.ceil(size / 3) * 4}.` }
      return {
        q: `Which number from 0 to 63 is the Base64 character \`${ALPHABET[v]}\`? (\`A\` to \`Z\` are 0 to 25, \`a\` to \`z\` are 26 to 51, and \`0\` to \`9\` are 52 to 61.)`,
        answer: v,
        hint: v < 26 ? 'Count from A = 0.' : v < 52 ? 'Count from a = 0, then add 26.' : 'Add 52 to the digit.',
        why: `${v < 26 ? `Counted from A = 0 it is ${v}` : v < 52 ? `26 + ${v - 26} = ${v}` : `52 + ${v - 52} = ${v}`}. Its six bits are ${toBits(v, 6)}.`,
      }
    },
  },
  pieces: {
    title: 'How many reads?',
    make(pick) {
      const size = [64, 100, 256, 1000][pick(0, 3)], full = pick(2, 40), rest = pick(0, 2) ? pick(1, size - 1) : 0, total = size * full + rest
      return {
        q: `A file has **${total.toLocaleString('en')}** bytes. You read it in pieces of **${size}**. How many pieces with something in them do you get?`,
        answer: full + (rest ? 1 : 0),
        hint: `How many full pieces fit, and is anything left over?`,
        why: `${full} full pieces are ${(size * full).toLocaleString('en')} bytes. ${rest ? `${rest} are left over and come in one more, smaller piece: ${full + 1}.` : 'Nothing is left over.'} After that, one more read gives nothing, and that is how you know it is the end.`,
      }
    },
  },
}
