// Marks an answer, for the problems and recall cards of every lesson.
/** Reads what the learner typed: "−23", "23,5", "63,000" and "68 °F" all work. Null if there's no number in it. */
export function readNumber(text) {
  const plainly = String(text).trim().replace(/^([-−–+]?\s*[1-9]\d{0,2})((?:[, ]\d{3})+)(?!\d)/, (all, first, rest) => first + rest.replace(/[, ]/g, ''))
  const match = plainly.replace(/[−–]/g, '-').replace(/(\d),(\d)/, '$1.$2').match(/^([-+]?\s*(?:\d+\.?\d*|\.\d+))\s*(?:°?\s*[a-zA-Z%°][a-zA-Z° ]*)?$/)
  return match ? Number(match[1].replace(/\s/g, '')) : null
}

const near = (a, b, tolerance) => Math.abs(a - b) <= tolerance + 1e-9

// "The Pressure." and "pressure" are the same answer.
const plain = (text) => String(text).toLowerCase().replace(/[.,!?'"°]/g, '').replace(/^\s*(the|a|an|it is|its)\s+(?=\S)/, (m, w) => (w === 'its' ? m : '')).replace(/\s+/g, ' ').trim()

/** { right, say? }: `say` explains a slip we recognise. */
export function mark(problem, given) {
  if (problem.choices) return { right: given === problem.answer }
  if (problem.accept) return { right: problem.accept.map(plain).includes(plain(given)) }
  const value = readNumber(given)
  if (value === null) return { right: false, unread: true, say: 'Type your answer as a number, such as 12.5.' }
  if (near(value, problem.answer, problem.tolerance)) return { right: true }
  const slip = problem.slips?.find(s => near(value, s.value, s.tolerance ?? 0.1) && !near(s.value, problem.answer, problem.tolerance))
  return { right: false, say: slip?.say }
}
