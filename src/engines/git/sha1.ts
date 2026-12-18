// SHA-1 of a text, as 40 hex digits. Git names every object by this hash, so the practice
// repository gives a file the same hash as real Git does. Synchronous, unlike the browser's
// crypto.subtle, because every Git operation needs it on the spot.

const rotateLeft = (value: number, bits: number) => (value << bits) | (value >>> (32 - bits))

export function sha1(text: string): string {
  const bytes = new TextEncoder().encode(text)
  // Padding: a 1 bit, zeros, then the length in bits, filling whole 64-byte blocks.
  const padded = new Uint8Array((((bytes.length + 8) >> 6) + 1) * 64)
  padded.set(bytes)
  padded[bytes.length] = 0x80
  const view = new DataView(padded.buffer)
  view.setUint32(padded.length - 8, Math.floor((bytes.length * 8) / 2 ** 32))
  view.setUint32(padded.length - 4, bytes.length * 8)

  const state = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0]
  const words = new Int32Array(80)
  for (let block = 0; block < padded.length; block += 64) {
    for (let i = 0; i < 16; i++) words[i] = view.getInt32(block + i * 4)
    for (let i = 16; i < 80; i++) words[i] = rotateLeft(words[i - 3] ^ words[i - 8] ^ words[i - 14] ^ words[i - 16], 1)
    let [a, b, c, d, e] = state
    for (let i = 0; i < 80; i++) {
      const [mix, constant] = i < 20 ? [(b & c) | (~b & d), 0x5a827999]
        : i < 40 ? [b ^ c ^ d, 0x6ed9eba1]
        : i < 60 ? [(b & c) | (b & d) | (c & d), 0x8f1bbcdc]
        : [b ^ c ^ d, 0xca62c1d6]
      const next = (rotateLeft(a, 5) + mix + e + constant + words[i]) | 0
      ;[e, d, c, b, a] = [d, c, rotateLeft(b, 30), a, next]
    }
    ;[a, b, c, d, e].forEach((value, i) => { state[i] = (state[i] + value) | 0 })
  }
  return state.map(value => (value >>> 0).toString(16).padStart(8, '0')).join('')
}
