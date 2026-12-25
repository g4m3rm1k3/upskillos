// Gets a learner's JavaScript ready to run in a notebook cell's page (cellDocument.js).
import { parse } from 'acorn'

const LOOPS = new Set(['WhileStatement', 'DoWhileStatement', 'ForStatement', 'ForInStatement', 'ForOfStatement'])

function loopBodies(node, found = []) {
  if (Array.isArray(node)) node.forEach((child) => loopBodies(child, found))
  else if (node && typeof node === 'object') {
    if (LOOPS.has(node.type)) found.push(node.body)
    Object.values(node).forEach((child) => loopBodies(child, found))
  }
  return found
}

/**
 * The code to run. Every loop gets a call to `__loopGuard()`, which stops one that never ends:
 * an unfinished `while` would otherwise freeze the whole app, because a cell's page shares the
 * app's thread. Line numbers stay the same.
 *
 * Code that doesn't parse becomes a message that says where. Without that the browser would
 * refuse the whole script, the part that reports errors included, and show nothing at all.
 */
export function prepareCellCode(code) {
  let program
  try {
    // The page runs the code inside a function, so `return` is allowed.
    program = parse(code, { ecmaVersion: 'latest', allowReturnOutsideFunction: true })
  } catch (error) {
    const message = error.message.replace(/\s*\(\d+:\d+\)$/, '')
    return `console.error(${JSON.stringify(`Syntax error on line ${error.loc.line}: ${message}`)})`
  }
  return withGuards(code, program)
}

function withGuards(code, program) {
  return loopBodies(program)
    .flatMap((body) => body.type === 'BlockStatement'
      ? [[body.start + 1, '__loopGuard();']]
      : [[body.start, '{__loopGuard();'], [body.end, '}']])
    .sort(([a], [b]) => b - a)
    .reduce((out, [at, text]) => out.slice(0, at) + text + out.slice(at), code)
}

/** As prepareCellCode, but code that doesn't parse comes back unchanged, so running it reports its own syntax error. */
export function addLoopGuards(code) {
  try {
    return withGuards(code, parse(code, { ecmaVersion: 'latest', allowReturnOutsideFunction: true }))
  } catch {
    return code
  }
}

/** Makes `__loopGuard`. It throws once a loop has held the thread for `limitMs` without a pause. */
export function makeLoopGuard(limitMs) {
  const later = setTimeout
  let calls = 0
  let since = null
  return function loopGuard() {
    if (since !== null && ++calls % 1000) return
    const now = Date.now()
    if (since === null) {
      since = now
      later(() => { since = null }, 0)
    } else if (now - since > limitMs) {
      throw new Error(`A loop ran for ${limitMs / 1000} seconds without ending, so it was stopped. Check that something inside the loop changes its condition.`)
    }
  }
}

/** A value as the console shows it: `[ 1, 2, 3 ]`, `{ name: 'Ada' }`. Text on its own has no quotes. */
export function inspect(value, depth = 0, parents = []) {
  if (typeof value === 'string') return depth ? `'${value}'` : value
  if (typeof value === 'function') return `[${/^class\b/.test(value) ? 'class' : 'Function'}${value.name ? `: ${value.name}` : ''}]`
  if (typeof value === 'bigint') return `${value}n`
  if (value === null || typeof value !== 'object') return String(value)
  if (value instanceof Error) return `${value.name}: ${value.message}`
  if (value instanceof Date) return Number.isNaN(+value) ? 'Invalid Date' : value.toISOString()
  if (value instanceof RegExp) return String(value)
  if (value.nodeType === 1) return `<${value.tagName.toLowerCase()}${value.id ? ` id="${value.id}"` : ''}>`
  if (parents.includes(value)) return '[Circular]'
  const isList = Array.isArray(value) || ArrayBuffer.isView(value)
  const className = value.constructor?.name ?? 'null'
  if (depth > 3) return isList ? '[Array]' : `[${className}]`

  const show = (part) => inspect(part, depth + 1, [...parents, value])
  let name = className === 'Object' || className === 'Array' ? '' : `${className} `
  let parts
  if (isList && value.length !== undefined) {
    parts = Array.from(value).slice(0, 100).map(show)
    if (value.length > 100) parts.push(`... ${value.length - 100} more`)
  } else if (value instanceof Map) {
    name = `Map(${value.size}) `
    parts = [...value].map(([key, item]) => `${show(key)} => ${show(item)}`)
  } else if (value instanceof Set) {
    name = `Set(${value.size}) `
    parts = [...value].map(show)
  } else {
    parts = Object.keys(value).map((key) => `${/^[\w$]+$/.test(key) ? key : `'${key}'`}: ${show(value[key])}`)
  }

  const [open, close] = isList ? ['[', ']'] : ['{', '}']
  if (!parts.length) return `${name}${open}${close}`
  const line = parts.join(', ')
  if (line.length <= 72 && !line.includes('\n')) return `${name}${open} ${line} ${close}`
  const indent = '  '.repeat(depth)
  return `${name}${open}\n${parts.map((part) => `${indent}  ${part}`).join(',\n')}\n${indent}${close}`
}

/** The parts of a cell that its solution replaces: { html, css, js }, without the ones it leaves. */
export function solutionOf({ solutionHtml, solutionCss, solutionCode }) {
  return Object.fromEntries(Object.entries({ html: solutionHtml, css: solutionCss, js: solutionCode })
    .filter(([, code]) => code !== undefined))
}

/**
 * Runs a cell's `checks` in its page, where the styles the browser worked out can be read. Each
 * is { label, test }, and `test` gets { $, style, box }. Like `inspect`, this function is copied
 * into the page as text, so it can't use anything from outside itself.
 */
export function runPageChecks(tests) {
  const find = (selector) => {
    const element = document.querySelector(selector)
    if (!element) throw new Error(`There is no ${selector} on the page.`)
    return element
  }
  const tools = {
    $: find,
    style: (selector, pseudo) => getComputedStyle(find(selector), pseudo),
    box: (selector) => find(selector).getBoundingClientRect(),
  }
  return tests.map((test) => {
    try { return Boolean(test(tools)) } catch { return false }
  })
}

/**
 * Whether a challenge is solved. A lesson's `check(js, printed, html)` gets what the run printed
 * as lines of text, and returns true or false, or { pass, message } to say what is missing.
 */
export function judgeChallenge(cell, js, logs, html = '') {
  try {
    const result = cell.check(js, logs.map(({ msg }) => msg), html)
    const detailed = result !== null && typeof result === 'object'
    return { pass: Boolean(detailed ? result.pass : result), message: (detailed && result.message) || null }
  } catch {
    return { pass: false, message: null }
  }
}
