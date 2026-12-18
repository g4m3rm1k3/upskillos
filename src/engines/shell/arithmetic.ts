// Works out `$((2 + 3 * 4))` and what is typed into bc.
import { ShellError } from './files'

const TOKEN = /\s*(\d*\.?\d+|[A-Za-z_]\w*|\*\*|[-+*/%^()])/y
const POWER = /^(\*\*|\^)$/

type Options = { isWhole: boolean; variable?: (name: string) => string }

/** The value of a sum. With `isWhole`, division drops the part after the point, as in Bash. */
export function calculate(text: string, { isWhole, variable }: Options): number {
  const tokens: string[] = []
  TOKEN.lastIndex = 0
  for (let match = TOKEN.exec(text); match; match = TOKEN.exec(text)) tokens.push(match[1])
  if (tokens.join('') !== text.replace(/\s/g, '') || !tokens.length) throw new ShellError(`${text}: syntax error in expression`)

  let next = 0
  const take = () => tokens[next++]
  const whole = (value: number) => (isWhole ? Math.trunc(value) : value)

  const atom = (): number => {
    const token = take()
    if (token === '-') return -atom()
    if (token === '+') return atom()
    if (token === '(') {
      const value = sum()
      if (take() !== ')') throw new ShellError(`${text}: missing )`)
      return value
    }
    if (variable && /^[A-Za-z_]/.test(token ?? '')) return Number(variable(token)) || 0
    if (token === undefined || Number.isNaN(Number(token))) throw new ShellError(`${text}: syntax error in expression`)
    return Number(token)
  }
  const power = (): number => {
    const base = atom()
    return POWER.test(tokens[next] ?? '') ? (next++, base ** power()) : base
  }
  const product = (): number => {
    let value = power()
    while (/^[*/%]$/.test(tokens[next] ?? '')) {
      const operator = take(), right = power()
      if (operator !== '*' && right === 0) throw new ShellError(`${text}: division by 0`)
      value = operator === '*' ? value * right : operator === '/' ? whole(value / right) : value % right
    }
    return value
  }
  const sum = (): number => {
    let value = product()
    while (/^[-+]$/.test(tokens[next] ?? '')) value = take() === '+' ? value + product() : value - product()
    return value
  }

  const value = sum()
  if (next < tokens.length) throw new ShellError(`${text}: syntax error in expression`)
  return value
}
