// The rules behind the part on numbers: adding in columns, bytes below zero, the binary point, and the
// three slots of a floating-point number. No React here; the figures draw these and the tests check them.

export const signed = byte => byte > 127 ? byte - 256 : byte
export const minus = number => String(number).replace('-', '−')

/** Two bytes added column by column. Index 0 is the rightmost column; carry[i] is what enters column i. */
export function addColumns(a, b) {
  const carry = [0], sum = []
  for (let i = 0; i < 8; i++) {
    const total = ((a >> i) & 1) + ((b >> i) & 1) + carry[i]
    sum.push(total % 2)
    carry.push(total > 1 ? 1 : 0)
  }
  return { carry, sum, lost: carry[8], kept: (a + b) % 256 }
}

/** The bits after the point of top/bottom, by doubling. Whole numbers only, so nothing is rounded here. */
export function doublings(top, bottom, most = 12) {
  const steps = [], seen = new Map()
  let left = top % bottom
  while (left && steps.length < most && !seen.has(left)) {
    seen.set(left, steps.length)
    const twice = left * 2, bit = twice >= bottom ? 1 : 0
    steps.push({ left, twice, bit })
    left = twice - bit * bottom
  }
  return { steps, ends: left === 0, repeats: left && seen.has(left) ? seen.get(left) : null, next: left }
}

/** The 64 bits a computer keeps for a decimal number, cut into their slots. For ordinary numbers and 0. */
export function takeFloat(number) {
  const view = new DataView(new ArrayBuffer(8))
  view.setFloat64(0, number)
  const bits = view.getBigUint64(0).toString(2).padStart(64, '0')
  const stored = parseInt(bits.slice(1, 12), 2)
  return { bits, sign: bits[0], exponent: bits.slice(1, 12), after: bits.slice(12), stored, moved: stored - 1023 }
}

/** Every decimal digit of the number that is really stored. */
export const exactly = number => {
  const text = number.toFixed(100)
  return text.includes('.') ? text.replace(/\.?0+$/, '') : text
}

/** A typed number: 1,000 or −5 or 0.75. NaN when it isn't one. */
export function readNumber(text) {
  const plain = text.replace(/[\s,]/g, '').replace('−', '-')
  return /^-?(\d+\.?\d*|\.\d+)$/.test(plain) ? Number(plain) : NaN
}
