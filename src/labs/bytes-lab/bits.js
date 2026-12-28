// The rules the whole lab rests on: a number as bits, a character as UTF-8, and what each bit of it
// stands for. No React here; the figures draw what these return, and bits.test.js checks them.

export const toBits = (number, width) => number.toString(2).padStart(width, '0')
export const toHex = byte => byte.toString(16).toUpperCase().padStart(2, '0')

/** UTF-8's four shapes. `slots` is how many data bits each byte has, left to right. */
export const SHAPES = [
  { bytes: 1, upTo: 0x7f, labels: ['0'], slots: [7] },
  { bytes: 2, upTo: 0x7ff, labels: ['110', '10'], slots: [5, 6] },
  { bytes: 3, upTo: 0xffff, labels: ['1110', '10', '10'], slots: [4, 6, 6] },
  { bytes: 4, upTo: 0x10ffff, labels: ['11110', '10', '10', '10'], slots: [3, 6, 6, 6] },
]
export const shapeOf = number => SHAPES.find(shape => number <= shape.upTo)

const LABEL_MEANING = {
  0: 'a whole character, in this one byte',
  10: 'this byte continues a character that started earlier',
  110: 'a character of two bytes starts here',
  1110: 'a character of three bytes starts here',
  11110: 'a character of four bytes starts here',
}
export const labelMeaning = label => LABEL_MEANING[label]

/** The label at the front of a byte, or null for a byte UTF-8 never uses (248 to 255). */
export function labelOf(byte) {
  return ['0', '10', '110', '1110', '11110'].find(label => toBits(byte, 8).startsWith(label)) ?? null
}

/** One character, taken apart: its number, and for each byte its label, its slot and the slot's worth. */
export function takeApart(character) {
  const number = character.codePointAt(0)
  const shape = shapeOf(number)
  const total = shape.slots.reduce((a, b) => a + b, 0)
  const bits = toBits(number, total)
  let at = 0
  const bytes = shape.slots.map((width, i) => {
    const data = bits.slice(at, at + width)
    at += width
    const value = parseInt(shape.labels[i] + data, 2)
    return { label: shape.labels[i], data, slot: parseInt(data, 2), worth: 2 ** (total - at), value, hex: toHex(value) }
  })
  return { character, number, bits, bytes }
}

export const utf8 = text => [...text].flatMap(c => takeApart(c).bytes.map(b => b.value))

/** What one bit of one byte stands for. `bit` counts from the left, 0 to 7. */
export function explainBit(parts, byteIndex, bit) {
  const byte = parts.bytes[byteIndex]
  const on = toBits(byte.value, 8)[bit] === '1'
  const inByte = 2 ** (7 - bit)
  if (bit < byte.label.length) {
    return { role: 'label', on, inByte, text: `This bit is part of the label ${byte.label}, which says: ${labelMeaning(byte.label)}. It adds nothing to the character's number.` }
  }
  const inNumber = inByte * byte.worth
  const one = byte.worth === 1
  const place = one
    ? `This slot holds what is left over, so here ${inByte} is just ${inByte}.`
    : `This slot counts groups of ${byte.worth}, so ${inByte} here means ${inByte} × ${byte.worth} = ${inNumber} in the character's number.`
  return { role: 'data', on, inByte, inNumber, text: `${place} The bit is ${on ? `on, so ${inNumber} is counted` : 'off, so nothing is added'}.` }
}

/** Bytes to text the way a careful reader does it: a byte that breaks the rules becomes �. */
export const readUtf8 = bytes => new TextDecoder('utf-8').decode(Uint8Array.from(bytes))
/** Latin-1: every byte is one character, whose number is the byte. */
export const readLatin1 = bytes => bytes.map(b => String.fromCharCode(b)).join('')

const CONTROL = { 0: 'nothing (NUL)', 9: 'a tab', 10: 'a new line', 13: 'a carriage return', 27: 'escape', 32: 'a space', 127: 'delete' }
export const showByteAscii = byte => byte > 127 ? null : CONTROL[byte] ?? (byte < 32 ? 'a control code' : String.fromCharCode(byte))

/** The same bytes under different rules: [{ rule, value, how }]. Takes one to four bytes. */
export function readings(bytes) {
  const n = bytes.length
  const big = bytes.reduce((sum, b) => sum * 256 + b, 0)
  const out = []
  if (n === 1) {
    out.push({ rule: 'A number from 0 to 255', value: String(big), how: 'Add the worths of the bits that are on: 128, 64, 32, 16, 8, 4, 2, 1.' })
    out.push({ rule: 'A number from −128 to 127', value: String(big > 127 ? big - 256 : big), how: 'The same worths, except that the left bit is worth −128 instead of 128.' })
    out.push({ rule: 'A shade of grey', value: `${Math.round(big / 2.55)}% white`, colour: `rgb(${big},${big},${big})`, how: '0 is black, 255 is white, and the rest lie between.' })
    out.push({ rule: 'Eight yes-or-no answers', value: [...toBits(big, 8)].map(b => b === '1' ? 'yes' : 'no').join(' '), how: 'Each bit is its own answer. What the questions were is not in the byte.' })
  } else {
    const little = [...bytes].reverse().reduce((sum, b) => sum * 256 + b, 0)
    out.push({ rule: 'One number, big part first', value: big.toLocaleString('en'), how: 'The left byte counts the biggest groups; every byte to its right counts groups 256 times smaller.' })
    out.push({ rule: 'One number, small part first', value: little.toLocaleString('en'), how: 'The same rule with the bytes taken from the right. Most processors store numbers this way.' })
  }
  if (n === 3) out.push({ rule: 'A colour', value: `red ${bytes[0]}, green ${bytes[1]}, blue ${bytes[2]}`, colour: `rgb(${bytes.join(',')})`, how: 'One byte for the strength of each light in a dot on the screen.' })
  const text = readUtf8(bytes)
  const valid = !text.includes('\uFFFD')
  out.push({ rule: 'Text, stored as UTF-8', value: valid ? printable(text) : 'not valid', how: valid ? 'The front of each byte says where characters start.' : 'The labels at the front of these bytes don\'t fit together, so this isn\'t UTF-8 text.' })
  out.push({ rule: 'Text, stored as Latin-1', value: printable(readLatin1(bytes)), how: 'Every byte is one character. This rule never fails, even when it is the wrong one.' })
  return out
}
const printable = text => [...text].map(c => { const n = c.codePointAt(0); return n < 32 || (n >= 127 && n < 160) || n === 173 ? '·' : c }).join('')

/** "195 169" or "C3 A9" to bytes; null when it isn't one to four bytes. */
export function parseBytes(text, base) {
  const words = text.trim().split(/[\s,]+/).filter(Boolean)
  const ok = base === 16 ? /^(0x)?[0-9a-f]{1,2}$/i : /^\d{1,3}$/
  if (!words.length || words.length > 4 || !words.every(w => ok.test(w))) return null
  const bytes = words.map(w => parseInt(w.replace(/^0x/i, ''), base))
  return bytes.every(b => b <= 255) ? bytes : null
}
