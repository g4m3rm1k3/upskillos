// Reading what a learner types as a number, and deciding whether it is right.

/** '1/6', '16.7%', '-0.17' or '$2.50' as { value, half, digits }, or null. `half` is half of the last place typed. */
export function readNumber(text) {
  const clean = String(text).replace(/[\s,$]/g, '').replace(/[−–]/g, '-').replace(/^\+/, '')
  const fraction = clean.match(/^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/)
  if (fraction) return Number(fraction[2]) ? { value: Number(fraction[1]) / Number(fraction[2]), half: 0, digits: Infinity } : null
  const plain = clean.match(/^-?(\d*)(?:\.(\d*))?(%?)$/)
  if (!plain || !(plain[1] || plain[2])) return null
  const scale = plain[3] ? 100 : 1
  const places = plain[2]?.length ?? 0
  const digits = `${plain[1]}${plain[2] ?? ''}`.replace(/^0+/, '').length
  return { value: Number(clean.replace('%', '')) / scale, half: 0.5 * 10 ** -places / scale, digits }
}

const near = (a, b, room = 0) => Math.abs(a - b) <= room + 1e-9

/**
 * 'right', 'rough' (right as far as it goes, but rounded to one digit), 'wrong', or 'unreadable'.
 * A rounded answer is right when the exact one rounds to it.
 */
export function judge(text, answer) {
  const typed = readNumber(text)
  if (!typed) return 'unreadable'
  if (near(typed.value, answer)) return 'right'
  if (!near(typed.value, answer, typed.half)) return 'wrong'
  return typed.digits >= 2 ? 'right' : 'rough'
}

/** What a known mistake means, when the typed number is one. traps: [{ value, says }] */
export function trapFor(text, traps = []) {
  return traps.find(t => ['right', 'rough'].includes(judge(text, t.value)))?.says ?? null
}
