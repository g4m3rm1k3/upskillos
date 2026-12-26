import { describe, expect, it } from 'vitest'
import crypto from 'node:crypto'
import { jsonwebtoken, nodeCrypto } from './miniCrypto.js'

const inputs = ['', 'abc', 'héllo wörld', 'a'.repeat(55), 'a'.repeat(56), 'a'.repeat(64), 'x'.repeat(1000)]

describe('miniCrypto gives the same answers as Node', () => {
  it.each(['sha256', 'md5'])('createHash %s', (algorithm) => {
    for (const text of inputs) for (const encoding of ['hex', 'base64', 'base64url']) {
      expect(nodeCrypto.createHash(algorithm).update(text).digest(encoding)).toBe(crypto.createHash(algorithm).update(text).digest(encoding))
    }
  })
  it('createHmac, with short and long keys', () => {
    for (const key of ['k', 'y'.repeat(64), 'z'.repeat(90)]) for (const text of inputs) {
      expect(nodeCrypto.createHmac('sha256', key).update(text).digest('hex')).toBe(crypto.createHmac('sha256', key).update(text).digest('hex'))
    }
  })
  it('scryptSync, with and without options', () => {
    for (const [password, salt, length, options] of [['hunter2', 'salt', 64], ['pä', 'abcdef', 32, { N: 1024 }], ['p', 's', 70, { N: 16, r: 1, p: 3 }]]) {
      expect(nodeCrypto.scryptSync(password, salt, length, options).toString('hex')).toBe(crypto.scryptSync(password, salt, length, options).toString('hex'))
    }
  })
  it('timingSafeEqual, randomBytes, randomUUID and randomInt', () => {
    const bytes = nodeCrypto.randomBytes(16)
    expect(bytes.toString('hex')).toMatch(/^[0-9a-f]{32}$/)
    expect(nodeCrypto.timingSafeEqual(bytes, bytes)).toBe(true)
    expect(nodeCrypto.timingSafeEqual(bytes, nodeCrypto.randomBytes(16))).toBe(false)
    expect(() => nodeCrypto.timingSafeEqual(bytes, nodeCrypto.randomBytes(8))).toThrow('Input buffers must have the same byte length')
    expect(nodeCrypto.randomUUID()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    for (let i = 0; i < 50; i++) expect([3, 4, 5]).toContain(nodeCrypto.randomInt(3, 6))
  })
})

describe('jsonwebtoken', () => {
  const messageOf = (fn) => { try { return fn() } catch (e) { return `${e.name}: ${e.message}` } }

  it('signs a token anybody can check with HMAC-SHA256', () => {
    const [head, body, signature] = jsonwebtoken.sign({ sub: 7 }, 'secret', { expiresIn: '1h' }).split('.')
    expect(signature).toBe(crypto.createHmac('sha256', 'secret').update(`${head}.${body}`).digest('base64url'))
    const claims = JSON.parse(Buffer.from(body, 'base64url'))
    expect(claims).toEqual({ sub: 7, iat: claims.iat, exp: claims.iat + 3600 })
  })
  it('refuses tampered, expired, unsigned and malformed tokens', () => {
    const token = jsonwebtoken.sign({ role: 'member' }, 'secret')
    const [head, , signature] = token.split('.')
    const admin = Buffer.from('{"role":"admin"}').toString('base64url')
    const none = Buffer.from('{"alg":"none"}').toString('base64url')
    expect(jsonwebtoken.verify(token, 'secret').role).toBe('member')
    expect(messageOf(() => jsonwebtoken.verify(token, 'other'))).toBe('JsonWebTokenError: invalid signature')
    expect(messageOf(() => jsonwebtoken.verify(`${head}.${admin}.${signature}`, 'secret'))).toBe('JsonWebTokenError: invalid signature')
    expect(messageOf(() => jsonwebtoken.verify(`${none}.${admin}.`, 'secret'))).toBe('JsonWebTokenError: jwt signature is required')
    expect(messageOf(() => jsonwebtoken.verify('abc', 'secret'))).toBe('JsonWebTokenError: jwt malformed')
    expect(messageOf(() => jsonwebtoken.verify(undefined, 'secret'))).toBe('JsonWebTokenError: jwt must be provided')
    expect(messageOf(() => jsonwebtoken.verify(jsonwebtoken.sign({}, 'secret', { expiresIn: -1 }), 'secret'))).toBe('TokenExpiredError: jwt expired')
  })
})
