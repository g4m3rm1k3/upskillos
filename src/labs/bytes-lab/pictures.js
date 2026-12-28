// The rules behind the part on pictures: dots as bits, rules that draw, edits, and a PNG file whose
// every byte is explained. No React here; the figures draw these and the tests check them.

export const SHAPES = {
  'a face': [60, 66, 165, 129, 165, 153, 66, 60],
  'a heart': [102, 255, 255, 255, 126, 60, 24, 0],
  'a letter A': [24, 36, 66, 66, 126, 66, 66, 0],
  nothing: [0, 0, 0, 0, 0, 0, 0, 0],
}

/** Dots in one long line, laid out again in rows of `width`. A last row that isn't full stays short. */
export const layOut = (line, width) => Array.from({ length: Math.ceil(line.length / width) }, (_, y) => line.slice(y * width, (y + 1) * width))

export const hexOf = rgb => '#' + rgb.map(v => v.toString(16).toUpperCase().padStart(2, '0')).join('')
export const greyOf = ([r, g, b]) => Math.floor((299 * r + 587 * g + 114 * b) / 1000)

/** Rules that give a dot its brightness from its place. `how` shows the sum for one dot. */
export const RULES = {
  'left to right': { at: (x, y, n) => Math.floor(x * 255 / (n - 1)), how: (x, y, n) => `${x} × 255 // ${n - 1} = ${Math.floor(x * 255 / (n - 1))}. The row doesn't matter, so every row is the same.` },
  stripes: { at: x => Math.floor(x / 4) % 2 * 255, how: x => `${x} // 4 = ${Math.floor(x / 4)}, which is ${Math.floor(x / 4) % 2 ? 'odd: white' : 'even: black'}. The stripes are 4 dots wide.` },
  squares: { at: (x, y) => (Math.floor(x / 4) + Math.floor(y / 4)) % 2 * 255, how: (x, y) => { const a = Math.floor(x / 4), b = Math.floor(y / 4); return `Column ${x} is in block ${a} and row ${y} in block ${b}. ${a} + ${b} = ${a + b}, which is ${(a + b) % 2 ? 'odd: white' : 'even: black'}.` } },
  'a disc': { at: (x, y) => (x - 10) ** 2 + (y - 10) ** 2 < 64 ? 255 : 0, how: (x, y) => { const a = Math.abs(x - 10), b = Math.abs(y - 10); return `From the middle it is ${a} across and ${b} down: ${a} × ${a} + ${b} × ${b} = ${a * a + b * b}, which is ${a * a + b * b < 64 ? 'less than 8 × 8 = 64: inside' : 'not less than 8 × 8 = 64: outside'}.` } },
}
export const drawRule = (rule, n = 21) => Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => RULES[rule].at(x, y, n)))

/** The picture the editing lesson works on: a moon over a hill. Not the same mirrored or turned. */
export const MOON = Array.from({ length: 24 }, (_, y) => Array.from({ length: 24 }, (_, x) => {
  if ((x - 7) ** 2 + (y - 7) ** 2 < 20) return 230
  return y > 17 - Math.floor(x / 4) ? 60 + x * 3 : 110 - y * 3
}))
const keep = v => Math.max(0, Math.min(255, v))
export const EDITS = {
  'brighter by 60': { run: p => p.map(row => row.map(v => keep(v + 60))), how: v => v + 60 > 255 ? `${v} + 60 = ${v + 60}. That is more than 255, so it is held at 255.` : `${v} + 60 = ${v + 60}.` },
  'brighter, not held': { run: p => p.map(row => row.map(v => (v + 60) % 256)), how: v => v + 60 > 255 ? `${v} + 60 = ${v + 60}. The byte wraps to ${v + 60 - 256}, so the brightest dots turn dark.` : `${v} + 60 = ${v + 60}.` },
  'negative': { run: p => p.map(row => row.map(v => 255 - v)), how: v => `255 − ${v} = ${255 - v}.` },
  'mirrored': { run: p => p.map(row => [...row].reverse()), from: (x, y, n) => [n - 1 - x, y] },
  'turned right': { run: p => p[0].map((_, x) => p.map(row => row[x]).reverse()), from: (x, y, n) => [y, n - 1 - x] },
}

// ── PNG ────────────────────────────────────────────────────────────────────
const fourBytes = n => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]
const letters = text => [...text].map(c => c.charCodeAt(0))

export function crc32(bytes) {
  let crc = 0xffffffff
  for (const byte of bytes) {
    crc ^= byte
    for (let k = 0; k < 8; k++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1
  }
  return (crc ^ 0xffffffff) >>> 0
}
function adler32(bytes) {
  let a = 1, b = 0
  for (const byte of bytes) { a = (a + byte) % 65521; b = (b + a) % 65521 }
  return (b * 65536 + a) >>> 0
}

/** A PNG of a small colour picture, as fields: [{ part, name, bytes, says }]. The dots are packed but not made smaller. */
export function pngFields(rows) {
  const height = rows.length, width = rows[0].length
  const raw = rows.flatMap(row => [0, ...row.flat()])
  const packed = [0x78, 0x01, 1, raw.length & 255, raw.length >> 8, ~raw.length & 255, (~raw.length >> 8) & 255, ...raw, ...fourBytes(adler32(raw))]
  const chunk = (name, part, fields, about) => {
    const data = fields.flatMap(f => f.bytes)
    return [
      { part, name: 'length', bytes: fourBytes(data.length), says: `How many bytes of data follow the name: ${data.length}. It lets a reader skip a chunk it doesn't know.` },
      { part, name: 'name', bytes: letters(name), says: `The letters ${name}: ${about}` },
      ...fields.map(f => ({ part, ...f })),
      { part, name: 'check', bytes: fourBytes(crc32([...letters(name), ...data])), says: 'Worked out from the name and the data. The reader works it out again. If the two differ, something was damaged on the way.' },
    ]
  }
  return [
    { part: 'Signature', name: 'not text', bytes: [137], says: 'Is this a text file? No: 137 is more than 127, so it isn\'t an ASCII character. An old system that kept only seven bits would damage it, and the reader would see that at once.' },
    { part: 'Signature', name: 'PNG', bytes: [80, 78, 71], says: 'The letters PNG, for people who open the file in the wrong program.' },
    { part: 'Signature', name: 'line ends', bytes: [13, 10, 26, 10], says: 'Two kinds of line end and an old end-of-file mark. A program that "helpfully" changes line ends changes these too, and the reader notices.' },
    ...chunk('IHDR', 'Header', [
      { name: 'width', bytes: fourBytes(width), says: `How many dots are in a row: ${width}. Without this nobody could tell where a row ends.` },
      { name: 'height', bytes: fourBytes(height), says: `How many rows there are: ${height}.` },
      { name: 'kind', bytes: [8, 2, 0, 0, 0], says: '8 bits for each amount of light; 2 means red, green and blue. The three zeros choose the ordinary way of packing, filtering and ordering the rows.' },
    ], 'the header, which always comes first.'),
    ...chunk('IDAT', 'Dots', [{ name: 'dots', bytes: packed, says: `The rows, each with a 0 in front that means "stored as it is", wrapped by a packing method called zlib. The dots themselves are ${width} × ${height} × 3 = ${width * height * 3} of these ${packed.length} bytes.` }], 'image data.'),
    ...chunk('IEND', 'End', [], 'the end. A reader that never meets it knows that the file was cut short.'),
  ]
}
