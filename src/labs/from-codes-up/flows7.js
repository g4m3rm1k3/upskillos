// Flow charts for stage 5 (speed), in the form described in flows.js. Every chart here is a loop, so one
// helper lays them out the same way: a start box, the loop's question, the body going down (a body
// diamond may leave the loop to the right), a line back up, and the finish to the right of the question.

/** blocks and edges for a loop chart. body items: { id, text } or { id, text, diamond: true, exit: { id, text, kind } }. */
export function loopChart(title, init, cond, body, done) {
  const blocks = {
    init: { kind: 'data', box: [110, 10, 260, 40], text: init },
    cond: { kind: 'check', diamond: [240, 95, 100, 24], text: cond },
    done: { kind: 'done', box: [368, 77, 108, 36], text: done },
  }
  const edges = {
    a: { points: [[240, 50], [240, 71]] },
    n: { points: [[340, 95], [368, 95]], label: 'no', at: [344, 87] },
  }
  let y = 145, prevBottom = 119, prevId = 'y'
  body.forEach((item, i) => {
    const top = item.diamond ? y - 2 : y
    edges[prevId] = { points: [[240, prevBottom], [240, top]], ...(i === 0 ? { label: 'yes', at: [248, prevBottom + 16] } : item.after ? { label: item.after, at: [248, prevBottom + 16] } : {}) }
    if (item.diamond) {
      blocks[item.id] = { kind: 'check', diamond: [240, y + 20, 90, 22], text: item.text }
      blocks[item.exit.id] = { kind: item.exit.kind ?? 'done', box: [368, y + 2, 108, 36], text: item.exit.text }
      edges[`x${i}`] = { points: [[330, y + 20], [368, y + 20]], label: 'yes', at: [334, y + 12] }
      prevBottom = y + 42
    } else {
      blocks[item.id] = { kind: 'data', box: [110, y, 260, 40], text: item.text }
      prevBottom = y + 40
    }
    prevId = `e${i}`
    y += 65
  })
  const last = body[body.length - 1]
  const lastY = y - 65 + 20
  edges.back = { points: [[last.diamond ? 150 : 110, lastY], [40, lastY], [40, 95], [140, 95]], label: 'again', at: [44, (lastY + 95) / 2] }
  return { title, width: 480, height: y + 5, blocks, edges }
}

const measure = {
  ...loopChart('measure(sizes, cost)', 'rows = []', 'another size n?', [
    { id: 'src', text: 'sumSource(n): the program\nwith n in it' },
    { id: 'run', text: 'compile, assemble, run:\ncost = steps' },
    { id: 'push', text: 'rows gets { n, cost }' },
  ], 'return rows'),
  examples: [{ label: '1, 2, 4, 8', input: [1, 2, 4, 8] }, { label: '16, 32, 64', input: [16, 32, 64] }],
  trace(sizes) {
    const frames = [{ at: 'init', via: null, vars: { sizes: JSON.stringify(sizes) }, say: 'One measurement per size.' }]
    const rows = []
    let via = 'a'
    for (const n of sizes) {
      const cost = 13 * n + 7
      frames.push({ at: 'cond', via, vars: { n }, say: `n = ${n}.` })
      frames.push({ at: 'src', via: 'y', vars: { program: `n = ${n} out = 0 while n { … }` }, say: 'The program is written with this n.' })
      frames.push({ at: 'run', via: 'e0', vars: { cost }, say: `The machine runs ${cost} instructions: 13 per round × ${n} rounds + 7 once.` })
      rows.push(cost)
      frames.push({ at: 'push', via: 'e1', vars: { costs: rows.join(', ') }, say: rows.length > 1 ? `Ratio to the last: ${(cost / rows[rows.length - 2]).toFixed(2)}.` : 'The first row.' })
      via = 'back'
    }
    frames.push({ at: 'cond', via, vars: {}, say: 'No sizes left.' })
    frames.push({ at: 'done', via: 'n', vars: { costs: rows.join(', ') }, say: 'Now the growth can be read off the rows.' })
    return frames
  },
}

