// Flow charts for stage 13 (products), in the form described in flows.js.
import { loopChart } from './flows7.js'

const names = s => s.items.map(it => `${it.done ? '✓' : '·'}${it.id} ${it.text}`).join(', ') || '(empty)'
const TWO = { items: [{ id: 1, text: 'milk', done: false }, { id: 2, text: 'bread', done: false }], nextId: 3 }

const todoReducer = {
  title: 'todoReducer(state, ev)',
  width: 480,
  height: 380,
  blocks: {
    add: { kind: 'check', diamond: [200, 36, 110, 24], text: 'add?' },
    addOut: { kind: 'done', box: [330, 18, 146, 36], text: 'add the item;\nnextId + 1' },
    tog: { kind: 'check', diamond: [200, 116, 110, 24], text: 'toggle?' },
    togOut: { kind: 'done', box: [330, 98, 146, 36], text: 'copy, that id\nflipped' },
    rem: { kind: 'check', diamond: [200, 196, 110, 24], text: 'remove?' },
    remOut: { kind: 'done', box: [330, 178, 146, 36], text: 'copy without\nthat id' },
    clr: { kind: 'check', diamond: [200, 276, 110, 24], text: 'clear?' },
    clrOut: { kind: 'done', box: [330, 258, 146, 36], text: 'copy without\ndone items' },
    same: { kind: 'refuse', box: [110, 330, 180, 36], text: 'the same state' },
  },
  edges: {
    x0: { points: [[310, 36], [330, 36]], label: 'yes', at: [308, 26] },
    e1: { points: [[200, 60], [200, 92]], label: 'no', at: [208, 78] },
    x1: { points: [[310, 116], [330, 116]], label: 'yes', at: [308, 106] },
    e2: { points: [[200, 140], [200, 172]], label: 'no', at: [208, 158] },
    x2: { points: [[310, 196], [330, 196]], label: 'yes', at: [308, 186] },
    e3: { points: [[200, 220], [200, 252]], label: 'no', at: [208, 238] },
    x3: { points: [[310, 276], [330, 276]], label: 'yes', at: [308, 266] },
    e4: { points: [[200, 300], [200, 330]], label: 'no', at: [208, 316] },
  },
  examples: [
    { label: 'add "eggs"', input: { type: 'add', text: 'eggs' } },
    { label: 'toggle 2', input: { type: 'toggle', id: 2 } },
    { label: 'remove 1', input: { type: 'remove', id: 1 } },
    { label: 'add ""', input: { type: 'add', text: '' } },
  ],
  trace(ev) {
    const order = ['add', 'toggle', 'remove', 'clear'], ids = ['add', 'tog', 'rem', 'clr'], outs = ['addOut', 'togOut', 'remOut', 'clrOut']
    const frames = [{ at: 'add', via: null, vars: { state: names(TWO), event: JSON.stringify(ev) }, say: `Event ${ev.type}.` }]
    for (let k = 0; k < 4; k++) {
      if (k > 0) frames.push({ at: ids[k], via: `e${k}`, vars: {}, say: `Not ${order[k - 1]}.` })
      if (ev.type === order[k]) {
        if (ev.type === 'add' && !ev.text) { frames.push({ at: 'same', via: null, vars: { result: 'the same object' }, say: 'Empty text: ignored, the state comes back unchanged.' }); return frames }
        const s = ev.type === 'add' ? { items: [...TWO.items, { id: 3, text: ev.text, done: false }], nextId: 4 } : ev.type === 'toggle' ? { ...TWO, items: TWO.items.map(it => (it.id === ev.id ? { ...it, done: !it.done } : it)) } : { ...TWO, items: TWO.items.filter(it => it.id !== ev.id) }
        frames.push({ at: outs[k], via: `x${k}`, vars: { 'new state': names(s), nextId: s.nextId, 'old state': names(TWO) }, say: 'A new state; the old one is untouched.' })
        return frames
      }
    }
    frames.push({ at: 'same', via: 'e4', vars: {}, say: 'Unknown event: the same state.' })
    return frames
  },
}

const changedCells = {
  ...loopChart('changedCells(a, b)', 'out = []', 'another cell\n(r, c)?', [
    { id: 'cmp', text: 'a[r][c] differs\nfrom b[r][c]?' },
    { id: 'push', text: 'if so, out gets\n[r, c, b[r][c]]' },
  ], 'return out'),
  examples: [{ label: '"[ ] 1" → "[x] 1"', input: ['[ ] 1', '[x] 1'] }, { label: '"cat" → "cot"', input: ['cat', 'cot'] }, { label: '"ab" → "ba"', input: ['ab', 'ba'] }],
  trace([a, b]) {
    const out = [], frames = [{ at: 'init', via: null, vars: { a: `"${a}"`, b: `"${b}"` }, say: 'One row here; a screen is several.' }]
    let via = 'a'
    for (let c = 0; c < a.length; c++) {
      frames.push({ at: 'cond', via, vars: { c, 'a[c]': `"${a[c]}"`, 'b[c]': `"${b[c]}"` }, say: `Column ${c}.` })
      const diff = a[c] !== b[c]
      frames.push({ at: 'cmp', via: 'y', vars: {}, say: diff ? 'Different.' : 'The same: nothing to redraw.' })
      if (diff) out.push([0, c, b[c]])
      frames.push({ at: 'push', via: 'e0', vars: { out: JSON.stringify(out) }, say: diff ? `Redraw column ${c} as "${b[c]}".` : 'Skip.' })
      via = 'back'
    }
    frames.push({ at: 'cond', via, vars: {}, say: 'Every cell compared.' })
    frames.push({ at: 'done', via: 'n', vars: { cells: out.length, of: a.length }, say: `${out.length} of ${a.length} cells to redraw.` })
    return frames
  },
}

