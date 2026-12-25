// Page grader: judges a front-end challenge by what the page looks like and how it behaves, not by
// which properties were typed. The learner's page and a page built with the challenge's hidden
// solution are each rendered at several window widths; every element marked data-check="name" is
// measured in both (position, size, visibility, a few computed styles, its text, its ARIA state)
// and compared. Any code that produces the design passes: centring with grid, flexbox or margins
// all give the same boxes.
//
// The learner writes one part of the page: the CSS (```challenge css), the script (```challenge js)
// or the HTML (```challenge html). The other parts come from the step's ```html, ```css and ```js
// examples. The ```solution holds a correct version of the learner's part.
//
// In a lesson:
//   ```html                         <- the page (read-only for the learner), with data-check names
//   ```challenge                    <- the learner's part
//   ```solution                     <- a correct version of it, never shown
//   ```test page                    <- optional settings and actions, one per line:
//   widths: 375 768 1280               window widths to compare at (default 375 768 1280)
//   props: background-color color      computed styles to compare (default below)
//   tolerance: 2                       pixels of difference allowed (default 2)
//   click: toggle                      actions, run in order; after each one the pages are compared
//   type: email ada@example.com        again. A target is a data-check name or a CSS selector.
//   key: Tab                           (key goes to whatever has focus: Tab, Shift+Tab, Enter, Space, Escape, ArrowDown...)
//   drag: card-1 to done               (works for both HTML drag and drop and pointer-event dragging)
//   hover: card                        (the pointer rests on card: its :hover rules apply; "hover: none" moves it away)
//   motion: reduce                     also compare the pages as a reader who asked for reduced motion sees them
//   ```
// Transitions and animations jump to their end, so the page is measured where it settles. Props named
// animation-* or transition-* (animation-name, transition-duration...) are read as the CSS sets them.
// A prop with @ and a percentage, such as transform@50%, is read that far through the element's
// @keyframes animation, so the keyframes themselves are checked, easing included.
import type { TestResult } from './types'

export type PageAction =
  | { kind: 'click'; target: string; label: string }
  | { kind: 'type'; target: string; text: string; label: string }
  | { kind: 'key'; text: string; label: string }
  | { kind: 'drag'; target: string; to: string; label: string }
  | { kind: 'hover'; target: string; label: string }

export interface PageSpec {
  widths: number[]; props: string[]; tolerance: number; actions: PageAction[]; forbid: string[]; require: string[]
  reducedMotion: boolean
}

export const DEFAULT_PROPS = ['color', 'background-color', 'font-size', 'font-weight', 'border-radius']

