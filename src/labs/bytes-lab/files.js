// The rules behind the part on files: byte order, ways to lay out a list, signatures, Base64, and
// reading a piece at a time. No React here.
import { readUtf8, utf8 } from './bits.js'

export const toBytes = (n, size, order) => {
  const big = Array.from({ length: size }, (_, i) => Math.floor(n / 256 ** (size - 1 - i)) % 256)
  return order === 'big' ? big : big.reverse()
}
export const fromBytes = (bytes, order) => (order === 'big' ? bytes : [...bytes].reverse()).reduce((sum, b) => sum * 256 + b, 0)

/** Three ways to put names in a row of bytes. write gives [{ bytes, role }]; read gives the names back. */
export const LAYOUTS = {
  'a comma between': {
    write: names => names.flatMap((name, i) => [...(i ? [{ bytes: [44], role: 'label' }] : []), { bytes: utf8(name), role: 'right' }]),
    read: bytes => readUtf8(bytes).split(','),
    about: 'The reader cuts at every comma. A comma inside a name cuts the name in two.',
  },
  'the length in front': {
    write: names => names.flatMap(name => [{ bytes: [utf8(name).length], role: 'label' }, { bytes: utf8(name), role: 'right' }]),
    read: bytes => { const out = []; for (let at = 0; at < bytes.length; at += 1 + bytes[at]) out.push(readUtf8(bytes.slice(at + 1, at + 1 + bytes[at]))); return out },
    about: 'The reader takes a number, then that many bytes. It never looks inside the name, so any character may be in it.',
  },
  'always 6 bytes': {
    write: names => names.map(name => { const b = utf8(name).slice(0, 6); return { bytes: [...b, ...Array(6 - b.length).fill(0)], role: 'right' } }),
    read: bytes => Array.from({ length: bytes.length / 6 }, (_, i) => readUtf8(bytes.slice(i * 6, i * 6 + 6).filter(Boolean))),
    about: 'Name number 1,000 begins at byte 6,000, so the reader can jump straight there. Short names waste room, and long ones are cut off.',
  },
}

const text = s => [...s].map(c => c.charCodeAt(0))
export const MYSTERIES = [
  { bytes: [137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 2, 128, 0, 0, 1, 224], kind: 'PNG picture', reads: 'Bytes 16 to 19 are the width, big part first: 2 × 256 + 128 = 640. Then the height: 1 × 256 + 224 = 480.' },
  { bytes: [...text('RIFF'), 36, 62, 0, 0, ...text('WAVEfmt '), 16, 0, 0, 0, 1, 0, 1, 0], kind: 'WAV sound', reads: 'RIFF alone isn\'t enough, because films use it too. The letters WAVE at byte 8 decide it.' },
  { bytes: [80, 75, 3, 4, 20, 0, 0, 0, 8, 0, 114, 101, 156, 91, 33, 7, 88, 201, 12, 3, 0, 0, 40, 9], kind: 'ZIP file', reads: 'PK are the initials of Phil Katz, who made the format. A Word or Excel document begins like this too: it is a ZIP with other files inside.' },
  { bytes: [255, 216, 255, 224, 0, 16, 74, 70, 73, 70, 0, 1, 1, 1, 0, 72, 0, 72, 0, 0, 255, 219, 0, 67], kind: 'JPEG photo', reads: 'FF D8 FF, and a little later the letters JFIF.' },
  { bytes: [...text('GIF89a'), 64, 1, 200, 0, 247, 0, 0, 0, 0, 0, 51, 51, 51, 102, 102, 102, 153, 153], kind: 'GIF picture', reads: 'Bytes 6 and 7 are the width, but here the small part comes first: 64 + 1 × 256 = 320.' },
  { bytes: text('Dear Ana, thank you for '), kind: 'plain text', reads: 'No signature at all. Every byte is a letter, a space or a comma, so text is a good guess. It stays a guess.' },
]
export const KINDS = MYSTERIES.map(m => m.kind)

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
/** Up to three bytes as their bits, the four slots of six, and the four characters. */
export function sixes(bytes) {
  const bits = bytes.map(b => b.toString(2).padStart(8, '0')).join('')
  const slots = Array.from({ length: Math.ceil(bits.length / 6) }, (_, i) => bits.slice(i * 6, i * 6 + 6).padEnd(6, '0'))
  const out = slots.map(s => ALPHABET[parseInt(s, 2)]).join('')
  return { bits, slots, text: out.padEnd(4, '=') }
}
export function base64(bytes) {
  let out = ''
  for (let i = 0; i < bytes.length; i += 3) out += sixes(bytes.slice(i, i + 3)).text
  return out
}

/** How many bytes at the front are complete UTF-8 characters. What follows is the start of one that isn't all there. */
export function wholeUpTo(bytes) {
  for (let back = 1; back <= Math.min(3, bytes.length); back++) {
    const b = bytes[bytes.length - back]
    if (b >= 128 && b < 192) continue
    const needs = b >= 240 ? 4 : b >= 224 ? 3 : b >= 192 ? 2 : 1
    return needs > back ? bytes.length - back : bytes.length
  }
  return bytes.length
}
/** The steps of a reader that takes `size` bytes at a time and keeps back what isn't a whole character yet. */
export function readInPieces(bytes, size, keep = true) {
  const steps = []
  let left = []
  for (let at = 0; at < bytes.length; at += size) {
    const piece = bytes.slice(at, at + size), have = [...left, ...piece]
    const whole = keep ? wholeUpTo(have) : have.length
    left = have.slice(whole)
    steps.push({ piece, text: readUtf8(have.slice(0, whole)), left })
  }
  return steps
}
