// The parts of Node's `crypto` and of the `jsonwebtoken` package that lessons use, computed for real
// and synchronously (Web Crypto only offers promises). miniCrypto.test.js compares the results with
// Node's own. For lessons and tests: this code isn't hardened against timing attacks, so the app must
// never use it to protect anything.

const utf8 = (data) => (typeof data === 'string' ? new TextEncoder().encode(data) : data)

/** Bytes that print like a Buffer: toString('hex' | 'base64' | 'base64url' | 'utf8'). */
export class Bytes extends Uint8Array {
  toString(encoding = 'utf8') {
    if (encoding === 'hex') return Array.from(this, (b) => b.toString(16).padStart(2, '0')).join('')
    if (encoding === 'base64' || encoding === 'base64url') {
      const text = btoa(Array.from(this, (b) => String.fromCharCode(b)).join(''))
      return encoding === 'base64' ? text : text.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    }
    return new TextDecoder().decode(this)
  }
  static get [Symbol.species]() { return Bytes }
}
const encoded = (bytes, encoding) => (encoding ? bytes.toString(encoding) : bytes)

// ── SHA-256 ───────────────────────────────────────────────────────────────────

// The first 32 bits of the fractional parts of the cube roots (K) and square roots (START) of the first primes.
const primes = []
for (let n = 2; primes.length < 64; n++) if (primes.every((p) => n % p)) primes.push(n)
const fraction = (x) => ((x - Math.floor(x)) * 2 ** 32) | 0
const K = primes.map((p) => fraction(Math.cbrt(p)))
const START = primes.slice(0, 8).map((p) => fraction(Math.sqrt(p)))
const rotate = (x, n) => (x >>> n) | (x << (32 - n))

