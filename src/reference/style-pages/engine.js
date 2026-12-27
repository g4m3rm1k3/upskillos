// How a page of Style a Page is put together. A step is a list of changes, and a change is ONE thing:
// one CSS line, one element, one line of JavaScript. The reader adds a change, predicts, looks, and can
// take that one change out again. Changes stack up, so finished code can't drift from the steps.
//
// A change says where it goes, `says` what the code means, and `see` what should happen on the page:
//   { css: [selector, line] }             add a line to a rule, making the rule if it is new
//   { css: [selector, line], was: line }  swap a line already in the rule for this one
//   { file, add, after }                  put `add` below the line that contains `after`, or at the end
//   { file, find, replace }               swap one piece of text for another
//   { file, whole }                       replace the file, for code that has to be wrapped in something

const EMPTY = { html: '', css: '', js: '' }
const squash = text => text.replace(/\s+/g, '')
const has = (text, piece) => squash(text).includes(squash(piece))

export const fileOf = change => (change.css ? 'css' : change.file)

/** Where a rule's body starts and ends in the CSS, or null. */
function ruleAt(css, selector) {
  const name = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s*')
  const match = new RegExp(`(^|[\\n}])\\s*${name}\\s*\\{`).exec(css)
  if (!match) return null
  const start = match.index + match[0].length
  const end = css.indexOf('}', start)
  return end < 0 ? null : { from: match.index + match[1].length, start, end }
}
const ruleBody = (css, selector) => {
  const rule = ruleAt(css, selector)
  return rule ? css.slice(rule.start, rule.end) : ''
}
const lineIn = (body, line) => body.split('\n').find(text => squash(text) === squash(line))

/** True when the reader's code has this change, whether they typed it or pressed the button. */
export function isIn(change, files) {
  const text = files[fileOf(change)]
  if (change.css) return Boolean(lineIn(ruleBody(text, change.css[0]), change.css[1]))
  if (change.whole) return has(text, change.whole.split('\n')[0])
  // Line by line, because a later change can put something between the lines of this one.
  if (change.replace !== undefined) return change.replace.split('\n').every(line => has(text, line))
  const first = change.add.trim().split('\n')[0]
  if (!change.after) return has(text, first)
  const lines = text.split('\n').filter(line => line.trim())
  return lines.some((line, i) => has(line, change.after) && has(lines[i + 1] ?? '', first))
}

/** The files with one change made. The same files come back when there is nowhere to put it. */
function make(change, files) {
  const file = fileOf(change)
  const text = files[file]
  const result = next => ({ ...files, [file]: next })
  if (change.css) {
    const [selector, line] = change.css
    const rule = ruleAt(text, selector)
    if (change.was) {
      const old = rule && lineIn(text.slice(rule.start, rule.end), change.was)
      return old === undefined || !rule ? files : result(text.slice(0, rule.start) + text.slice(rule.start, rule.end).replace(old, () => `  ${line}`) + text.slice(rule.end))
    }
    if (!rule) return result(`${text.trimEnd()}${text.trim() ? '\n\n' : ''}${selector} {\n  ${line}\n}`)
    return result(`${text.slice(0, rule.end).trimEnd()}\n  ${line}\n${text.slice(rule.end)}`)
  }
  if (change.whole) return result(change.whole)
  if (change.replace !== undefined) return result(text.replace(change.find, () => change.replace))
  if (!change.after) return result(text.trim() ? `${text.trimEnd()}\n${change.add}` : change.add)
  const lines = text.split('\n')
  const at = lines.findIndex(line => has(line, change.after))
  return at < 0 ? files : result([...lines.slice(0, at + 1), change.add, ...lines.slice(at + 1)].join('\n'))
}

/** The finished code after step `index`, or part way through it. Before the first step (-1) it is empty. */
export function codeAt(page, index, lastChange = Infinity) {
  return page.steps.slice(0, index + 1).reduce((files, step, i) =>
    step.changes.slice(0, i === index ? lastChange + 1 : undefined).reduce((all, change) => make(change, all), files), EMPTY)
}

