// Finds a guided task in the learner's code, however they wrote it, and says how close they are.
import { isIn } from '../../reference/style-a-page-data.js'

const tidy = text => text.replace(/\s+/g, ' ').trim().toLowerCase()
const squeeze = text => tidy(text).replace(/\s*([(),:])\s*/g, '$1')
const selectors = text => text.split(',').map(tidy).sort().join(',')

/** The declarations of every rule with this selector, as { property: value }, or null when there is none. */
export function declarations(css, selector) {
  let found = null
  for (const [, name, body] of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}?/g)) {
    if (selectors(name) !== selectors(selector)) continue
    found ??= {}
    for (const line of body.split(';')) {
      const colon = line.indexOf(':')
      if (colon > 0) found[tidy(line.slice(0, colon)).replace('background-color', 'background')] = squeeze(line.slice(colon + 1))
    }
  }
  return found
}

// Quotes and semicolons are a matter of taste in JavaScript.
const plainJs = text => text.replace(/\/\/.*$/gm, '').replace(/["`]/g, "'").replace(/;/g, '')

/** { done, note }: `note` says what is already right, without giving the answer away. */
export function checkTask(task, files) {
  if (task.file === 'js') return { done: isIn({ ...task, add: plainJs(task.add) }, { ...files, js: plainJs(files.js) }), note: '' }
  if (task.file === 'css') { // a rule inside @media, on one line or on several
    const squash = text => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, '').replace(/;}/g, '}')
    return { done: squash(files.css.slice(files.css.search(/@media|$/))).includes(squash(task.add)), note: '' }
  }
  if (!task.css) return { done: isIn(task, { ...files, html: files.html.replace(/'/g, '"') }), note: '' }
  const [selector, line] = task.css
  const [property, value] = line.replace(';', '').split(/:\s*/)
  const rule = declarations(files.css, selector)
  if (!rule) return { done: false, note: `There is no rule for ${selector} yet.` }
  if (!(property in rule)) return { done: false, note: `You have a rule for ${selector}. This goes inside it.` }
  if (rule[property] === squeeze(value)) return { done: true, note: '' }
  return { done: false, note: `You found the right property, ${property}. Its value is not what the task asks for yet.` }
}

/** Which tasks are done. A later line can replace an earlier one, which then counts as done. */
export function doneTasks(challenge, files) {
  const found = challenge.tasks.map(task => checkTask(task, files).done)
  return found.map((there, i) => there || Boolean(found[challenge.replacedBy?.[i]]))
}
