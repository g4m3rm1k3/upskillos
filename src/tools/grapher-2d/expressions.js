// What people type, turned into what the plotting library reads. It wants every * written out, knows
// ln only as log, and has no log10 or log2.
const FUNCTIONS = new Set(['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'sinh', 'cosh', 'tanh', 'sqrt', 'abs', 'exp', 'log', 'ln', 'log10', 'log2', 'floor', 'ceil', 'round', 'sign', 'cbrt'])
const NAMES = new Set([...FUNCTIONS, 'pi', 'theta'])
const CONSTANTS = { pi: `(${Math.PI})`, e: `(${Math.E})` }

/** "xsin" is x times sin, and "xy" is x times y. A known name is kept whole. */
function splitName(name) {
  if (NAMES.has(name)) return [name]
  if (NAMES.has(name.toLowerCase())) return [name.toLowerCase()]
  for (let i = 1; i < name.length; i++) if (NAMES.has(name.slice(i))) return [...splitName(name.slice(0, i)), name.slice(i)]
  for (let i = name.length - 1; i > 1; i--) if (NAMES.has(name.slice(0, i))) return [name.slice(0, i), ...splitName(name.slice(i))]
  return [...name]
}

function tokens(text) {
  const parts = text.match(/\d+\.?\d*(?:e[+-]?\d+)?|\.\d+|log10|log2|[a-z]+|\S/gi) ?? []
  return parts.flatMap(part => /^[a-z]/i.test(part) ? splitName(part) : [part])
}

/** Where the bracket opened at `open` closes. */
function closing(list, open) {
  let depth = 0
  for (let i = open; i < list.length; i++) {
    if (list[i] === '(') depth++
    if (list[i] === ')' && --depth === 0) return i
  }
  throw new Error('A bracket is opened and never closed.')
}

function write(list) {
  const out = []
  const push = piece => {
    const last = out.at(-1)
    if (last && !/^[-+*/^,]$/.test(last)) out.push('*')
    out.push(piece)
  }
  for (let i = 0; i < list.length; i++) {
    const token = list[i]
    if (FUNCTIONS.has(token)) {
      let power = null, open = i + 1
      if (list[open] === '^' && list[open + 2] === '(') { power = list[open + 1]; open += 2 }   // sin^2(x)
      if (list[open] !== '(') throw new Error(`Put what ${token} works on in brackets: ${token}(x)`)
      const end = closing(list, open), inside = write(list.slice(open + 1, end))
      if (!inside) throw new Error(`${token} has nothing in its brackets.`)
      const call = { ln: `log(${inside})`, log10: `(log(${inside})/${Math.LN10})`, log2: `(log(${inside})/${Math.LN2})`, cbrt: `(sign(${inside})*abs(${inside})^(1/3))` }[token] ?? `${token}(${inside})`
      push(power ? `(${call})^${power}` : call)
      i = end
    } else if (token === '(') {
      const end = closing(list, i)
      push(`(${write(list.slice(i + 1, end))})`)
      i = end
    } else if (token === ')') throw new Error('A bracket is closed that was never opened.')
    else if (/^[-+*/^,]$/.test(token)) out.push(token)
    else if (/^[\d.a-z]/i.test(token)) push(CONSTANTS[token.toLowerCase()] ?? token)
    else throw new Error(`I can't read "${token}".`)
  }
  return out.join('')
}

/** A formula in one variable or, for `implicit`, an equation such as x^2 + y^2 = 4. */
export function cleanExpr(typed = '', type = 'explicit') {
  const text = String(typed).replace(/[−–—]/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/π/g, ' pi ').replace(/θ/g, ' theta ')
    .replace(/²/g, '^2').replace(/³/g, '^3').replace(/\*\*/g, '^')
  const sides = text.split('=')
  if (sides.length > 2) throw new Error('Write only one = in a formula.')
  if (sides.length === 1) return write(tokens(text))
  if (type === 'implicit') return `(${write(tokens(sides[0]))})-(${write(tokens(sides[1]))})`
  if (/^\s*(y|r|[a-z]\s*\(\s*[a-z]+\s*\))\s*$/i.test(sides[0])) return write(tokens(sides[1]))   // y = …, f(x) = …
  throw new Error('For an equation such as x^2 + y^2 = 4, choose Im (implicit).')
}