const binarySearch = {
  ...loopChart('binarySearch(list, target, count)', 'lo = 0, hi = last position', 'lo <= hi ?\n(any range left)', [
    { id: 'mid', text: 'mid = middle of lo..hi\none look' },
    { id: 'hit', text: 'list[mid] is it?', diamond: true, exit: { id: 'found', text: 'return mid' } },
    { id: 'half', text: 'smaller: lo = mid + 1\nbigger: hi = mid − 1', after: 'no' },
  ], 'return -1'),
  examples: [{ label: 'find 22 in 0..30', input: [Array.from({ length: 16 }, (_, i) => i * 2), 22] }, { label: 'find 7 (absent)', input: [Array.from({ length: 16 }, (_, i) => i * 2), 7] }],
  trace([list, target]) {
    let lo = 0, hi = list.length - 1, looks = 0, via = 'a'
    const frames = [{ at: 'init', via: null, vars: { lo, hi, target }, say: `Looking for ${target} in ${list.length} sorted items.` }]
    while (true) {
      frames.push({ at: 'cond', via, vars: { lo, hi }, say: lo <= hi ? `${hi - lo + 1} items could still hold it.` : 'The range is empty.' })
      if (lo > hi) break
      const mid = Math.floor((lo + hi) / 2)
      looks += 1
      frames.push({ at: 'mid', via: 'y', vars: { mid, 'list[mid]': list[mid], looks }, say: `The middle of ${lo}..${hi} is ${mid}, holding ${list[mid]}.` })
      frames.push({ at: 'hit', via: 'e0', vars: {}, say: list[mid] === target ? 'That is the target.' : `${list[mid]} is ${list[mid] < target ? 'smaller' : 'bigger'} than ${target}.` })
      if (list[mid] === target) { frames.push({ at: 'found', via: 'x1', vars: { result: mid, looks }, say: `Found at ${mid} in ${looks} looks.` }); return frames }
      if (list[mid] < target) lo = mid + 1; else hi = mid - 1
      frames.push({ at: 'half', via: 'e1', vars: { lo, hi }, say: `Half the range is gone: only ${lo}..${hi} is left.` })
      via = 'back'
    }
    frames.push({ at: 'done', via: 'n', vars: { result: -1, looks }, say: `Not there, known after ${looks} looks.` })
    return frames
  },
}

const merge = {
  ...loopChart('merge(a, b, count)', 'out = [], i = 0, j = 0', 'both lists have\nitems left?', [
    { id: 'cmp', text: 'compare a[i] with b[j]\none comparison' },
    { id: 'take', text: 'push the smaller\nmove that list on' },
  ], 'out + rest\nof a and b'),
  examples: [{ label: '[1,4,9] + [2,3,10]', input: [[1, 4, 9], [2, 3, 10]] }, { label: '[5,6] + [1,2,3]', input: [[5, 6], [1, 2, 3]] }],
  trace([a, b]) {
    let i = 0, j = 0, compares = 0, via = 'a'
    const out = []
    const frames = [{ at: 'init', via: null, vars: { a: JSON.stringify(a), b: JSON.stringify(b) }, say: 'Both lists are already sorted.' }]
    while (true) {
      const more = i < a.length && j < b.length
      frames.push({ at: 'cond', via, vars: { i, j }, say: more ? `Fronts: ${a[i]} and ${b[j]}.` : `${i < a.length ? 'b' : 'a'} is used up.` })
      if (!more) break
      compares += 1
      frames.push({ at: 'cmp', via: 'y', vars: { 'a[i]': a[i], 'b[j]': b[j], compares }, say: `${a[i]} vs ${b[j]}.` })
      if (a[i] <= b[j]) out.push(a[i++]); else out.push(b[j++])
      frames.push({ at: 'take', via: 'e0', vars: { out: JSON.stringify(out) }, say: `${out[out.length - 1]} is the smaller: it goes next.` })
      via = 'back'
    }
    const all = [...out, ...a.slice(i), ...b.slice(j)]
    frames.push({ at: 'done', via: 'n', vars: { result: JSON.stringify(all), compares }, say: `The rest is copied without comparing: ${compares} comparisons for ${all.length} items.` })
    return frames
  },
}

const hashOf = (key, size) => { let h = 0; for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) % size; return h }
const hashGet = {
  ...loopChart('get(table, key, count)', 'bucket = table[hash(key)]\n(computed, not searched)', 'another entry\nin the bucket?', [
    { id: 'look', text: 'look at the entry\none look' },
    { id: 'match', text: 'its key is key?', diamond: true, exit: { id: 'val', text: 'return value' } },
  ], 'undefined'),
  examples: [{ label: '"cat" in 4 buckets', input: [['ant', 'bee', 'cat', 'dog', 'eel', 'fox'], 'cat', 4] }, { label: '"gnu" (absent)', input: [['ant', 'bee', 'cat', 'dog', 'eel', 'fox'], 'gnu', 4] }],
  trace([keys, key, size]) {
    const h = hashOf(key, size)
    const bucket = keys.filter(k => hashOf(k, size) === h)
    const frames = [{ at: 'init', via: null, vars: { [`hash("${key}")`]: h, bucket: JSON.stringify(bucket) }, say: `"${key}" hashes to ${h}: only bucket ${h} can hold it. The other ${keys.length - bucket.length} keys are never looked at.` }]
    let via = 'a'
    for (let k = 0; k < bucket.length; k += 1) {
      frames.push({ at: 'cond', via, vars: { entry: k }, say: `Entry ${k} of ${bucket.length}.` })
      frames.push({ at: 'look', via: 'y', vars: { key: bucket[k], looks: k + 1 }, say: `It holds "${bucket[k]}".` })
      frames.push({ at: 'match', via: 'e0', vars: {}, say: bucket[k] === key ? 'A match.' : 'Not this one (a collision).' })
      if (bucket[k] === key) { frames.push({ at: 'val', via: 'x1', vars: { looks: k + 1 }, say: `Found in ${k + 1} look${k ? 's' : ''}.` }); return frames }
      via = 'back'
    }
    frames.push({ at: 'cond', via, vars: {}, say: 'The bucket is exhausted.' })
    frames.push({ at: 'done', via: 'n', vars: { looks: bucket.length }, say: 'Not in the table.' })
    return frames
  },
}