const history = {
  title: 'the history: record, undo, redo',
  width: 480,
  height: 300,
  blocks: {
    rec: { kind: 'data', box: [20, 20, 200, 52], text: 'record: present → past;\nreducer → present;\nfuture emptied' },
    und: { kind: 'data', box: [260, 20, 200, 52], text: 'undo: present → future;\nlast past → present' },
    red: { kind: 'data', box: [260, 120, 200, 52], text: 'redo: present → past;\nfirst future → present' },
    now: { kind: 'done', box: [140, 220, 200, 40], text: 'the history now' },
  },
  edges: {
    r: { points: [[120, 72], [120, 240], [140, 240]] },
    u: { points: [[360, 72], [360, 120]] },
    d: { points: [[360, 172], [360, 240], [340, 240]] },
    ud: { points: [[300, 72], [300, 220]] },
  },
  examples: [{ label: 'add, add, undo, redo', input: ['add milk', 'add bread', 'undo', 'redo'] }, { label: 'add, add, undo, add', input: ['add milk', 'add bread', 'undo', 'add eggs'] }],
  trace(ops) {
    let past = [], present = [], future = []
    const show = () => ({ past: past.map(p => `[${p.join(', ')}]`).join(' ') || '—', present: `[${present.join(', ')}]`, future: future.map(p => `[${p.join(', ')}]`).join(' ') || '—' })
    const frames = [{ at: 'now', via: null, vars: show(), say: 'An empty list, nothing to undo.' }]
    for (const op of ops) {
      if (op.startsWith('add')) {
        past = [...past, present]; present = [...present, op.slice(4)]; const dropped = future.length; future = []
        frames.push({ at: 'rec', via: null, vars: {}, say: `${op}.${dropped ? ` The future (${dropped} state) is dropped.` : ''}` })
        frames.push({ at: 'now', via: 'r', vars: show(), say: `The present is [${present.join(', ')}].` })
      } else if (op === 'undo') {
        future = [present, ...future]; present = past[past.length - 1]; past = past.slice(0, -1)
        frames.push({ at: 'und', via: null, vars: {}, say: 'Undo.' })
        frames.push({ at: 'now', via: 'ud', vars: show(), say: 'The undone state waits in the future.' })
      } else {
        past = [...past, present]; present = future[0]; future = future.slice(1)
        frames.push({ at: 'red', via: 'u', vars: {}, say: 'Redo.' })
        frames.push({ at: 'now', via: 'd', vars: show(), say: 'Back where we were.' })
      }
    }
    return frames
  },
}

const loadTodo = {
  ...loopChart('loadTodo(text)', 'starts with "{"?\nyes: JSON.parse, done', 'another line\n(version 1)?', [
    { id: 'skip', text: 'empty? skip it' },
    { id: 'item', text: 'id = position + 1\ndone = first char is x\ntext = after the |' },
  ], 'nextId = last\nid + 1'),
  examples: [{ label: 'version 1, two lines', input: 'x|milk\n |bread' }, { label: 'version 2', input: '{"version":2,"items":[{"id":4,"text":"tea","done":false}],"nextId":5}' }],
  trace(text) {
    if (text.startsWith('{')) {
      const d = JSON.parse(text)
      return [
        { at: 'init', via: null, vars: { version: d.version, items: d.items.length, nextId: d.nextId }, say: 'JSON with a version: read it as it is.' },
        { at: 'done', via: null, vars: { nextId: d.nextId }, say: 'Ids and nextId exactly as saved.' },
      ]
    }
    const lines = text.split('\n')
    const frames = [{ at: 'init', via: null, vars: { lines: lines.length }, say: 'No "{": the old plain-line format. Migrate it.' }]
    const items = []
    let via = 'a'
    for (const l of lines) {
      frames.push({ at: 'cond', via, vars: { line: `"${l}"` }, say: `Line "${l}".` })
      frames.push({ at: 'skip', via: 'y', vars: {}, say: l.length ? 'Not empty.' : 'Empty: skipped.' })
      if (l.length) { items.push({ id: items.length + 1, text: l.slice(l.indexOf('|') + 1), done: l[0] === 'x' }); frames.push({ at: 'item', via: 'e0', vars: { item: JSON.stringify(items[items.length - 1]) }, say: 'A new id, given in order.' }) }
      via = 'back'
    }
    frames.push({ at: 'cond', via, vars: {}, say: 'All lines read.' })
    frames.push({ at: 'done', via: 'n', vars: { nextId: items.length + 1 }, say: `nextId ${items.length + 1}.` })
    return frames
  },
}

