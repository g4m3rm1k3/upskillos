// What a page challenge's check can do: `t` in `['label', async t => { … }]`. It uses the page the way a
// person does (clicks its buttons, types in its fields, makes the window narrower) and measures the result,
// so any code that works is accepted and code that only mentions the right words is not.

/** A check that did not hold. Its message is shown to the learner. */
export class CheckFailure extends Error {}

const TICK_MS = 30
const pause = ms => new Promise(resolve => setTimeout(resolve, ms))

/** The code without its comments: a word in a comment is not an answer. Keeps the // in https://. */
export const withoutComments = code => code
  .replace(/<!--[^]*?-->/g, '').replace(/\/\*[^]*?\*\//g, '').replace(/(^|[^:"'`])\/\/.*$/gm, '$1')

/** 'red', 'green', 'grey'… for a computed colour, or 'none' when it is see-through. */
export function nameOfColour(colour) {
  const [r, g, b, alpha = 1] = (colour.match(/[\d.]+/g) ?? []).map(Number)
  if (b === undefined || alpha < 0.03) return 'none'
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  if (max - min < 26) return max > 200 ? 'white' : max < 50 ? 'black' : 'grey'
  const part = max === r ? ((g - b) / (max - min) + 6) % 6 : max === g ? (b - r) / (max - min) + 2 : (r - g) / (max - min) + 4
  const hue = part * 60
  if (hue < 18 || hue >= 340) return 'red'
  if (hue < 45) return 'orange'
  if (hue < 70) return 'yellow'
  if (hue < 170) return 'green'
  if (hue < 250) return 'blue'
  return 'purple'
}

/** A pattern as the learner should read it: /^Add$/ is “Add”. */
const quoted = pattern => (pattern instanceof RegExp ? pattern.source.replace(/\\b|[\^$]/g, '').replace(/\|/g, ' or ') : pattern)
const matches = (text, pattern) => (pattern instanceof RegExp ? pattern.test(text) : text.includes(pattern))

function* rulesIn(list, inside = []) {
  for (const rule of list) {
    yield { rule, inside }
    if (rule.cssRules?.length) yield* rulesIn(rule.cssRules, [...inside, rule])
  }
}

/** The tools for one page. `speed` is how many times faster than usual its timers run. */
export function makePageTools({ frame, files, logs, speed = 1 }) {
  const win = frame.contentWindow
  const doc = frame.contentDocument
  const ok = (condition, message) => { if (!condition) throw new CheckFailure(message) }

  const find = (selector, inside = doc) => inside.querySelector(selector)
  const all = (selector, inside = doc) => [...inside.querySelectorAll(selector)]
  function $(selector, inside = doc) {
    const element = find(selector, inside)
    ok(element, `There is no ${selector} on the page.`)
    return element
  }

  const text = (element = doc.body) => (element.innerText ?? element.textContent ?? '').replace(/\s+/g, ' ').trim()
  const style = (element, property, pseudo) => win.getComputedStyle(element, pseudo).getPropertyValue(property)
  const box = element => element.getBoundingClientRect()

  const buttons = pattern => all('button').filter(button => !pattern || matches(text(button), pattern))
  function button(pattern) {
    const [first] = buttons(pattern)
    ok(first, pattern ? `There is no button that says “${quoted(pattern)}”.` : 'There is no button on the page.')
    return first
  }
  /** The smallest element whose text matches. */
  function withText(pattern) {
    const holders = all('body *').filter(element => !['SCRIPT', 'STYLE'].includes(element.tagName) && matches(text(element), pattern))
    ok(holders.length, `The page doesn't show “${quoted(pattern)}”.`)
    return holders[holders.length - 1]
  }

  const tick = () => pause(TICK_MS)
  async function until(test, message, limit = 1500) {
    const end = Date.now() + limit
    while (!test()) {
      ok(Date.now() < end, message)
      await pause(15)
    }
  }

  async function click(element) {
    element.click()
    await tick()
  }

  function setValue(element, value) {
    const kind = { INPUT: win.HTMLInputElement, TEXTAREA: win.HTMLTextAreaElement, SELECT: win.HTMLSelectElement }[element.tagName]
    // React replaces the element's own `value`, so the real setter is what a keystroke is like.
    Object.getOwnPropertyDescriptor(kind.prototype, 'value').set.call(element, value)
  }
  async function type(element, value) {
    element.focus()
    setValue(element, value)
    element.dispatchEvent(new win.Event('input', { bubbles: true }))
    element.dispatchEvent(new win.Event('change', { bubbles: true }))
    await tick()
  }

  /** Jumps every running transition to its end. */
  function settle() {
    for (const animation of doc.getAnimations()) if (animation instanceof win.CSSTransition) animation.finish()
  }

  const rules = () => [...doc.styleSheets].flatMap(sheet => [...rulesIn(sheet.cssRules)])

  // Scripts can't move the real pointer, so each :hover rule gets a twin that a data attribute turns on.
  function hover(element) {
    for (const { rule, inside } of rules()) {
      if (!rule.selectorText?.includes(':hover')) continue
      const parent = inside.at(-1) ?? rule.parentStyleSheet
      parent.insertRule(rule.cssText.replaceAll(':hover', '[data-hover]'), [...parent.cssRules].indexOf(rule) + 1)
    }
    for (let node = element; node?.setAttribute; node = node.parentElement) node.setAttribute('data-hover', '')
    style(element, 'color')
    settle()
  }

  return {
    win, doc, logs, ok, $, find, all, text, style, box, buttons, button, withText, click, type, until, tick, settle, hover, rules,
    /** Waits for this many seconds of the page's own time. */
    seconds: count => pause(count * 1000 / speed + TICK_MS),
    code: (tab = 'main') => withoutComments(files[tab] ?? ''),
    colour: (element, property = 'color', pseudo) => nameOfColour(style(element, property, pseudo)),
    /** Every colour an element shows: its text, background and borders, and those of the two boxes around it. */
    tones(element) {
      const boxes = [element, element.parentElement, element.parentElement?.parentElement].filter(node => node && node !== doc.body)
      return boxes.flatMap(node => ['color', 'background-color', 'border-top-color', 'border-left-color']
        .filter(property => !property.startsWith('border') || parseFloat(style(node, property.replace('color', 'width'))))
        .map(property => nameOfColour(style(node, property))))
    },
    async submit(form) {
      form.requestSubmit()
      await tick()
    },
    async resize(width, height = 800) {
      frame.style.width = `${width}px`
      frame.style.height = `${height}px`
      await tick()
      settle()
    },
    async scrollTo(y) {
      win.scrollTo({ top: y, behavior: 'instant' })
      await pause(80)
    },
    warned: pattern => logs.some(({ level, line }) => level !== 'log' && pattern.test(line)),
  }
}