const HEAP = { cells: [[1], [2], [], [4], [3], [0]], roots: [0] }
const mark = {
  ...loopChart('mark(heap)', 'marked = all false\ntodo = the roots', 'anything to do?', [
    { id: 'pop', text: 'k = todo.pop()' },
    { id: 'seen', text: 'k already marked?', diamond: true, exit: { id: 'skip', text: 'skip it', kind: 'refuse' } },
    { id: 'mk', text: 'mark k; push every\ncell k points at', after: 'no' },
  ], 'return marked'),
  examples: [{ label: 'a chain and a cycle', input: HEAP }, { label: 'root at 5', input: { ...HEAP, roots: [5] } }],
  trace(heap) {
    const marked = heap.cells.map(() => false), todo = [...heap.roots]
    const frames = [{ at: 'init', via: null, vars: { todo: JSON.stringify(todo) }, say: `Start from the roots: ${heap.roots.join(', ')}.` }]
    let via = 'a'
    while (true) {
      frames.push({ at: 'cond', via, vars: { todo: JSON.stringify(todo) }, say: todo.length ? `${todo.length} to visit.` : 'Nothing left to visit.' })
      if (!todo.length) break
      const k = todo.pop()
      frames.push({ at: 'pop', via: 'y', vars: { k }, say: `Visit cell ${k}.` })
      frames.push({ at: 'seen', via: 'e0', vars: {}, say: marked[k] ? `Cell ${k} is already marked.` : `Cell ${k} is new.` })
      if (marked[k]) { frames.push({ at: 'skip', via: 'x1', vars: {}, say: 'Skipped: this is what stops a cycle looping for ever.' }); via = ['back']; continue }
      marked[k] = true
      todo.push(...heap.cells[k])
      frames.push({ at: 'mk', via: 'e1', vars: { marked: marked.map((m, i) => (m ? i : null)).filter(i => i !== null).join(', '), todo: JSON.stringify(todo) }, say: heap.cells[k].length ? `Marked. It points at ${heap.cells[k].join(', ')}: those go on the stack.` : 'Marked. It points at nothing.' })
      via = 'back'
    }
    frames.push({ at: 'done', via: 'n', vars: { garbage: marked.map((m, i) => (m ? null : i)).filter(i => i !== null).join(', ') || 'none' }, say: 'Unmarked cells are garbage, cycles included.' })
    return frames
  },
}

const dupesFast = {
  ...loopChart('hasDuplicateFast(list, count)', 'table = makeTable(2 × n)', 'another item x?', [
    { id: 'get', text: 'get(table, x): seen it?', diamond: true, exit: { id: 'dup', text: 'return true' } },
    { id: 'put', text: 'put(table, x, true)', after: 'no' },
  ], 'return false'),
  examples: [{ label: '[3, 1, 4, 1, 5]', input: [3, 1, 4, 1, 5] }, { label: '[2, 7, 1, 8]', input: [2, 7, 1, 8] }],
  trace(list) {
    const seen = new Set(), frames = [{ at: 'init', via: null, vars: { buckets: list.length * 2 }, say: 'An empty table, twice as many buckets as items.' }]
    let via = 'a'
    for (const x of list) {
      frames.push({ at: 'cond', via, vars: { x }, say: `Item ${x}.` })
      frames.push({ at: 'get', via: 'y', vars: { seen: [...seen].join(', ') || 'nothing' }, say: seen.has(x) ? `${x} is in the table: seen before.` : `${x} is not in the table: a lookup of a few looks, not a loop over the rest.` })
      if (seen.has(x)) { frames.push({ at: 'dup', via: 'x0', vars: { repeat: x }, say: `${x} is a repeat.` }); return frames }
      seen.add(x)
      frames.push({ at: 'put', via: 'e0', vars: { seen: [...seen].join(', ') }, say: `Remember ${x}.` })
      via = 'back'
    }
    frames.push({ at: 'cond', via, vars: {}, say: 'Every item checked once.' })
    frames.push({ at: 'done', via: 'n', vars: {}, say: 'No repeats.' })
    return frames
  },
}

export const FLOWS7 = { measure, binarySearch, merge, hashGet, mark, dupesFast }