const unquote = (s: string) => s.trim().replace(/^(["'])(.*)\1$/, '$2')

export function parsePageSpec(text: string | null | undefined): PageSpec {
  const spec: PageSpec = { widths: [375, 768, 1280], props: [...DEFAULT_PROPS], tolerance: 2, actions: [], forbid: [], require: [], reducedMotion: false }
  for (const raw of (text ?? '').split('\n')) {
    const [key, ...rest] = raw.split(':')
    const value = rest.join(':').trim()
    if (!value) continue
    const k = key.trim().toLowerCase()
    if (k === 'widths') spec.widths = value.split(/[\s,]+/).map(Number).filter(n => n > 0)
    if (k === 'props') spec.props = value.split(/[\s,]+/).filter(Boolean)
    if (k === 'forbid') spec.forbid.push(unquote(value))
    if (k === 'require') spec.require.push(unquote(value))
    if (k === 'tolerance') spec.tolerance = Math.max(0, Number(value) || 0)
    if (k === 'click') spec.actions.push({ kind: 'click', target: value, label: `clicking ${value}` })
    if (k === 'key') spec.actions.push({ kind: 'key', text: value, label: `pressing ${value}` })
    if (k === 'hover') spec.actions.push({ kind: 'hover', target: value, label: value === 'none' ? 'moving the pointer away' : `hovering over ${value}` })
    if (k === 'motion') spec.reducedMotion = /reduce/i.test(value)
    if (k === 'type') {
      const [target, ...words] = value.split(/\s+/)
      const typed = unquote(words.join(' '))
      spec.actions.push({ kind: 'type', target, text: typed, label: `typing "${typed}" into ${target}` })
    }
    if (k === 'drag') {
      const [from, to] = value.split(/\s+(?:to|->)\s+/)
      if (from && to) spec.actions.push({ kind: 'drag', target: from.trim(), to: to.trim(), label: `dragging ${from.trim()} to ${to.trim()}` })
    }
  }
  return spec
}

export interface Measured {
  name: string; x: number; y: number; w: number; h: number; styles: Record<string, string>
  text?: string; attrs?: Record<string, string>; visible?: boolean
}
export interface PageState { after: string; elements: Measured[]; focused?: string; missing?: string }

/** rgb(15, 23, 42) -> #0f172a, the way designs and CSS usually write colours. Other values as they are. */
export function showValue(v: string | undefined): string {
  // color-mix() and other newer colours compute as color(srgb 0.08 0.5 0.24 / 0.12): show those as hex too.
  const srgb = v?.match(/^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)$/)
  if (srgb) v = `rgb${srgb[4] ? 'a' : ''}(${[srgb[1], srgb[2], srgb[3]].map(n => Math.round(Number(n) * 255)).join(', ')}${srgb[4] ? `, ${srgb[4]}` : ''})`
  const m = v?.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/)
  if (!m) return v || 'not set'
  if (m[4] !== undefined && Number(m[4]) === 0) return 'transparent'
  const hex = '#' + [m[1], m[2], m[3]].map(n => Number(n).toString(16).padStart(2, '0')).join('')
  return m[4] !== undefined ? `${hex} at ${Math.round(Number(m[4]) * 100)}% opacity` : hex
}

const PROP_NAMES: Record<string, string> = {
  'background-color': 'background', color: 'text colour', 'font-size': 'font size',
  'font-weight': 'font weight', 'border-radius': 'corner radius', 'on-top': 'shown on top',
}

/** '31.2px' and '31.25px' count as equal: half a pixel can't be seen, and rounded rem values land there. */
function samePixels(a: string | undefined, b: string | undefined): boolean {
  const px = (v?: string) => { const m = v?.match(/^(-?[\d.]+)px$/); return m ? Number(m[1]) : NaN }
  return Math.abs(px(a) - px(b)) <= 0.5
}

/** 'color' -> 'text colour'; 'content::before' -> 'the ::before's content'. */
export function propName(p: string): string {
  const at = p.match(/^(.+)@([\d.]+)%$/)
  if (at) return `${propName(at[1])} ${at[2]}% of the way through the animation`
  const [prop, pseudo] = p.split('::')
  const name = PROP_NAMES[prop] ?? prop
  return pseudo ? `the ::${pseudo}'s ${name}` : name
}

/** Compares one element as measured in the learner's page and in the solution, at one width.
 *  Returns plain sentences, one per difference; none means it matches. */
export function compareElement(mine: Measured, design: Measured, spec: PageSpec): string[] {
  const out: string[] = []
  if (mine.visible !== undefined && design.visible !== undefined && mine.visible !== design.visible) {
    return [design.visible ? 'is hidden; the design shows it' : 'is showing; the design hides it']
  }
  if (design.visible === false) return out // Both hidden: where an invisible box sits doesn't matter.
  // What it says and its state first: those are usually the point of an interaction step.
  if (design.text !== undefined && mine.text !== undefined && mine.text !== design.text) {
    out.push(`text is "${mine.text}"; the design has "${design.text}"`)
  }
  if (design.attrs && mine.attrs) {
    for (const a of new Set([...Object.keys(design.attrs), ...Object.keys(mine.attrs)])) {
      const m = mine.attrs[a], d = design.attrs[a]
      if (m !== d) out.push(m === undefined ? `has no ${a}; the design has ${a}="${d}"` : d === undefined ? `has ${a}="${m}"; the design has none` : `${a} is "${m}"; the design has "${d}"`)
    }
  }
  const tol = spec.tolerance
  const diff = (a: number, b: number) => Math.round(a - b)
  const dx = diff(mine.x, design.x), dy = diff(mine.y, design.y)
  const dw = diff(mine.w, design.w), dh = diff(mine.h, design.h)
  if (Math.abs(dx) > tol) out.push(`${Math.abs(dx)}px too far ${dx > 0 ? 'right' : 'left'}`)
  if (Math.abs(dy) > tol) out.push(`${Math.abs(dy)}px too ${dy > 0 ? 'low' : 'high'}`)
  if (Math.abs(dw) > tol) out.push(`${Math.abs(dw)}px too ${dw > 0 ? 'wide' : 'narrow'}`)
  if (Math.abs(dh) > tol) out.push(`${Math.abs(dh)}px too ${dh > 0 ? 'tall' : 'short'}`)
  for (const p of spec.props) {
    const a = mine.styles[p], b = design.styles[p]
    if (a !== b && !samePixels(a, b)) out.push(`${propName(p)} is ${showValue(a)}; the design has ${showValue(b)}`)
  }
  return out
}

/** All elements at one width: one result per element. */
/** "375px wide", or a description such as "375px wide, with reduced motion" as it is. */
const where = (w: number | string) => typeof w === 'number' ? `${w}px wide` : w

export function comparePages(mine: Measured[], design: Measured[], width: number | string, spec: PageSpec): TestResult[] {
  return design.map(d => {
    const m = mine.find(x => x.name === d.name)
    const label = `${d.name} at ${where(width)}`
    if (!m) return { label, passed: false, detail: 'not found on your page' }
    const problems = compareElement(m, d, spec)
    return { label, passed: problems.length === 0, detail: problems.length ? problems.join('; ') : undefined }
  })
}

/** One state after an action, at one width: a single result listing every element that differs. */
export function compareStates(mine: PageState, design: PageState, step: number, width: number | string, spec: PageSpec): TestResult {
  const label = `${spec.actions.length > 1 ? `Step ${step}: after` : 'After'} ${design.after}, at ${where(width)}`
  if (design.missing) return { label, passed: false, detail: `The lesson's page has no ${design.missing}.` }
  if (mine.missing) return { label, passed: false, detail: `${mine.missing} is not on your page.` }
  const problems: string[] = []
  for (const d of design.elements) {
    const m = mine.elements.find(x => x.name === d.name)
    if (!m) { problems.push(`${d.name}: gone from your page`); continue }
    const p = compareElement(m, d, spec)
    if (p.length) problems.push(`${d.name}: ${p.join('; ')}`)
  }
  if (design.focused !== mine.focused) problems.push(`focus: on ${mine.focused}; the design has it on ${design.focused}`)
  return { label, passed: problems.length === 0, detail: problems.length ? problems.join('\n') : undefined }
}

// Runs inside each rendered page (in its own function scope, so it can't clash with the page's
// names), before the page's own script: catches errors, then after load
// measures the page, runs each action, and measures again. Plain ES5 in a raw string so no build
// step can rewrite it.
const RUNNER = String.raw`
var errors = []
addEventListener('error', function (e) { errors.push(e.message || String(e.error || e)) })
// Focus, tracked here as well as by the browser: a hidden frame can lose focus to the app part-way
// through a run, and the browser then reports focus on nothing.
var FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable="true"]'
var vfocus = null
addEventListener('focusin', function (e) { vfocus = e.target }, true)
addEventListener('focusout', function (e) {
  var leaving = e.target
  setTimeout(function () { if (document.hasFocus() && vfocus === leaving && document.activeElement === document.body) vfocus = null }, 0)
}, true)
function focused() {
  var a = document.activeElement
  return a && a !== document.body && a !== document.documentElement ? a : (vfocus && vfocus.isConnected ? vfocus : null)
}
function focusOn(el) {
  if (el && el.focus) el.focus()
  var a = document.activeElement
  vfocus = a && a !== document.body ? a : (el && el.closest ? el.closest(FOCUSABLE) : null)
}
// 'on-top': is the element (or something inside it) what a click at its centre would hit?
function onTop(el, r) {
  var x = r.left + r.width / 2, y = r.top + r.height / 2
  if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return 'off screen'
  var hit = document.elementFromPoint(x, y)
  return hit && (hit === el || el.contains(hit)) ? 'yes' : 'no, covered by ' + nameOf(hit)
}
function find(n) { try { return document.querySelector('[data-check="' + n + '"]') || document.querySelector(n) } catch (e) { return null } }
function nameOf(el) {
  if (!el || el === document.body || el === document.documentElement) return 'nothing'
  return el.getAttribute('data-check') || (el.id ? '#' + el.id : el.tagName.toLowerCase())
}
// An element's text without the text of checked elements inside it, so a wrong button label is
// reported on the button and not again on the card around it.
function ownText(el) {
  var copy = el.cloneNode(true)
  copy.querySelectorAll('[data-check]').forEach(function (inner) { inner.remove() })
  return (copy.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80)
}
function isMotion(p) { return /^(animation|transition)/.test(p) && p.indexOf('@') < 0 }
// "0.25s, 0.25s" is "0.25s": a list whose entries are all the same reads as one entry, so
// transition: all 250ms and one transition per property compare equal.
function oneOfEach(v) {
  var parts = [], depth = 0, start = 0
  for (var i = 0; i < v.length; i++) {
    var c = v[i]
    if (c === '(') depth++
    else if (c === ')') depth--
    else if (c === ',' && depth === 0) { parts.push(v.slice(start, i).trim()); start = i + 1 }
  }
  parts.push(v.slice(start).trim())
  return parts.every(function (p) { return p === parts[0] }) ? parts[0] : v
}
// The @keyframes rule an element's animation-name names (the last one wins, as in CSS).
function keyframesRule(name) {
  var found = null
  function walk(rules) {
    Array.prototype.forEach.call(rules, function (r) {
      if (r.type === 7 && r.name === name) found = r
      else if (r.cssRules) { try { walk(r.cssRules) } catch (e) {} }
    })
  }
  Array.prototype.forEach.call(document.styleSheets, function (sh) { try { walk(sh.cssRules) } catch (e) {} })
  return found
}
// A style partway through the element's animation: its @keyframes replayed, paused at that point.
// A keyframe the CSS leaves out (no 0% or no 100%) is the element's own style, eased with the
// animation's timing function, as the browser does it.
function partway(el, prop, pct) {
  var cs = getComputedStyle(el), name = cs.animationName.split(',')[0].trim()
  var rule = name && name !== 'none' ? keyframesRule(name) : null
  if (!rule) return 'no animation'
  var easing = oneOfEach(cs.animationTimingFunction).split(/,(?![^(]*\))/)[0].trim() || 'ease'
  var at = {}, props = {}
  function frame(off) { return at[off] || (at[off] = { offset: off, easing: easing }) }
  Array.prototype.forEach.call(rule.cssRules, function (k) {
    var own = k.style.getPropertyValue('animation-timing-function')
    k.keyText.split(',').forEach(function (t) {
      t = t.trim()
      var f = frame(t === 'from' ? 0 : t === 'to' ? 1 : parseFloat(t) / 100)
      if (own) f.easing = own
      for (var i = 0; i < k.style.length; i++) {
        var n = k.style[i]
        if (n === 'animation-timing-function' || n.indexOf('--') === 0) continue
        f[n] = k.style.getPropertyValue(n); props[n] = true
      }
    })
  })
  // The element's own style: what it is with no animation at all.
  var was = el.style.getPropertyValue('animation'), wasPri = el.style.getPropertyPriority('animation')
  el.style.setProperty('animation', 'none', 'important')
  var base = getComputedStyle(el)
  ;[0, 1].forEach(function (off) {
    var f = frame(off)
    Object.keys(props).forEach(function (n) { if (!(n in f)) f[n] = base.getPropertyValue(n) })
  })
  el.style.removeProperty('animation')
  if (was) el.style.setProperty('animation', was, wasPri)
  var frames = Object.keys(at).map(function (o) {
    var f = at[o], out = { offset: f.offset, easing: f.easing }
    Object.keys(f).forEach(function (n) {
      if (n !== 'offset' && n !== 'easing') out[n.replace(/-([a-z])/g, function (m, c) { return c.toUpperCase() })] = f[n]
    })
    return out
  }).sort(function (a, b) { return a.offset - b.offset })
  try {
    var a = el.animate(frames, { duration: 1000, fill: 'both' })
    a.pause(); a.currentTime = pct * 10
    var v = getComputedStyle(el).getPropertyValue(prop)
    a.cancel()
    return v
  } catch (e) { return 'unreadable keyframes' }
}
// animation-* and transition-* as the page's CSS sets them: the sheet that stops motion while grading
// is switched off for the reading, and back on before anything else is measured.
function motionStyles(els) {
  var sheet = document.getElementById('__oc_no_motion'), out = []
  if (sheet) sheet.disabled = true
  els.forEach(function (el) {
    var cs = getComputedStyle(el), styles = {}
    CFG.props.forEach(function (p) { if (isMotion(p)) styles[p] = oneOfEach(cs.getPropertyValue(p)) })
    out.push(styles)
  })
  if (sheet) sheet.disabled = false
  return out
}
function measure() {
  var out = [], els = Array.prototype.slice.call(document.querySelectorAll('[data-check]'))
  els.forEach(function (el) {
    var r = el.getBoundingClientRect(), cs = getComputedStyle(el), styles = {}, attrs = {}
    CFG.props.forEach(function (p) {
      // 'color::placeholder' reads the pseudo-element's style.
      var at = p.indexOf('::')
      var pct = p.match(/^([a-z-]+)@(\d+(?:\.\d+)?)%$/)
      if (isMotion(p)) return
      if (pct) styles[p] = partway(el, pct[1], +pct[2])
      else if (p === 'on-top') styles[p] = onTop(el, r)
      else styles[p] = at < 0 ? cs.getPropertyValue(p) : getComputedStyle(el, p.slice(at)).getPropertyValue(p.slice(0, at))
    })
    ;['aria-pressed', 'aria-expanded', 'aria-checked', 'aria-selected', 'aria-current', 'aria-hidden'].forEach(function (a) {
      if (el.hasAttribute(a)) attrs[a] = el.getAttribute(a)
    })
    if (el.type === 'checkbox' || el.type === 'radio') attrs.checked = String(el.checked)
    else if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') attrs.value = el.value
    out.push({ name: el.getAttribute('data-check'), x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height, styles: styles,
      text: ownText(el), attrs: attrs,
      visible: r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' })
  })
  if (CFG.props.some(isMotion)) motionStyles(els).forEach(function (m, i) { Object.assign(out[i].styles, m) })
  return { elements: out, focused: nameOf(focused()) }
}
// Timers, not animation frames: Chrome may never run animation frames in an off-screen frame from
// another origin, and measuring forces layout anyway.
function wait(ms) { return new Promise(function (r) { setTimeout(r, ms + 16) }) }
function center(el) { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } }
function mouse(type, el, p) {
  var Ctor = type.indexOf('pointer') === 0 && window.PointerEvent ? PointerEvent : MouseEvent
  var down = type === 'pointerdown' || type === 'mousedown' || type === 'pointermove' || type === 'mousemove'
  el.dispatchEvent(new Ctor(type, { bubbles: true, cancelable: true, composed: true, clientX: p.x, clientY: p.y,
    button: 0, buttons: down ? 1 : 0, pointerId: 1, isPrimary: true, pointerType: 'mouse' }))
}
function click(el) {
  var p = center(el)
  mouse('pointerdown', el, p); mouse('mousedown', el, p)
  focusOn(el)
  mouse('pointerup', el, p); mouse('mouseup', el, p)
  el.click()
}
function typeInto(el, text) {
  focusOn(el)
  for (var i = 0; i < text.length; i++) {
    var ch = text[i]
    if (el.dispatchEvent(new KeyboardEvent('keydown', { key: ch, bubbles: true, cancelable: true }))) {
      if ('value' in el) el.value += ch
      else if (el.isContentEditable) el.textContent += ch
      el.dispatchEvent(new InputEvent('input', { bubbles: true, data: ch, inputType: 'insertText' }))
    }
    el.dispatchEvent(new KeyboardEvent('keyup', { key: ch, bubbles: true }))
  }
  el.dispatchEvent(new Event('change', { bubbles: true }))
}
function tabbables() {
  var all = Array.prototype.filter.call(document.querySelectorAll(FOCUSABLE), function (el) {
    var t = el.getAttribute('tabindex')
    if ((t !== null && +t < 0) || el.disabled) return false
    // As browsers do: skipped only when not rendered or hidden. A zero-size, see-through input (a styled
    // switch's real checkbox) still takes focus.
    return el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'
  })
  var pos = all.filter(function (el) { return el.tabIndex > 0 }).sort(function (a, b) { return a.tabIndex - b.tabIndex })
  return pos.concat(all.filter(function (el) { return !(el.tabIndex > 0) }))
}
function press(spec) {
  var shift = spec.indexOf('Shift+') === 0, k = shift ? spec.slice(6) : spec
  if (k === 'Space') k = ' '
  var el = focused() || document.body
  var go = el.dispatchEvent(new KeyboardEvent('keydown', { key: k, shiftKey: shift, bubbles: true, cancelable: true }))
  var tag = el.tagName, kind = (el.type || '').toLowerCase()
  if (go && k === 'Tab') {
    var list = tabbables(), i = list.indexOf(el)
    var next = shift ? list[i <= 0 ? list.length - 1 : i - 1] : list[(i + 1) % list.length]
    if (next) focusOn(next)
  }
  if (go && k === 'Enter' && (tag === 'BUTTON' || (tag === 'A' && el.href) || kind === 'submit')) el.click()
  var up = el.dispatchEvent(new KeyboardEvent('keyup', { key: k, shiftKey: shift, bubbles: true, cancelable: true }))
  if (go && up && k === ' ' && (tag === 'BUTTON' || kind === 'checkbox' || kind === 'radio' || kind === 'button')) el.click()
}
// A page can't make the browser's real pointer rest on an element, so while grading :hover in the CSS
// is rewritten to the class __oc-hover, which hovering gives the element and everything around it.
function hover(el) {
  var was = document.querySelectorAll('.__oc-hover')
  Array.prototype.forEach.call(was, function (e) { e.classList.remove('__oc-hover') })
  if (was.length) { mouse('mouseout', was[was.length - 1], { x: 0, y: 0 }); mouse('pointerout', was[was.length - 1], { x: 0, y: 0 }) }
  if (!el) return
  var p = center(el)
  for (var e = el; e && e.classList; e = e.parentElement) e.classList.add('__oc-hover')
  mouse('pointerover', el, p); mouse('mouseover', el, p)
  ;[el].forEach(function (e) {
    e.dispatchEvent(new MouseEvent('mouseenter', { clientX: p.x, clientY: p.y }))
    if (window.PointerEvent) e.dispatchEvent(new PointerEvent('pointerenter', { clientX: p.x, clientY: p.y, pointerType: 'mouse' }))
  })
}
async function drag(src, dst) {
  var a = center(src), b = center(dst), dt = null
  mouse('pointerdown', src, a); mouse('mousedown', src, a)
  if (src.draggable) {
    try { dt = new DataTransfer() } catch (e) {}
    src.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: dt, clientX: a.x, clientY: a.y }))
  }
  for (var i = 1; i <= 5; i++) {
    var p = { x: a.x + (b.x - a.x) * i / 5, y: a.y + (b.y - a.y) * i / 5 }
    var over = i === 5 ? dst : (document.elementFromPoint(p.x, p.y) || dst)
    mouse('pointermove', over, p); mouse('mousemove', over, p)
    if (dt) {
      over.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: dt, clientX: p.x, clientY: p.y }))
      over.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt, clientX: p.x, clientY: p.y }))
    }
    await wait(0)
  }
  if (dt) {
    dst.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt, clientX: b.x, clientY: b.y }))
    src.dispatchEvent(new DragEvent('dragend', { bubbles: true, dataTransfer: dt, clientX: b.x, clientY: b.y }))
  }
  var under = document.elementFromPoint(b.x, b.y) || dst
  mouse('pointerup', under, b); mouse('mouseup', under, b)
}
addEventListener('load', async function () {
  await wait(0)
  var states = [Object.assign({ after: '' }, measure())]
  for (var i = 0; i < CFG.actions.length; i++) {
    var a = CFG.actions[i], away = a.kind === 'hover' && a.target === 'none'
    var el = a.kind === 'key' || away ? null : find(a.target), to = a.kind === 'drag' ? find(a.to) : null
    if ((a.kind !== 'key' && !away && !el) || (a.kind === 'drag' && !to)) { states.push({ after: a.label, elements: [], missing: el ? a.to : a.target }); break }
    try {
      if (a.kind === 'click') click(el)
      else if (a.kind === 'type') typeInto(el, a.text)
      else if (a.kind === 'key') press(a.text)
      else if (a.kind === 'drag') await drag(el, to)
      else if (a.kind === 'hover') hover(el)
    } catch (e) { errors.push(String((e && e.message) || e)) }
    await wait(60)
    states.push(Object.assign({ after: a.label }, measure()))
  }
  parent.postMessage({ type: '__OC_PAGE__', token: CFG.token, states: states, errors: errors }, '*')
})
`

// Transitions and animations end at once, so a state is measured where it settles, not mid-way.
const NO_MOTION = '*,*::before,*::after{transition-duration:0s!important;transition-delay:0s!important;animation-duration:0s!important;animation-delay:0s!important}'

export interface PageParts { html: string; css: string; js: string }
export type PagePart = 'css' | 'js' | 'html'

/** Which part of the page the learner writes, from the challenge's language. */
export function learnerPart(lang: string): PagePart {
  const l = lang.toLowerCase()
  return l === 'js' || l === 'javascript' ? 'js' : l === 'html' ? 'html' : 'css'
}

/** A ```test page challenge's page: the step's html/css/js examples, minus the part the learner writes. */
export function stepPageParts(step: { examples: { lang: string; code: string }[] }, lang: string): PageParts {
  const exampleOf = (...names: string[]) => step.examples.find(e => names.includes(e.lang.toLowerCase()))?.code ?? ''
  return {
    html: exampleOf('html'),
    css: exampleOf('css'),
    js: learnerPart(lang) === 'js' ? '' : exampleOf('js', 'javascript'),
  }
}

/** The page with the learner's (or the solution's) part put in. */
export function withPart(parts: PageParts, part: PagePart, code: string): PageParts {
  return { ...parts, [part]: code }
}

const safeScript = (s: string) => s.replace(/<\/script/gi, '<\\/script')

/** The CSS as the grader runs it: `:hover` becomes the class the hover action sets. */
export function gradingCss(css: string): string {
  return css.replace(/:hover\b/g, '.__oc-hover')
}

/** The page as a reader who asked for reduced motion sees it: prefers-reduced-motion queries answered "reduce". */
export function reducedMotionParts(p: PageParts): PageParts {
  const answer = (t: string) => t
    .replace(/\(\s*prefers-reduced-motion\s*(?::\s*reduce\s*)?\)/gi, '(min-width: 0px)')
    .replace(/\(\s*prefers-reduced-motion\s*:\s*no-preference\s*\)/gi, '(max-width: 0px)')
  return { html: answer(p.html), css: answer(p.css), js: p.js }
}

/** The whole document, as the preview shows it (no grader script). */
export function pageDocument(p: PageParts, runner = ''): string {
  return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width"><style>${runner ? gradingCss(p.css) : p.css}</style>` +
    `${runner ? `<style id="__oc_no_motion">${NO_MOTION}</style>` : ''}</head><body>${p.html}${runner}` +
    `${p.js.trim() ? `<script>${safeScript(p.js)}<\/script>` : ''}</body></html>`
}

interface Rendered { states: PageState[]; errors: string[] }

function render(parts: PageParts, width: number, spec: PageSpec): Promise<Rendered> {
  return new Promise((resolve, reject) => {
    const token = Math.random().toString(36).slice(2)
    const cfg = JSON.stringify({ props: spec.props, actions: spec.actions, token }).replace(/</g, '\\u003c')
    const frame = document.createElement('iframe')
    frame.setAttribute('sandbox', 'allow-scripts')
    frame.setAttribute('aria-hidden', 'true')
    frame.style.cssText = `position:fixed;left:-10000px;top:0;width:${width}px;height:900px;border:0;visibility:hidden`
    const done = (fn: () => void) => { clearTimeout(timer); removeEventListener('message', onMsg); frame.remove(); fn() }
    const timer = setTimeout(() => done(() => reject(new Error('the page did not finish in 8 seconds (is there an endless loop?)'))), 8000)
    function onMsg(e: MessageEvent) {
      if (e.source !== frame.contentWindow || e.data?.type !== '__OC_PAGE__' || e.data.token !== token) return
      done(() => resolve({ states: e.data.states as PageState[], errors: e.data.errors as string[] }))
    }
    addEventListener('message', onMsg)
    frame.srcdoc = pageDocument(parts, `<script>(function () { var CFG = ${cfg};${RUNNER}})()<\/script>`)
    document.body.appendChild(frame)
  })
}

/** Grades the learner's part of the page against the solution at every width in the spec.
 *  `page` holds the parts the lesson provides; `lang` says which part `code` is. */
export async function runPageTests(code: string, lang: string, page: PageParts, solution: string, specText: string | null): Promise<TestResult[]> {
  const spec = parsePageSpec(specText)
  const part = learnerPart(lang)
  if (!solution.trim()) return [{ label: 'This challenge has no solution to compare with', passed: false, detail: 'The lesson needs a ```solution block.' }]
  const designParts = withPart(page, part, solution)
  if (!/data-check=/.test(designParts.html)) return [{ label: 'Nothing to compare', passed: false, detail: 'The page has no data-check elements.' }]
  const mineParts = withPart(page, part, code)
  const results: TestResult[] = []
  // Rendering moves focus into the hidden frames; give it back afterwards (to the editor, usually).
  const hadFocus = document.activeElement as HTMLElement | null
  try {
    for (const width of spec.widths) {
      // One page at a time: only one frame can hold focus, and Tab and focus are part of the test.
      const mine = await render(mineParts, width, spec)
      const design = await render(designParts, width, spec)
      if (mine.errors.length) {
        return [{ label: 'Your script runs without errors', passed: false, detail: mine.errors[0] }]
      }
      results.push(...comparePages(mine.states[0].elements, design.states[0].elements, width, spec))
      for (let i = 1; i < design.states.length; i++) {
        results.push(compareStates(mine.states[i] ?? { after: design.states[i].after, elements: [] }, design.states[i], i, width, spec))
      }
    }
    if (spec.reducedMotion) {
      const width = spec.widths[0] ?? 1024, label = `${width}px wide, with reduced motion`
      const mine = await render(reducedMotionParts(mineParts), width, spec)
      const design = await render(reducedMotionParts(designParts), width, spec)
      results.push(...comparePages(mine.states[0].elements, design.states[0].elements, label, spec))
      for (let i = 1; i < design.states.length; i++) {
        results.push(compareStates(mine.states[i] ?? { after: design.states[i].after, elements: [] }, design.states[i], i, label, spec))
      }
    }
  } catch (e) {
    return [{ label: 'The page could not be measured', passed: false, detail: (e as Error).message }]
  } finally {
    if (hadFocus && hadFocus !== document.body && hadFocus.isConnected) hadFocus.focus({ preventScroll: true })
  }
  return [...sourceRules(code, spec), ...results]
}

/** `forbid: text` and `require: text` lines: source text the answer must not use, or must use (comments
 *  don't count). For what a rendered page can't show, such as `!important` or `@layer`. */
function sourceRules(code: string, spec: PageSpec): TestResult[] {
  // Spaces and letter case don't count: `--x:#DC2626` uses `--x: #dc2626`.
  const squash = (t: string) => t.replace(/\s+/g, '').toLowerCase()
  const bare = squash(code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, ''))
  return [
    ...spec.require.map(w => {
      const used = bare.includes(squash(w))
      return { label: `Uses ${w}`, passed: used, detail: used ? '' : `The challenge asks you to solve it with ${w}.` }
    }),
    ...spec.forbid.map(w => {
      const used = bare.includes(squash(w))
      return { label: `Doesn't use ${w}`, passed: !used, detail: used ? `The challenge asks for an answer without ${w}.` : '' }
    }),
  ]
}
