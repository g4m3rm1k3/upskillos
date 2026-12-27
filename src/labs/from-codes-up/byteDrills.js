// Drills on how data is stored: hexadecimal, masks, UTF-8, byte order, and a whole file read from its
// bytes. practice.js puts them in its list of skills, and practice.test.js checks every kind of question.
// A skill that no lesson of this lab teaches has `taught`, the Software Engineering lesson that does.

const bin = (n, width = 8) => n.toString(2).padStart(width, '0')
const bitsOf = n => [...bin(n)].map(Number)
const hex = n => n.toString(16).toUpperCase().padStart(2, '0')
const hexes = bytes => bytes.map(hex).join(' ')
const digit = v => v < 10 ? String(v) : `${'ABCDEF'[v - 10]} (${v})`
const WIRES = Array.from({ length: 8 }, (_, i) => `bit ${7 - i}`)

const sweLesson = (file, name) => ({ name, href: `#/lab/project-studio?track=swe-s01-ignition&lesson=swe-s01-ignition/${file}` })

const LETTERS = ['é', 'ñ', 'ü', 'ß', 'ø', 'Ω', 'π', 'λ', 'Ж', 'я', 'א', '€', '√', '→', 'あ', '中', '語']
const WIDER = ['😀', '🚀', '🎲']
export const utf8Of = text => [...new TextEncoder().encode(text)]

/** How one character's bytes are read: take each marker away, then each later byte adds six more bits. */
function unpack(bytes) {
  const marker = { 2: 192, 3: 224, 4: 240 }[bytes.length]
  const parts = bytes.map((b, i) => b - (i ? 128 : marker))
  const worths = parts.map((_, i) => 64 ** (parts.length - 1 - i))
  return `Take the markers off: ${bytes.map((b, i) => `${b} − ${i ? 128 : marker} = ${parts[i]}`).join(', ')}. Then ${parts.map((p, i) => worths[i] === 1 ? p : `${p} × ${worths[i]}`).join(' + ')} = ${parts.reduce((s, p, i) => s + p * worths[i], 0)}.`
}

/** A small file: 4 letters of mark, a name with its length, a count, that many two-byte scores, and flags. */
export function makeFile(r) {
  const name = r.pick(['ANA', 'BO', 'CLEO', 'DEV', 'EVE', 'FINN'])
  const scores = Array.from({ length: r.int(2, 4) }, () => r.int(1, 9) * 256 + r.int(1, 255))
  const flags = r.int(1, 15)
  const letters = text => [...text].map(ch => ch.charCodeAt(0))
  const bytes = [...letters('SAVE'), name.length, ...letters(name), scores.length, ...scores.flatMap(s => [s & 255, s >> 8]), flags]
  const countAt = 5 + name.length
  return { name, scores, flags, bytes, countAt, scoreAt: k => countAt + 1 + 2 * k, flagsAt: bytes.length - 1 }
}
const dump = bytes => Array.from({ length: Math.ceil(bytes.length / 8) }, (_, i) => `${hex(i * 8)}:  ${hexes(bytes.slice(i * 8, i * 8 + 8))}`).join('\n')

