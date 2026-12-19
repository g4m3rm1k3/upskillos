const SUPERSCRIPT = { 2: '²', 3: '³' }

/** Turns the JavaScript a drawing evaluates into the formula a learner reads: "2*x - 1" becomes "2x − 1". */
export function readableFormula(js) {
  return js
    .replace(/Math\.sqrt/g, '√')
    .replace(/Math\./g, '')
    .replace(/\bx(?:\s*\*\s*x)+\b/g, product => `x${SUPERSCRIPT[product.split('*').length] ?? ''}`)
    .replace(/(\d)\s*\*\s*(?=[a-z(√])/g, '$1')
    .replace(/\s*\*\s*/g, '·')
    .replace(/\s*([+-])\s*/g, (_, sign) => (sign === '-' ? ' − ' : ' + '))
    .replace(/\((x) < (\S+) \? (.+) : (.+)\)/, '$3 if $1 < $2, otherwise $4')
}
