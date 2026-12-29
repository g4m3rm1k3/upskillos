// The rules behind the part on sending bytes: packets, checks, a code that repairs itself, message
// borders, and envelopes inside envelopes. No React here.
import { crc32 } from './pictures.js'

export const sumCheck = bytes => bytes.reduce((a, b) => a + b, 0) % 256
export { crc32 }

/** A message as packets: { number, of, check, data }. */
export const packetsOf = (bytes, size) => Array.from({ length: Math.ceil(bytes.length / size) }, (_, i) => { const data = bytes.slice(i * size, i * size + size); return { number: i, of: Math.ceil(bytes.length / size), check: sumCheck(data), data } })
/** What a receiver makes of the packets that came: the message, or what is missing and damaged. */
export function received(packets) {
  const good = new Map(), damaged = []
  for (const p of packets) if (sumCheck(p.data) === p.check) good.set(p.number, p.data); else damaged.push(p.number)
  const of = packets[0]?.of ?? 0, missing = Array.from({ length: of }, (_, i) => i).filter(i => !good.has(i))
  return { missing, damaged, bytes: missing.length || !of ? null : [...good.keys()].sort((a, b) => a - b).flatMap(i => good.get(i)) }
}

/** Ways to damage a message of at least six bytes; they hit the fifth and sixth. */
export const DAMAGE = {
  'nothing': b => b,
  'one bit flips': b => b.map((v, i) => i === 4 ? v ^ 4 : v),
  'two bytes change places': b => b.map((v, i) => i === 4 ? b[5] : i === 5 ? b[4] : v),
  'one goes up, one goes down': b => b.map((v, i) => i === 4 ? v + 1 : i === 5 ? v - 1 : v),
}

/** A small CRC of 8 bits, step by step: { crc, did, byte }. The real one works the same way with 32 bits. */
export const PATTERN = 0b10001100
export const crcStep = crc => crc & 1 ? crc >> 1 ^ PATTERN : crc >> 1
export function crcSteps(bytes) {
  const steps = [{ crc: 0, did: 'start', byte: -1 }]
  bytes.forEach((b, byte) => {
    steps.push({ crc: steps.at(-1).crc ^ b, did: 'mix', byte })
    for (let i = 0; i < 8; i++) { const { crc } = steps.at(-1); steps.push({ crc: crcStep(crc), did: crc & 1 ? 'pattern' : 'move', byte }) }
  })
  return steps
}
/** How long bytes take on a line: { waiting, sending } in seconds. */
export const trip = (bytes, megabits, delay) => ({ waiting: delay / 1000, sending: bytes * 8 / (megabits * 1e6) })

// ── A code that finds and repairs one wrong bit: places 1 to 7, checks at 1, 2 and 4 ─────────
export const GROUPS = { 1: [1, 3, 5, 7], 2: [2, 3, 6, 7], 4: [4, 5, 6, 7] }
export function protect(data) {
  const word = [0, 0, data[0], 0, data[1], data[2], data[3]]
  for (const [place, group] of Object.entries(GROUPS)) word[place - 1] = group.reduce((s, p) => s + word[p - 1], 0) % 2
  return word
}
export function inspect(word) {
  const failing = Object.keys(GROUPS).map(Number).filter(place => GROUPS[place].reduce((s, p) => s + word[p - 1], 0) % 2)
  return { failing, place: failing.reduce((a, b) => a + b, 0) }
}

// ── Messages in a stream ────────────────────────────────────────────────────
export const framed = messages => messages.flatMap(m => [m.length, ...m])
export function takeWhole(bytes) {
  const messages = []
  let at = 0
  while (at < bytes.length && at + 1 + bytes[at] <= bytes.length) { messages.push(bytes.slice(at + 1, at + 1 + bytes[at])); at += 1 + bytes[at] }
  return { messages, rest: bytes.slice(at) }
}

export const LAYERS = [
  { id: 'http', name: 'HTTP', adds: 'GET /cat.jpg HTTP/1.1 · Host: example.com', asks: 'What do I want?', says: 'The language of the web. The browser asks for a page or a picture, and the server answers with a number (200 for "here it is", 404 for "not found") and the bytes.', bytes: 44 },
  { id: 'tcp', name: 'TCP', adds: 'from port 50312 to port 80 · bytes 1 to 44', asks: 'Which program, and which part?', says: 'It numbers the bytes, so that the receiver can put them in order and ask again for what is missing. The port says which program on the computer gets them. UDP is the simple alternative: it has ports, but no order and no asking again.', bytes: 20 },
  { id: 'ip', name: 'IP', adds: 'from 192.168.1.20 to 93.184.216.34', asks: 'Which computer?', says: 'The address on the envelope. Every router on the way reads it and passes the packet on. IP promises nothing: a packet may get lost, arrive twice, or overtake another.', bytes: 20 },
  { id: 'wifi', name: 'Wi-Fi or cable', adds: 'to the next device · a CRC at the end', asks: 'Who is next?', says: 'This envelope only goes as far as the next device, your router. There it is taken off, and the packet gets a new one for the next stretch.', bytes: 18 },
]