const shrink = {
  ...loopChart('shrink(events, fails)', 'cur = events', 'another event i\nto try removing?', [
    { id: 'try', text: 't = cur without event i' },
    { id: 'test', text: 'fails(t)?', diamond: true, exit: { id: 'keep', text: 'cur = t;\nstart over' } },
  ], 'every event\nneeded:\nreturn cur'),
  examples: [{ label: '[1, 5, 2, 7, 3], fails if it has a 7', input: [1, 5, 2, 7, 3] }, { label: '[7, 7, 2]', input: [7, 7, 2] }],
  trace(list) {
    let cur = list, via = 'a'
    const fails = l => l.includes(7)
    const frames = [{ at: 'init', via: null, vars: { cur: `[${cur}]` }, say: 'The failing list.' }]
    let changed = true
    while (changed) {
      changed = false
      for (let i = 0; i < cur.length; i++) {
        frames.push({ at: 'cond', via, vars: { i }, say: `Try removing position ${i} (${cur[i]}).` })
        const t = [...cur.slice(0, i), ...cur.slice(i + 1)]
        frames.push({ at: 'try', via: 'y', vars: { t: `[${t}]` }, say: `Without it: [${t}].` })
        if (fails(t)) {
          frames.push({ at: 'test', via: 'e0', vars: {}, say: 'Still fails.' })
          frames.push({ at: 'keep', via: 'x1', vars: { cur: `[${t}]` }, say: 'Keep the shorter list and start again.' })
          cur = t; changed = true; via = 'back'; break
        }
        frames.push({ at: 'test', via: 'e0', vars: {}, say: `Passes: ${cur[i]} was needed. Put it back.` })
        via = 'back'
      }
    }
    frames.push({ at: 'cond', via, vars: {}, say: 'No removal still fails.' })
    frames.push({ at: 'done', via: 'n', vars: { result: `[${cur}]` }, say: `Shrunk to [${cur}].` })
    return frames
  },
}

const soak = {
  ...loopChart('soak: one session', 'h = makeHistory(empty)', 'another event?', [
    { id: 'rec', text: 'before = text of present;\nh = record(h, reducer, ev)' },
    { id: 'inv', text: 'invariants and screen\nfine?', diamond: true, exit: { id: 'bad1', kind: 'refuse', text: 'seed fails' }, after: undefined },
    { id: 'undo', text: 'undo gives before?\nredo gives present?\nload(save) equal?' },
  ], 'seed passes'),
  examples: [{ label: 'good reducer', input: 'good' }, { label: 'buggy reducer', input: 'buggy' }],
  trace(kind) {
    const evs = [{ type: 'add', text: 'a' }, { type: 'add', text: 'b' }, { type: 'remove', id: 1 }, { type: 'add', text: 'c' }]
    let items = [], nextId = 1, via = 'a'
    const frames = [{ at: 'init', via: null, vars: {}, say: `A session of ${evs.length} events, ${kind} reducer.` }]
    for (const ev of evs) {
      frames.push({ at: 'cond', via, vars: { event: JSON.stringify(ev) }, say: `${ev.type}${ev.text ? ` "${ev.text}"` : ` ${ev.id}`}.` })
      if (ev.type === 'add') { const id = kind === 'buggy' ? items.length + 1 : nextId; items = [...items, id]; nextId = id + 1 } else items = items.filter(i => i !== ev.id)
      frames.push({ at: 'rec', via: 'y', vars: { ids: `[${items}]`, nextId }, say: 'Recorded in the history.' })
      const ok = new Set(items).size === items.length && items.every(i => i < nextId)
      frames.push({ at: 'inv', via: 'e0', vars: {}, say: ok ? 'Invariants hold; the screen has the right shape.' : `Two items share id ${items.find((x, i) => items.indexOf(x) !== i)}: an invariant is broken.` })
      if (!ok) { frames.push({ at: 'bad1', via: 'x1', vars: {}, say: 'This seed goes on the failed list.' }); return frames }
      frames.push({ at: 'undo', via: 'e1', vars: {}, say: 'Undo, redo and the save round trip all agree.' })
      via = 'back'
    }
    frames.push({ at: 'cond', via, vars: {}, say: 'Every event checked.' })
    frames.push({ at: 'done', via: 'n', vars: {}, say: 'This seed passes.' })
    return frames
  },
}

export const FLOWS15 = { todoReducer, changedCells, history, loadTodo, shrink, soak }
