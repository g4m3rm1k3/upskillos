// The sums behind web.jsx: what a browser works out before it draws a box, a row, a grid or a
// colour. No drawing here. Compared with Chromium when it was written (webModel.test.js keeps the
// numbers it gave).

// A box's sizes across, in pixels.
export function boxAcross({ width, padding, border, sizing }) {
  const edges = 2 * (padding + border);
  const content = sizing === 'border-box' ? Math.max(0, width - edges) : width;
  return { edges, content, outside: content + edges };
}

// One line of flex items, sized as the CSS rules say: every item starts at its basis, the space left
// over (or missing) is shared out, and an item that would go below its smallest size is held there
// and the rest is shared again. items: [{ basis, grow, shrink, min }] → { free, sizes, shares }
export function flexLine(items, width, gap = 0) {
  const room = width - gap * (items.length - 1);
  const free = room - items.reduce((sum, item) => sum + item.basis, 0);
  const least = items.map(item => Math.max(item.basis, item.min ?? 0));
  const growing = room > least.reduce((a, b) => a + b, 0);
  const weight = item => (growing ? item.grow ?? 0 : (item.shrink ?? 1) * item.basis);
  const sizes = [...least];
  const held = items.map((item, i) => weight(item) === 0 || (!growing && item.basis < least[i]));
  while (held.includes(false)) {
    const left = room - items.reduce((sum, item, i) => sum + (held[i] ? sizes[i] : item.basis), 0);
    const total = items.reduce((sum, item, i) => sum + (held[i] ? 0 : weight(item)), 0);
    const part = growing && total < 1 ? total : 1; // grow factors under 1 leave some space over
    let clamped = false;
    items.forEach((item, i) => { if (!held[i]) sizes[i] = item.basis + left * part * weight(item) / total; });
    items.forEach((item, i) => {
      if (!held[i] && sizes[i] < (item.min ?? 0)) { sizes[i] = item.min; held[i] = true; clamped = true; }
    });
    if (!clamped) break;
  }
  return { free, sizes, used: sizes.reduce((a, b) => a + b, 0) + gap * (items.length - 1) };
}

// Where justify-content puts the space that's left: [before the first, between two, after the last].
export function justify(rule, left, count) {
  const spare = Math.max(0, left);
  const between = { 'space-between': count > 1 ? spare / (count - 1) : 0, 'space-around': spare / count, 'space-evenly': spare / (count + 1) }[rule] ?? 0;
  const before = { center: spare / 2, 'flex-end': spare, 'space-around': spare / count / 2, 'space-evenly': spare / (count + 1) }[rule] ?? 0;
  return { before, between, after: spare - before - between * (count - 1) };
}

// repeat(auto-fit or auto-fill, minmax(min, 1fr)) in a container this wide.
export function autoColumns({ width, min, gap, items, mode = 'auto-fit' }) {
  const fit = Math.max(1, Math.floor((width + gap) / (min + gap)));
  const columns = mode === 'auto-fit' ? Math.min(fit, items) : fit;
  return { fit, columns, needs: n => n * min + (n - 1) * gap, each: Math.max(min, (width - gap * (columns - 1)) / columns) };
}

// clamp(min, base + percent of the window, max)
export function fluid({ min, base, percent, max }, window) {
  const wanted = base + window * percent / 100;
  return { wanted, size: Math.max(min, Math.min(wanted, max)) };
}

// #2563eb → [37, 99, 235]
export const channels = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
export const toLight = part => (part / 255 <= 0.03928 ? part / 255 / 12.92 : ((part / 255 + 0.055) / 1.055) ** 2.4);
export const WEIGHTS = [0.2126, 0.7152, 0.0722];
export const luminance = hex => channels(hex).reduce((sum, part, i) => sum + toLight(part) * WEIGHTS[i], 0);
export function contrast(a, b) {
  const [bright, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (bright + 0.05) / (dark + 0.05);
}

// 'nav a.name' → its parts, or null when it uses something this small reader doesn't know.
function parts(selector) {
  const steps = selector.trim().split(/\s+/);
  if (!steps[0] || steps.some(step => !/^(\*|[a-z][\w-]*)?([.#][A-Za-z_][\w-]*)*$/i.test(step))) return null;
  return steps.map(step => ({
    name: /^[a-z][\w-]*/i.exec(step)?.[0].toLowerCase(),
    ids: [...step.matchAll(/#([\w-]+)/g)].map(m => m[1]),
    classes: [...step.matchAll(/\.([\w-]+)/g)].map(m => m[1]),
  }));
}
// How specific a selector is: [ids, classes, names], or null.
export const specificity = selector => parts(selector)?.reduce((sum, p) => [sum[0] + p.ids.length, sum[1] + p.classes.length, sum[2] + (p.name ? 1 : 0)], [0, 0, 0]) ?? null;
// Does the selector mean the last element of `path` (outermost first: [{ name, id, classes }])?
export function matches(selector, path) {
  const steps = parts(selector);
  if (!steps) return false;
  const fits = (step, el) => (!step.name || step.name === el.name) && step.ids.every(id => id === el.id) && step.classes.every(c => (el.classes ?? []).includes(c));
  if (!fits(steps.at(-1), path.at(-1))) return false;
  let at = path.length - 2;
  for (const step of steps.slice(0, -1).reverse()) {
    while (at >= 0 && !fits(step, path[at])) at--;
    if (at < 0) return false;
    at--;
  }
  return true;
}
// The rules in the order the browser prefers them, the winner first; the ones that don't match last.
export function cascade(rules, path) {
  return rules
    .map((rule, i) => ({ ...rule, order: i + 1, weight: specificity(rule.selector), fits: matches(rule.selector, path) }))
    .sort((a, b) => b.fits - a.fits || (a.weight && b.weight ? b.weight[0] - a.weight[0] || b.weight[1] - a.weight[1] || b.weight[2] - a.weight[2] : 0) || b.order - a.order);
}