export const BYTE_SKILLS = [
  {
    id: 'hex', title: 'Bytes in hexadecimal', lesson: 'fcu-1-hex', know: "Four bits have 16 patterns, so one hex digit stands for exactly four bits: 0 to 9, then A = 10, B = 11, C = 12, D = 13, E = 14, F = 15. A byte is eight bits, so it is always two hex digits. The left digit counts sixteens and the right digit counts ones.\n\nExample: 200. 200 ÷ 16 is 12 with 8 left over. 12 is C, so 200 is **C8**. In bits, C is 1100 and 8 is 1000: 11001000.",
    gen(r) {
      const n = r.int(17, 254), hi = n >> 4, lo = n & 15, kind = r.int(0, 2)
      if (kind === 0) return { prompt: `Write the byte **${n}** in hexadecimal.`, kind: 'hex', answer: hex(n),
        hint: `How many sixteens fit in ${n}, and what is left over? Each of those is one digit.`,
        why: `${n} = ${hi} × 16 + ${lo}. The digits are ${digit(hi)} and ${digit(lo)}: ${hex(n)}.` }
      if (kind === 1) return { prompt: `What number is the hex byte **${hex(n)}**?`, kind: 'number', answer: n,
        hint: 'The left digit counts sixteens, the right digit counts ones. A is 10, F is 15.',
        why: `${digit(hi)} sixteens and ${digit(lo)} ones: ${hi} × 16 + ${lo} = ${n}.` }
      return { prompt: `Write the bits **${bin(n)}** in hexadecimal.`, kind: 'hex', answer: hex(n),
        hint: 'Cut the eight bits into two groups of four. Each group is one digit.',
        why: `${bin(hi, 4)} is ${digit(hi)} and ${bin(lo, 4)} is ${digit(lo)}: ${hex(n)}. No division is needed, because 16 is four doublings.` }
    },
  },
  {
    id: 'masks', title: 'Masks: change or read chosen bits', taught: sweLesson('01-03-02-bits-as-switches', 'Software Engineering 1.3.2, Bits as Switches'), know: "A mask is a number whose 1s mark the bits you care about. `1 << n` is a 1 moved to bit n, counting from bit 0 on the right. Then:\n\n- `x | mask` sets those bits to 1, because anything OR 1 is 1.\n- `x & ~mask` clears them, because `~` turns the mask over and anything AND 0 is 0.\n- `x ^ mask` flips them, because XOR with 1 gives the opposite.\n- `(x >> n) & 7` reads the three bits that start at bit n: move them to the right end, then keep only those three (7 is 111).\n\nEvery bit where the mask changes nothing stays as it was.\n\nExample: x = 00001010, `x | (1 << 2)`. The mask is 00000100, so bit 2 becomes 1: **00001110**.",
    gen(r) {
      const x = r.int(17, 238), n = r.int(0, 7), m = 1 << n, kind = r.int(0, 3)
      if (kind === 3) {
        const at = r.int(1, 5), moved = x >> at
        return { prompt: `x = **${bin(x)}**. What number is \`(x >> ${at}) & 7\`?`, kind: 'number', answer: moved & 7,
          hint: `Drop the ${at} rightmost bit${at === 1 ? '' : 's'}, then keep only the last three bits of what is left.`,
          why: `Moved right by ${at}, x is ${bin(moved)}. 7 is 111, so only the last three bits survive: ${bin(moved & 7, 3)}, which is ${moved & 7}.` }
      }
      const [code, answer, does] = [
        [`x | (1 << ${n})`, x | m, 'OR sets it to 1'],
        [`x & ~(1 << ${n})`, x & ~m, 'AND with the turned-over mask clears it to 0'],
        [`x ^ (1 << ${n})`, x ^ m, 'XOR flips it'],
      ][kind]
      return { prompt: `x = **${bin(x)}**. Which byte is \`${code}\`?`, kind: 'bits', labels: WIRES, answer: bitsOf(answer),
        hint: `The mask marks bit ${n}, counting from 0 on the right. Every other bit stays as it is.`,
        why: `1 << ${n} is ${bin(m)}. Bit ${n} was ${x >> n & 1}, and ${does}. The rest stays the same: ${bin(answer)}${answer === x ? ', which is x unchanged' : ''}.` }
    },
  },
  {
    id: 'utf8', title: 'Characters as UTF-8 bytes', taught: sweLesson('01-01-01-what-a-file-holds', 'Software Engineering 1.1.1, What a File Holds'), know: "Every character has a number in Unicode, and UTF-8 stores that number in one to four bytes. The first bits of a byte say what it is, so a reader never has to guess:\n\n| Byte | What it is | Marker to take off |\n|---|---|---|\n| 0 to 127 | a whole character | none |\n| 128 to 191 | continues a character | 128 |\n| 192 to 223 | starts one of two bytes | 192 |\n| 224 to 239 | starts one of three bytes | 224 |\n| 240 to 247 | starts one of four bytes | 240 |\n\nA continuing byte has room for six bits, 64 values, so each earlier byte counts 64 times as much as the next.\n\nExample: 195, 169. 195 − 192 = 3 and 169 − 128 = 41, so the number is 3 × 64 + 41 = **233**, which is é.",
    gen(r) {
      const kind = r.int(0, 2)
      if (kind === 0) {
        const text = Array.from({ length: r.int(3, 5) }, () => r.pick([r.pick(['a', 'k', 'T', '7']), r.pick(LETTERS), r.pick([...LETTERS, ...WIDER])])).join('')
        const bytes = utf8Of(text), starts = bytes.filter(b => b < 128 || b > 191)
        return { prompt: `These bytes are UTF-8: **${bytes.join(', ')}**. How many characters are they?`, kind: 'number', answer: starts.length,
          hint: 'Bytes from 128 to 191 only continue a character. Count the others.',
          why: `The bytes that begin a character are ${starts.join(', ')}. That makes ${starts.length} characters in ${bytes.length} bytes: ${text}` }
      }
      if (kind === 1) {
        const ch = r.pick(LETTERS.filter(c => c !== 'é')), bytes = utf8Of(ch), n = ch.codePointAt(0)
        return { prompt: `The UTF-8 bytes **${bytes.join(', ')}** are one character. What is its Unicode number?`, kind: 'number', answer: n,
          hint: `Take off the markers (${bytes.length === 2 ? 192 : 224} from the first byte, 128 from the others). The last byte counts ones, the one before it counts 64s${bytes.length === 3 ? ', and the first counts 64 × 64 = 4096s' : ''}.`,
          why: `${unpack(bytes)} That is ${ch}.` }
      }
      const ch = r.pick(LETTERS.filter(c => utf8Of(c).length === 2)), n = ch.codePointAt(0), bytes = utf8Of(ch), first = Math.floor(n / 64), rest = n % 64, which = r.int(0, 1)
      return { prompt: `**${ch}** is number **${n}** and takes two bytes in UTF-8. What is its **${which ? 'second' : 'first'}** byte, in decimal?`, kind: 'number', answer: bytes[which],
        hint: `How many 64s are in ${n}, and what is left over? The first byte is 192 plus the count of 64s, the second is 128 plus what is left.`,
        why: `${n} = ${first} × 64 + ${rest}. 192 + ${first} = ${bytes[0]} and 128 + ${rest} = ${bytes[1]}, so the bytes are ${bytes.join(', ')}.` }
    },
  },
  {
    id: 'byte-order', title: 'Which byte comes first?', taught: sweLesson('01-03-03-fixed-width', 'Software Engineering 1.3.3, Fixed Width'), know: "A number above 255 takes more than one byte. In two bytes, one counts 256s and the other counts ones. Nothing in the bytes says which is which, so a format has to choose. **Big-endian** puts the byte that counts 256s first. **Little-endian** puts the ones first.\n\nIf the format says the number is **signed**, a total of 32,768 or more stands for a negative number: take away 65,536, one full turn of the two-byte wheel.\n\nExample: E8 03, little-endian. E8 is 232 ones and 03 is three 256s: 3 × 256 + 232 = **1000**. Read big-endian, the same bytes would be 232 × 256 + 3 = 59,395.",
    gen(r) {
      const kind = r.int(0, 3), little = kind === 3 || r.int(0, 1) === 1, order = little ? 'little-endian' : 'big-endian'
      const n = kind === 3 ? 65536 - r.int(2, 600) : r.int(1, 20) * 256 + r.int(0, 255)
      const hi = n >> 8, lo = n & 255, bytes = little ? [lo, hi] : [hi, lo]
      if (kind === 0) return { prompt: `Store **${n}** in two bytes, **${order}**. Write them in hexadecimal, in the order they sit in the file.`, kind: 'hex', answer: hexes(bytes),
        hint: `How many 256s are in ${n}, and what is left over? ${little ? 'Little-endian puts the ones first.' : 'Big-endian puts the 256s first.'}`,
        why: `${n} = ${hi} × 256 + ${lo}. ${hi} is ${hex(hi)} and ${lo} is ${hex(lo)}. ${little ? 'The ones go first' : 'The 256s go first'}: ${hexes(bytes)}.` }
      if (kind === 3) return { prompt: `A file holds **${hexes(bytes)}**, a **signed** two-byte number, **${order}**. What number is it?`, kind: 'number', answer: n - 65536,
        hint: 'Work out the number as usual. It is 32,768 or more, so take away 65,536.',
        why: `${hi} × 256 + ${lo} = ${n}. That is 32,768 or more, so signed it means ${n} − 65536 = −${65536 - n}.` }
      return { prompt: `A file holds **${hexes(bytes)}**, an unsigned two-byte number, **${order}**. What number is it?`, kind: 'number', answer: n,
        hint: `Turn each byte into a number. ${little ? 'The second' : 'The first'} one counts 256s.`,
        why: `${hex(hi)} is ${hi} and counts 256s. ${hex(lo)} is ${lo} and counts ones. ${hi} × 256 + ${lo} = ${n}.` }
    },
  },
  {
    id: 'raw-file', title: 'Read a file from its bytes', taught: sweLesson('01-03-01-place-value', 'Software Engineering 1.3.1, Place Value'), know: "A game writes its save files by this rule, in this order:\n\n1. Four letters, `SAVE` (53 41 56 45).\n2. One byte: how many letters the player's name has. Then the letters, one byte each.\n3. One byte: how many scores follow. Then the scores, two bytes each, unsigned and little-endian.\n4. One byte of flags. Bit 0 is sound, bit 1 music, bit 2 hard mode, bit 3 finished.\n\nThe name can be any length, so you can't know in advance where the scores are. You walk through the bytes, and each count tells you how far to go. The number before each colon is the offset of that row's first byte, in hex. Offsets start at 0.\n\nExample: `53 41 56 45 02 42 4F 01 2C 01 03`. The name has 2 letters (42 4F), 1 score follows, and it is 2C 01: 1 × 256 + 44 = **300**. The flags are 03, binary 0011: sound and music.",
    gen(r) {
      const f = makeFile(r), k = r.int(0, f.scores.length - 1), kind = r.int(0, 3)
      const nth = ['first', 'second', 'third', 'fourth'][k], at = f.scoreAt(k), pair = f.bytes.slice(at, at + 2)
      const walk = `The name's length is at offset 4: ${f.name.length}, so the name fills offsets 5 to ${f.countAt - 1} and the score count is at offset ${f.countAt}.`
      const q = { dump: dump(f.bytes) }
      if (kind === 0) return { ...q, prompt: 'How many scores does this file hold?', kind: 'number', answer: f.scores.length,
        hint: 'Read the name\'s length at offset 4, step over that many letters, and read the next byte.', why: `${walk} It holds ${f.scores.length}.` }
      if (kind === 1) return { ...q, prompt: `At what offset does the **${nth}** score begin? (Answer in decimal.)`, kind: 'number', answer: at,
        hint: 'Find the score count first. The scores begin right after it and take two bytes each.',
        why: `${walk} The scores begin at ${f.scoreAt(0)}${k ? `, and ${k} score${k === 1 ? '' : 's'} of two bytes come${k === 1 ? 's' : ''} before this one: ${f.scoreAt(0)} + ${2 * k} = ${at}` : ''}.` }
      if (kind === 2) return { ...q, prompt: `What is the **${nth}** score?`, kind: 'number', answer: f.scores[k],
        hint: 'Find where the scores begin, count two bytes for each, and remember that the ones come first.',
        why: `${walk} This score is at offset ${at}: ${hexes(pair)}. Little-endian, that is ${pair[1]} × 256 + ${pair[0]} = ${f.scores[k]}.` }
      const bit = r.int(0, 3), setting = ['sound', 'music', 'hard mode', 'finished'][bit], on = f.flags >> bit & 1
      return { ...q, prompt: `Is **${setting}** on in this file?`, kind: 'choice', options: ['Yes', 'No'], answer: on ? 'Yes' : 'No',
        hint: `The flags are the last byte. ${setting[0].toUpperCase()}${setting.slice(1)} is bit ${bit}, counting from 0 on the right.`,
        why: `The last byte is ${hex(f.flags)}, whose low four bits are ${bin(f.flags, 4)}. Bit ${bit} is ${on}, so ${setting} is ${on ? 'on' : 'off'}.` }
    },
  },
]