export function sha256(data) {
  const input = utf8(data)
  const padded = new Uint8Array(Math.ceil((input.length + 9) / 64) * 64)
  padded.set(input)
  padded[input.length] = 0x80
  const view = new DataView(padded.buffer)
  view.setUint32(padded.length - 8, Math.floor(input.length / 2 ** 29))
  view.setUint32(padded.length - 4, (input.length * 8) >>> 0)

  const h = [...START]
  const w = new Int32Array(64)
  for (let at = 0; at < padded.length; at += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getInt32(at + i * 4)
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15], b = w[i - 2]
      w[i] = w[i - 16] + (rotate(a, 7) ^ rotate(a, 18) ^ (a >>> 3)) + w[i - 7] + (rotate(b, 17) ^ rotate(b, 19) ^ (b >>> 10))
    }
    let [a, b, c, d, e, f, g, last] = h
    for (let i = 0; i < 64; i++) {
      const t1 = (last + (rotate(e, 6) ^ rotate(e, 11) ^ rotate(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0
      const t2 = ((rotate(a, 2) ^ rotate(a, 13) ^ rotate(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0
      last = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0
    }
    ;[a, b, c, d, e, f, g, last].forEach((v, i) => { h[i] = (h[i] + v) | 0 })
  }
  const out = new Bytes(32)
  h.forEach((v, i) => new DataView(out.buffer).setInt32(i * 4, v))
  return out
}

const concat = (...parts) => {
  const out = new Bytes(parts.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const part of parts) { out.set(part, at); at += part.length }
  return out
}

export function hmacSha256(key, data) {
  let k = utf8(key)
  if (k.length > 64) k = sha256(k)
  const pad = (byte) => Uint8Array.from({ length: 64 }, (_, i) => (k[i] ?? 0) ^ byte)
  return sha256(concat(pad(0x5c), sha256(concat(pad(0x36), utf8(data)))))
}

// ── MD5: only here to show why it is no good for passwords ────────────────────

export function md5(data) {
  const input = utf8(data)
  const padded = new Uint8Array(Math.ceil((input.length + 9) / 64) * 64)
  padded.set(input)
  padded[input.length] = 0x80
  const view = new DataView(padded.buffer)
  view.setUint32(padded.length - 8, (input.length * 8) >>> 0, true)
  const shifts = [[7, 12, 17, 22], [5, 9, 14, 20], [4, 11, 16, 23], [6, 10, 15, 21]]
  const h = [0x67452301, 0xefcdab89 | 0, 0x98badcfe | 0, 0x10325476]
  for (let at = 0; at < padded.length; at += 64) {
    let [a, b, c, d] = h
    for (let i = 0; i < 64; i++) {
      const round = i >> 4
      const f = [(b & c) | (~b & d), (d & b) | (~d & c), b ^ c ^ d, c ^ (b | ~d)][round]
      const g = [i, 5 * i + 1, 3 * i + 5, 7 * i][round] % 16
      const sum = (a + f + ((Math.abs(Math.sin(i + 1)) * 2 ** 32) | 0) + view.getInt32(at + g * 4, true)) | 0
      const shift = shifts[round][i % 4]
      a = d; d = c; c = b
      b = (b + ((sum << shift) | (sum >>> (32 - shift)))) | 0
    }
    ;[a, b, c, d].forEach((v, i) => { h[i] = (h[i] + v) | 0 })
  }
  const out = new Bytes(16)
  h.forEach((v, i) => new DataView(out.buffer).setInt32(i * 4, v, true))
  return out
}

// ── scrypt (RFC 7914) ─────────────────────────────────────────────────────────

// PBKDF2-HMAC-SHA256 with one iteration, which is all scrypt needs.
function pbkdf2Once(password, salt, length) {
  const blocks = []
  for (let i = 1; blocks.length * 32 < length; i++) blocks.push(hmacSha256(password, concat(salt, new Uint8Array([i >>> 24, i >>> 16, i >>> 8, i]))))
  return concat(...blocks).slice(0, length)
}

const rotl = (x, n) => (x << n) | (x >>> (32 - n))
function salsa8(B) {
  const x = B.slice()
  const q = (a, b, c, d) => {
    x[b] ^= rotl(x[a] + x[d], 7); x[c] ^= rotl(x[b] + x[a], 9)
    x[d] ^= rotl(x[c] + x[b], 13); x[a] ^= rotl(x[d] + x[c], 18)
  }
  for (let i = 0; i < 4; i++) {
    q(0, 4, 8, 12); q(5, 9, 13, 1); q(10, 14, 2, 6); q(15, 3, 7, 11)
    q(0, 1, 2, 3); q(5, 6, 7, 4); q(10, 11, 8, 9); q(15, 12, 13, 14)
  }
  for (let i = 0; i < 16; i++) B[i] = (B[i] + x[i]) | 0
}

function mixBlock(block, r) {
  const count = 2 * r
  const x = block.slice((count - 1) * 16)
  const out = new Int32Array(block.length)
  for (let i = 0; i < count; i++) {
    for (let j = 0; j < 16; j++) x[j] ^= block[i * 16 + j]
    salsa8(x)
    out.set(x, ((i >> 1) + (i % 2 ? r : 0)) * 16)
  }
  return out
}

export function scryptSync(password, salt, length, { N = 16384, r = 8, p = 1, cost = N, blockSize = r, parallelization = p } = {}) {
  if (cost < 2 || (cost & (cost - 1)) !== 0) throw new RangeError('Invalid scrypt params')
  const size = 128 * blockSize
  const key = utf8(password)
  const B = pbkdf2Once(key, utf8(salt), parallelization * size)
  const view = new DataView(B.buffer)
  const words = size / 4
  for (let lane = 0; lane < parallelization; lane++) {
    let X = Int32Array.from({ length: words }, (_, i) => view.getInt32(lane * size + i * 4, true))
    const V = new Int32Array(words * cost)
    for (let i = 0; i < cost; i++) { V.set(X, i * words); X = mixBlock(X, blockSize) }
    for (let i = 0; i < cost; i++) {
      const at = (X[words - 16] & (cost - 1)) * words
      for (let k = 0; k < words; k++) X[k] ^= V[at + k]
      X = mixBlock(X, blockSize)
    }
    X.forEach((v, i) => view.setInt32(lane * size + i * 4, v, true))
  }
  return pbkdf2Once(key, B, length)
}

// ── Node's `crypto` ───────────────────────────────────────────────────────────

const only256 = (algorithm) => {
  if (!/^sha-?256$/i.test(algorithm)) throw new Error(`Only sha256 is available in the page, not ${algorithm}`)
}
const hasher = (finish) => {
  const parts = []
  const self = { update(data) { parts.push(utf8(data)); return self }, digest: (encoding) => encoded(finish(concat(...parts)), encoding) }
  return self
}
const randomBytes = (size) => {
  const bytes = new Bytes(size)
  for (let at = 0; at < size; at += 65536) globalThis.crypto.getRandomValues(bytes.subarray(at, at + 65536))
  return bytes
}

export const nodeCrypto = {
  createHash: (algorithm) => { if (algorithm === 'md5') return hasher(md5); only256(algorithm); return hasher(sha256) },
  createHmac: (algorithm, key) => { only256(algorithm); return hasher((data) => hmacSha256(key, data)) },
  randomBytes,
  randomInt: (min, max) => {
    const [low, high] = max === undefined ? [0, min] : [min, max]
    const span = high - low
    const limit = Math.floor(2 ** 32 / span) * span
    for (;;) { const [n] = globalThis.crypto.getRandomValues(new Uint32Array(1)); if (n < limit) return low + (n % span) }
  },
  randomUUID: () => {
    const b = randomBytes(16)
    b[6] = (b[6] & 0x0f) | 0x40
    b[8] = (b[8] & 0x3f) | 0x80
    return b.toString('hex').replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5')
  },
  scryptSync,
  scrypt: (password, salt, length, options, callback = options) => {
    setTimeout(() => {
      let key
      try { key = scryptSync(password, salt, length, typeof options === 'object' ? options : {}) } catch (e) { return callback(e) }
      callback(null, key)
    }, 0)
  },
  timingSafeEqual(a, b) {
    if (!(a instanceof Uint8Array) || !(b instanceof Uint8Array)) throw new TypeError('The arguments must be Buffers or typed arrays')
    if (a.length !== b.length) throw new RangeError('Input buffers must have the same byte length')
    return a.reduce((difference, byte, i) => difference | (byte ^ b[i]), 0) === 0
  },
}

// ── jsonwebtoken (HS256 only) ─────────────────────────────────────────────────

class JsonWebTokenError extends Error { name = 'JsonWebTokenError' }
class TokenExpiredError extends JsonWebTokenError {
  name = 'TokenExpiredError'
  constructor(message, expiredAt) { super(message); this.expiredAt = expiredAt }
}

const UNITS = { ms: 0.001, s: 1, m: 60, h: 3600, d: 86400, w: 604800, y: 31557600 }
function toSeconds(span) {
  if (typeof span === 'number') return span
  const [, amount, unit] = String(span).match(/^(-?[\d.]+)\s*(ms|s|m|h|d|w|y)?$/) ?? []
  if (amount === undefined) throw new Error('"expiresIn" should be a number of seconds or string representing a timespan')
  return Math.floor(Number(amount) * UNITS[unit ?? 'ms'])
}

const toPart = (value) => new Bytes(utf8(JSON.stringify(value))).toString('base64url')
const fromPart = (part) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(part.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))))
const signature = (data, secret) => hmacSha256(secret, data).toString('base64url')
const nowInSeconds = () => Math.floor(Date.now() / 1000)

export const jsonwebtoken = {
  sign(payload, secret, { expiresIn, noTimestamp, subject, issuer, audience } = {}) {
    if (!secret) throw new Error('secretOrPrivateKey must have a value')
    const claims = { ...payload }
    if (!noTimestamp) claims.iat ??= nowInSeconds()
    if (expiresIn !== undefined) claims.exp = (claims.iat ?? nowInSeconds()) + toSeconds(expiresIn)
    if (audience !== undefined) claims.aud = audience
    if (issuer !== undefined) claims.iss = issuer
    if (subject !== undefined) claims.sub = subject
    const data = `${toPart({ alg: 'HS256', typ: 'JWT' })}.${toPart(claims)}`
    return `${data}.${signature(data, secret)}`
  },
  verify(token, secret, { algorithms = ['HS256'], issuer, audience, ignoreExpiration } = {}) {
    if (!token) throw new JsonWebTokenError('jwt must be provided')
    if (typeof token !== 'string') throw new JsonWebTokenError('jwt must be a string')
    const parts = token.split('.')
    if (parts.length !== 3) throw new JsonWebTokenError('jwt malformed')
    let header, claims
    try { header = fromPart(parts[0]); claims = fromPart(parts[1]) } catch { throw new JsonWebTokenError('invalid token') }
    if (!parts[2]) throw new JsonWebTokenError('jwt signature is required')
    if (!secret) throw new JsonWebTokenError('secret or public key must be provided')
    if (header.alg !== 'HS256' || !algorithms.includes('HS256')) throw new JsonWebTokenError('invalid algorithm')
    if (signature(`${parts[0]}.${parts[1]}`, secret) !== parts[2]) throw new JsonWebTokenError('invalid signature')
    if (claims.exp !== undefined && !ignoreExpiration && nowInSeconds() >= claims.exp) throw new TokenExpiredError('jwt expired', new Date(claims.exp * 1000))
    if (audience !== undefined && ![].concat(claims.aud).includes(audience)) throw new JsonWebTokenError(`jwt audience invalid. expected: ${audience}`)
    if (issuer !== undefined && claims.iss !== issuer) throw new JsonWebTokenError(`jwt issuer invalid. expected: ${issuer}`)
    return claims
  },
  decode(token) {
    try { return fromPart(token.split('.')[1]) } catch { return null }
  },
  JsonWebTokenError,
  TokenExpiredError,
}