/** Adds one change to the reader's own code. Code too different to fit it goes to where the change leaves off. */
export function addChange(page, index, which, files) {
  const next = make(page.steps[index].changes[which], files)
  return next === files || Object.keys(EMPTY).every(file => next[file] === files[file]) ? codeAt(page, index, which) : next
}

/** Takes one change out and leaves the rest, so the reader can see what that change alone was doing. */
export function removeChange(page, index, which, files) {
  const change = page.steps[index].changes[which]
  const file = fileOf(change)
  const text = files[file]
  const result = next => ({ ...files, [file]: next })
  if (change.css) {
    const [selector, line] = change.css
    if (change.was) return make({ css: [selector, change.was], was: line }, files)
    const rule = ruleAt(text, selector)
    const body = text.slice(rule.start, rule.end).split('\n').filter(entry => squash(entry) !== squash(line)).join('\n')
    if (!body.trim()) return result((text.slice(0, rule.from).trimEnd() + text.slice(rule.end + 1)).replace(/^\n+/, ''))
    return result(text.slice(0, rule.start) + body + text.slice(rule.end))
  }
  if (change.replace !== undefined && text.includes(change.replace)) return result(text.replace(change.replace, () => change.find))
  if (change.add && text.includes(change.add)) {
    const from = text.indexOf(change.after ? `${change.after}\n${change.add}` : change.add)
    const at = change.after ? text.indexOf(change.add, Math.max(from, 0)) : from
    return result((text.slice(0, at).replace(/\n$/, '') + text.slice(at + change.add.length)).replace(/^\n/, ''))
  }
  return codeAt(page, index, which - 1)
}

/** True when `later` rewrites the line that `change` made. */
function rewrites(later, change, files) {
  if (change.css) return later.css?.[0] === change.css[0] && later.was === change.css[1]
  if (later.find === undefined || fileOf(later) !== fileOf(change) || isIn(change, files)) return false
  const line = (change.whole ?? change.replace ?? change.add).trim().split('\n')[0]
  return has(line, later.find) || has(later.find, line)
}

/** True when `later` was put between `change` and the line it follows. */
const pushedDown = (later, change, files) => Boolean(change.after && later.after) && fileOf(later) === fileOf(change) &&
  (has(later.after, change.after) || has(change.after, later.after)) && has(files[fileOf(change)], change.add.trim().split('\n')[0])

/** For each change of a step: 'in', 'out', or 'replaced' when a later change of the step rewrote it. */
export function changeStates(step, files) {
  const states = []
  for (let i = step.changes.length - 1; i >= 0; i--) {
    const change = step.changes[i]
    const later = step.changes.filter((_, j) => j > i && states[j] !== 'out')
    states[i] = later.some(other => rewrites(other, change, files)) ? 'replaced'
      : isIn(change, files) || later.some(other => pushedDown(other, change, files)) ? 'in' : 'out'
  }
  return states
}

/** The code to show for a change, and whether its CSS rule is already there. */
export function shown(page, index, which) {
  const change = page.steps[index].changes[which]
  if (!change.css) return { code: (change.whole ?? change.replace ?? change.add).replace(/^\n+/, ''), swap: change.find, whole: Boolean(change.whole) }
  const [selector, line] = change.css
  const earlier = [...page.steps.slice(0, index).flatMap(step => step.changes), ...page.steps[index].changes.slice(0, which)]
  const existing = earlier.some(other => other.css?.[0] === selector)
  return { selector, existing, swap: change.was, code: existing ? line : `${selector} {\n  ${line}\n}` }
}

/** The finished code of a step with its deliberate mistake made. */
export function brokenCode(page, index) {
  const { file, find, replace } = page.steps[index].breakIt
  const files = codeAt(page, index)
  // A deleted line goes whole, so it leaves no blank line behind.
  const line = `  ${find}\n`
  const from = replace === '' && files[file].includes(line) ? line : find
  // The last match is the newest rule: "color: white;" is the button's, not one further up.
  const at = files[file].lastIndexOf(from)
  return { ...files, [file]: files[file].slice(0, at) + replace + files[file].slice(at + from.length) }
}
