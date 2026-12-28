
// "Now you do it": the calculation the learner has just read, built again one value at a time.
// A line is a single operation, never two at once:
//   goal    what this line is for
//   parts   the numbers to type, in order: [what to type, the number, why it's this one]
//   op      the sign between them
//   result  what comes out, and `because` says what it means
// `term` is the glossary entry that shows the finished working.
import { show } from './problemKit.js'

export const line = (goal, op, parts, result, unit, because) => ({ goal, op, parts, result, unit, because })

/** "136.6 − 100 = 36.6 kPa" */
export const sentence = ({ parts, op, result, unit }) => `${parts.map(([, number]) => show(number)).join(` ${op} `)} = ${show(result)} ${unit}`.trim()
