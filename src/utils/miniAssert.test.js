// @vitest-environment node
import { expect, it } from 'vitest'
import real from 'node:assert'
import { nodeAssert } from './miniAssert.js'

// The same calls on Node's assert and on the page's: both pass, or both fail.
const calls = {
  'ok': (a) => a(1), 'ok 0': (a) => a(0), 'ok with a message': (a) => a.ok(false, 'my words'),
  'equal': (a) => a.equal(1, 1), 'equal is loose': (a) => a.equal(1, '1'), 'equal differs': (a) => a.equal('a', 'b'), 'equal NaN': (a) => a.equal(NaN, NaN),
  'strictEqual': (a) => a.strictEqual(1, '1'), 'deep': (a) => a.deepStrictEqual({ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] }), 'deep differs': (a) => a.deepStrictEqual({ a: 1 }, { a: 1, b: undefined }),
  'dates': (a) => a.deepStrictEqual(new Date(5), new Date(5)), 'sets': (a) => a.deepStrictEqual(new Set([1]), new Set([2])), 'array and object': (a) => a.deepStrictEqual([], {}),
  'match': (a) => a.match('abc', /b/), 'match fails': (a) => a.match('abc', /x/),
  'throws': (a) => a.throws(() => { throw new Error('boom') }, /boom/), 'throws nothing': (a) => a.throws(() => {}), 'throws another': (a) => a.throws(() => { throw new Error('boom') }, /bang/),
  'throws with fields': (a) => a.throws(() => { throw Object.assign(new Error('x'), { status: 404 }) }, { status: 404, message: 'x' }), 'throws a class': (a) => a.throws(() => { throw new TypeError('x') }, TypeError),
  'rejects': (a) => a.rejects(Promise.reject(new Error('late')), /late/), 'rejects nothing': (a) => a.rejects(async () => 1),
}
const outcome = async (fn, assert) => { try { await fn(assert); return 'passes' } catch (error) { return error.name === 'AssertionError' ? 'fails' : 'other error' } }

it.each(Object.entries(calls))('%s', async (name, fn) => { expect(await outcome(fn, nodeAssert)).toBe(await outcome(fn, real)) })
it('keeps your own message', () => { expect(() => nodeAssert.ok(false, 'my words')).toThrow('my words') })
