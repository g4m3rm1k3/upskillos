// arrange.js
// Two drag-and-drop blocks, both "put these where they belong, then Check":
//
//   ```order Put the pipeline's steps in the order they run
//   Read the report XML
//   Check every tool's feed rate
//   Save the job to the database
//   > Shown once it's right: why this order.
//   ```
//
//   ```match Match each status code to when you send it
//   `200` = it worked, here's the data
//   `404` = nothing matches
//   > Shown once all are matched.
//   ```
//
// An order block lists its items in the RIGHT order; the page shuffles them. A match block has
// one `term = meaning` pair per line; the page shuffles the meanings. A `> ` line is the point,
// shown once the learner has it right. Both need at least two items, all different.

function splitPoint(raw) {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const items = [];
  let point = '';
  for (const line of lines) {
    const m = line.match(/^>\s?(.*)$/);
    if (m) { point += (point ? '\n' : '') + m[1]; continue; }
    if (point && line.trim()) throw new Error(`Text after the "> " point: ${line}`);
    if (line.trim()) items.push(line.trim());
  }
  return { items, point: point.trim() };
}

function distinct(list, what, title) {
  if (list.length < 2) throw new Error(`"${title}" needs at least two ${what}`);
  const seen = new Set();
  for (const x of list) {
    if (seen.has(x)) throw new Error(`"${title}" lists "${x}" twice`);
    seen.add(x);
  }
}

export function parseOrder(title, raw) {
  const label = (title || '').trim();
  if (!label) throw new Error('An order block needs a title: what to put in order');
  const { items, point } = splitPoint(raw);
  distinct(items, 'items', label);
  return { type: 'order', title: label, items, point };
}

export function parseMatch(title, raw) {
  const label = (title || '').trim();
  if (!label) throw new Error('A match block needs a title: what to match');
  const { items, point } = splitPoint(raw);
  const pairs = items.map((line) => {
    const i = line.indexOf(' = ');
    if (i < 0) throw new Error(`"${label}": "${line}" isn't "term = meaning"`);
    return { term: line.slice(0, i).trim(), meaning: line.slice(i + 3).trim() };
  });
  distinct(pairs.map((p) => p.term), 'terms', label);
  distinct(pairs.map((p) => p.meaning), 'meanings', label);
  return { type: 'match', title: label, pairs, point };
}

// A shuffle of 0..n-1 that's the same on every visit (seeded from the text), and never the
// answer itself, so there's always something to do.
export function seededShuffle(n, seedText) {
  let seed = 2166136261;
  for (const ch of seedText) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619) >>> 0;
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    seed = Math.imul(seed ^ (seed >>> 15), 2246822507) >>> 0;
    const j = seed % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  if (order.every((v, i) => v === i)) order.push(order.shift());
  return order;
}

// Moves the item at `from` to `to`, shifting the others along.
export function moveItem(list, from, to) {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}
