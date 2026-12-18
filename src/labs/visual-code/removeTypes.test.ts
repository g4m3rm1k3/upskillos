import { expect, it } from 'vitest'
import { removeTypes } from './removeTypes.ts'

it('returns code without types exactly as written', () => {
  const source = "fetch(url)\n  .then((data) => {\n    use(data)\n  })"
  expect(removeTypes(source)).toEqual({ code: source, error: null })
})

it('removes a type argument, which also parses as two comparisons', () => {
  expect(removeTypes('load<string>(url)').code).toBe('load(url);')
})

it('leaves nothing of an interface', () => {
  expect(removeTypes('export interface A { x: number }').code).toBe('')
})

it('turns a parameter property into an assignment', () => {
  expect(removeTypes('class A { constructor(public x: number) {} }').code).toContain('this.x = x')
})

it('returns the source and the reason when it does not parse', () => {
  const { code, error } = removeTypes('const = 3')
  expect(code).toBe('const = 3')
  expect(error).toMatch(/Unexpected token/)
})
