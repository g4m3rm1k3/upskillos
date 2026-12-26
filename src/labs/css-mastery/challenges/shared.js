// Measurements that several CSS challenges use. `t` is described in src/components/lesson/player/pageTools.js.

export const near = (a, b, slack = 1.5) => Math.abs(a - b) <= slack
export const px = value => `${Math.round(value)}px`

/** How many of these elements share the first one's row. */
export const inFirstRow = (t, elements) => elements.filter(element => near(t.box(element).top, t.box(elements[0]).top)).length

export function checkCentred(t, inner, outer, { down = true } = {}) {
  const [a, b] = [t.box(inner), t.box(outer)]
  const [left, right, above, below] = [a.left - b.left, b.right - a.right, a.top - b.top, b.bottom - a.bottom].map(Math.round)
  t.ok(near(left, right, 2), `There are ${left}px to its left and ${right}px to its right.`)
  if (down) t.ok(near(above, below, 2), `There are ${above}px above it and ${below}px below it.`)
}

/** Elements lie in a line, left to right, with their middles level. */
export function checkRow(t, elements, what) {
  for (const [i, element] of elements.slice(1).entries()) {
    const [a, b] = [t.box(elements[i]), t.box(element)]
    t.ok(b.left >= a.right - 1, `${what} are not side by side.`)
    t.ok(near(a.top + a.height / 2, b.top + b.height / 2, 3), `${what} are not level: their middles are ${px(Math.abs(a.top + a.height / 2 - b.top - b.height / 2))} apart.`)
  }
}

/** Is `element` what you would touch at this point of the page? */
export const isOnTop = (t, element, x, y) => element.contains(t.doc.elementFromPoint(x, y))

export function checkColour(t, element, wanted, what, property = 'color', pseudo) {
  const probe = t.doc.createElement('i')
  probe.style.color = wanted
  t.doc.body.append(probe)
  const expected = t.style(probe, 'color')
  probe.remove()
  const got = t.style(element, property, pseudo)
  t.ok(got === expected, `${what} is ${got}, not ${expected} (${wanted}).`)
}

/** The CSS animations running on an element, held still so that a check can look at any moment of them. */
export function heldAnimation(t, element, what) {
  const [animation] = element.getAnimations().filter(running => running instanceof t.win.CSSAnimation)
  t.ok(animation, `${what} has no animation running. Do the names after @keyframes and in animation match?`)
  animation.pause()
  const { duration, iterations } = animation.effect.getTiming()
  return { animation, duration, iterations, at: part => { animation.currentTime = duration * part } }
}

/** What an element's transform does: how far it moves it, how big it makes it and how far it turns it. */
export function transformOf(t, element, pseudo) {
  const { a, b, e, f } = new t.win.DOMMatrix(t.style(element, 'transform', pseudo))
  return { x: e, y: f, scale: Math.hypot(a, b), turned: Math.round(Math.atan2(b, a) * 180 / Math.PI) }
}

/** Declarations in the learner's CSS that set `property` on `element`, with the rules they are inside. */
export const rulesSetting = (t, element, property) => t.rules().filter(({ rule }) =>
  rule.selectorText && rule.style.getPropertyValue(property) && element.matches(rule.selectorText.replace(/::[\w-]+/g, '')))

export const noImportant = ['It doesn\'t use !important', t => t.ok(!/!important/.test(t.code('css')), 'Take the !important out.')]
