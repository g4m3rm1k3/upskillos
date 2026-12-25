// Stage 13: Products. How does a program become something people use, without breaking? One small app,
// a to-do list, built the way real interfaces are: state changed only by events through one reducer, a
// screen drawn from state and only its changed cells redrawn, undo as a history, saving with a version
// and a migration, and tests that throw seeded random sessions at it and shrink any failure.

const STAGE = 'Stage 13 · Products'

const MILK = '{ type: "add", text: "milk" }'
const BREAD = '{ type: "add", text: "bread" }'
const TWO_ITEMS = `applyAll(todoReducer, EMPTY_TODO, [${MILK}, ${BREAD}])`
const SEEDS = 'Array.from({ length: 200 }, (_, i) => i + 1)'

export const stage15 = [
  {
    id: 'fcu-13-1-reducer', stage: STAGE, num: '13.1', minutes: 35,
    title: 'Events and state: one function changes everything',
    makes: 'An app as plain state, events as plain data, and a reducer that turns one into the next',
    walk: [
      {"say": "**On your machine.** Your game in 4.19 was already an app: state (p, c, y, score, miss), an event (the key held), one loop that changes the state, and a screen redrawn from it. It wrote only the rows that changed each turn, not all 16. This stage builds the same parts at full size: events, state, redrawing only what changed, undo, saving.", "ask": {"kind": "number", "prompt": "Each turn of your game wrote screen[y] = 0, screen[y] (the dot) and screen[15]. How many different rows is that, at most?", "answer": 3, "hint": "The old row, the new row, the paddle's row.", "why": "3 of 16 rows. Redrawing only what changed is the idea of 13.2."}},
      {"say": "Every app holds **state**. Here it is a to-do list: items, each with an id, its text and whether it is done, plus **nextId**, the id the next new item will get. The list has milk (id 1) and bread (id 2), so nextId is 3.", "ask": {"kind": "number", "prompt": "You add \"eggs\". What id does it get?", "answer": 3, "hint": "It takes nextId.", "why": "eggs gets 3, and nextId becomes 4."}},
      {"say": "Everything a person does becomes an **event**, a small piece of data such as { type: \"toggle\", id: 2 }. One function, the **reducer**, takes the state and one event and returns the next state. The events are add, toggle (flip done), remove, and clear (drop every done item).", "ask": {"kind": "number", "prompt": "milk, bread and eggs, with bread done. After a clear event, how many items are left?", "answer": 2, "hint": "Only done items go.", "why": "bread is dropped; milk and eggs stay."}},
      {"say": "An add with empty text is ignored: the reducer hands back the state unchanged, so nextId stays where it was.", "ask": {"kind": "number", "prompt": "nextId is 4 and the event is an add with text \"\". What is nextId after it?", "answer": 4, "hint": "Nothing was added.", "why": "No item was made, so no id was used up."}},
      {"say": "The reducer never changes the old state; it builds a new one, copying what stays the same.", "ask": {"kind": "choice", "prompt": "Why does that matter?", "options": ["The starting state plus the list of events replays the whole app exactly", "It uses less memory"], "answer": "The starting state plus the list of events replays the whole app exactly", "hint": "Think of a bug you want to see again.", "why": "No state is ever modified, so the same events always rebuild the same states: bugs replay, states compare, and undo comes almost free (13.3)."}},
      {"say": "Below you write todoReducer for the four events, and applyAll, which runs a list of events from a start."},
    ],
    board: [
      `Every app holds **state**: here, a list of to-do items, each with an id, its text and whether it is done, plus the next id to hand out. Everything a person does (type an item, tick it, delete it) becomes an **event**: a small piece of data such as \`{ type: "toggle", id: 2 }\`.

One function, the **reducer**, takes the state and one event and returns the **next** state. It never changes the old state; it builds a new one (copying what stays the same). That one rule buys a lot: the whole history of the app is just the starting state plus the list of events, so any bug can be replayed exactly, two states can be compared, and undo (13.3) is free.`,
      `The events: **add** (a new item with the next id, not done; an empty text is ignored), **toggle** (flip done on the item with that id), **remove** (drop that item), **clear** (drop every done item). Any other event leaves the state as it is.`,
    ],
    play: { widget: 'reducer', say: 'Add, tick and delete items. Every action is an event in the log; step through the log to replay the app from empty, one event at a time.' },
    predict: { q: 'State: items milk (id 1) and bread (id 2), nextId 3. Event: remove id 1, then add "eggs". What is the state?', a: 'bread (id 2) and eggs (id 3), nextId 4. Ids are never reused: eggs gets 3, not 2.' },
    pieces: [
      {
        note: 'EMPTY_TODO is the starting state. applyAll replays a list of events through any reducer.',
        code: `// The starting state: no items, the first id will be 1.
const EMPTY_TODO = { items: [], nextId: 1 }

// applyAll(reducer, state, events): replay events in order.
function applyAll(reducer, state, events) {
  let s = state
  for (const ev of events) s = reducer(s, ev)
  return s
}`,
      },
    ],
    flow: { id: 'todoReducer', after: 0, say: 'Step through the reducer for each kind of event.' },
    turn: {
      know: 'Build new objects: `{ ...state, items: [...] }` copies the state with a new items list. `items.map(it => it.id === ev.id ? { ...it, done: !it.done } : it)` copies with one item flipped; `items.filter(...)` drops items.',
      task: 'Write the reducer.',
      needs: [
        'In **codes.js**, write `todoReducer(state, event)` for add, toggle, remove and clear as on the board.',
        'Never change `state` or its items; return the same state for an empty add or an unknown event.',
      ],
      hint: '`if (ev.type === "add") { if (!ev.text) return state; const item = { id: state.nextId, text: ev.text, done: false }; return { items: [...state.items, item], nextId: state.nextId + 1 } }`, then one `if` per other type.',
      solution: `// todoReducer(state, ev): the next state. Never changes the
// old one: every change builds new objects.
function todoReducer(state, ev) {
  const items = state.items
  if (ev.type === 'add') {
    if (!ev.text) return state
    const item = { id: state.nextId, text: ev.text, done: false }
    return { items: [...items, item], nextId: state.nextId + 1 }
  }
  if (ev.type === 'toggle') {
    const flip = it =>
      (it.id === ev.id ? { ...it, done: !it.done } : it)
    return { ...state, items: items.map(flip) }
  }
  if (ev.type === 'remove') {
    return { ...state, items: items.filter(it => it.id !== ev.id) }
  }
  if (ev.type === 'clear') {
    return { ...state, items: items.filter(it => !it.done) }
  }
  return state
}`,
    },
    checks: [
      { call: TWO_ITEMS, expect: { items: [{ id: 1, text: 'milk', done: false }, { id: 2, text: 'bread', done: false }], nextId: 3 }, message: 'Two adds: ids 1 and 2, neither done, and nextId 3.' },
      { call: `applyAll(todoReducer, ${TWO_ITEMS}, [{ type: "toggle", id: 2 }, { type: "clear" }]).items`, expect: [{ id: 1, text: 'milk', done: false }], message: 'Tick bread, clear the done ones.' },
      { call: `applyAll(todoReducer, ${TWO_ITEMS}, [{ type: "remove", id: 1 }, { type: "add", text: "eggs" }]).items.map(it => it.id)`, expect: [2, 3], message: 'Ids are never reused.' },
      { call: `(s => { todoReducer(s, { type: "toggle", id: 1 }); return s.items[0].done })(${TWO_ITEMS})`, expect: false, message: 'The old state is untouched.' },
      { call: '(s => todoReducer(s, { type: "add", text: "" }) === s && todoReducer(s, { type: "dance" }) === s)(EMPTY_TODO)', expect: true, message: 'An empty add or an unknown event: the same state back.' },
    ],
    tryIt: [`todoReducer(EMPTY_TODO, ${MILK})`, `applyAll(todoReducer, EMPTY_TODO, [${MILK}, { type: "toggle", id: 1 }])`],
    quiz: [
      { q: 'Why must the reducer never change the old state?', options: ['So old states stay valid: replay, comparison and undo all rely on them', 'For speed', 'JavaScript requires it', 'It may'], answer: 0, why: 'Undo is keeping the old state and going back to it.' },
      { q: 'What fully describes a session of the app?', options: ['The starting state and the list of events', 'The screen', 'The final state only', 'The code'], answer: 0, why: 'applyAll turns the two into every state the app went through.' },
      { q: 'Why not reuse the id of a removed item?', options: ['Something may still refer to the old id; a new item must never be mistaken for it', 'Ids run out', 'Habit', 'It is fine to'], answer: 0, why: 'An old "toggle 2" event must not tick a different item.' },
    ],
    limit: 'The state is data. A person sees a screen. Drawing it again on every event is wasteful when one character changed.',
  },

  {
    id: 'fcu-13-2-screen', stage: STAGE, num: '13.2', minutes: 30,
    title: 'Drawing a screen: render, then redraw only what changed',
    makes: 'A render function from state to a grid of characters, and the list of cells that differ between two renders',
    walk: [
      {"say": "A **render** function turns state into what the person sees. Here the screen is 6 rows of exactly 24 characters: one row per item, like [x] 2 bread, and a last row such as \"2 items, 1 done\". It depends only on the state.", "ask": {"kind": "number", "prompt": "How many character cells does the screen have?", "answer": 144, "hint": "6 × 24.", "why": "144 cells, and the same state always fills them the same way."}},
      {"say": "Redrawing all 144 cells for every event is wasteful. Instead compare the new screen with the old one cell by cell and send only the cells that differ: a **diff**.", "ask": {"kind": "number", "prompt": "The list has milk and bread, none done. You tick milk. How many cells change?", "answer": 2, "hint": "The x in milk's row, and something in the last row.", "why": "[ ] becomes [x], and \"0 done\" becomes \"1 done\": 2 cells of 144."}},
      {"say": "Remove milk instead and bread moves up a row, so most of row one and the count change: 15 cells. Still far fewer than 144.", "ask": {"kind": "choice", "prompt": "Render the same state twice and diff. How many cells change?", "options": ["None", "All 144"], "answer": "None", "hint": "Render depends only on the state.", "why": "Same state, same screen, empty diff. Web frameworks use this idea, the \"virtual DOM\": render as cheap data, diff it, touch the real screen only where it changed."}},
      {"say": "Below you write changedCells, which lists every [row, column, new character] that differs."},
    ],
    board: [
      `A **render** function turns state into what the person sees. Here the screen is a grid of characters, a fixed number of rows of fixed width: one row per item, like \`[x] 2 bread\`, then a count. It depends on nothing but the state, so the same state always draws the same screen.

Redrawing every character for every event is slow on a real screen (and in a browser, rebuilding every element is slower still). So compare the new screen with the old one cell by cell, and send only the cells that differ. Tick one item and exactly one character changes: the space in \`[ ]\` becomes \`x\`. This is the idea behind the "virtual DOM" in web frameworks: render everything as cheap data, **diff** it, and touch the real screen only where it changed.`,
    ],
    play: { widget: 'screen', say: 'The old screen and the new screen side by side. Apply an event and the changed cells light up, found by your changedCells; the count says how much the real screen had to redraw.' },
    predict: { q: 'Two items, neither done. Tick item 1. Which cells change?', a: 'Row 0, column 1: " " becomes "x". The count line says "2 items, 1 done" instead of "0 done": the "0" becomes "1". Two cells.' },
    pieces: [
      {
        note: 'renderTodo always returns exactly ROWS strings of exactly WIDTH characters (padded or cut), so two screens can be compared cell by cell.',
        code: `const ROWS = 6
const WIDTH = 24

// fit(text): exactly WIDTH characters.
function fit(text) { return text.slice(0, WIDTH).padEnd(WIDTH) }

// renderTodo(state): the screen, ROWS lines of WIDTH.
function renderTodo(state) {
  const lines = state.items
    .slice(0, ROWS - 1)
    .map(it => \`[\${it.done ? 'x' : ' '}] \${it.id} \${it.text}\`)
  const done = state.items.filter(it => it.done).length
  while (lines.length < ROWS - 1) lines.push('')
  lines.push(\`\${state.items.length} items, \${done} done\`)
  return lines.map(fit)
}`,
      },
    ],
    flow: { id: 'changedCells', after: 0, say: 'Step through the comparison, row by row and column by column.' },
    turn: {
      know: 'Two nested loops: rows r, then columns c. `a[r][c]` is one character. When it differs from `b[r][c]`, push `[r, c, b[r][c]]`: where, and the new character.',
      task: 'Write the screen diff.',
      needs: [
        'In **codes.js**, write `changedCells(a, b)` for two screens of the same size.',
        'Return every `[row, column, newCharacter]` where they differ, in reading order.',
      ],
      hint: '`const out = []; for (let r = 0; r < a.length; r++) for (let c = 0; c < a[r].length; c++) if (a[r][c] !== b[r][c]) out.push([r, c, b[r][c]]); return out`.',
      solution: `// changedCells(a, b): the cells to redraw to turn screen a
// into screen b, in reading order.
function changedCells(a, b) {
  const out = []
  for (let r = 0; r < a.length; r++) {
    for (let c = 0; c < a[r].length; c++) {
      if (a[r][c] !== b[r][c]) out.push([r, c, b[r][c]])
    }
  }
  return out
}`,
    },
    checks: [
      { call: 'changedCells(["ab", "cd"], ["ab", "xd"])', expect: [[1, 0, 'x']], message: 'Only row 1, column 0 differs: [[1, 0, "x"]].' },
      { call: `(s => changedCells(renderTodo(s), renderTodo(todoReducer(s, { type: "toggle", id: 1 }))))(${TWO_ITEMS})`, expect: [[0, 1, 'x'], [5, 9, '1']], message: 'Tick: the box and the count.' },
      { call: `changedCells(renderTodo(${TWO_ITEMS}), renderTodo(${TWO_ITEMS})).length`, expect: 0, message: 'Same state, nothing to redraw.' },
      { call: `(s => changedCells(renderTodo(s), renderTodo(todoReducer(s, { type: "remove", id: 1 }))).length)(${TWO_ITEMS})`, expect: 15, message: 'Removing the first item shifts the rows: more to redraw, but still not 144.' },
    ],
    tryIt: [`renderTodo(${TWO_ITEMS})`, 'renderTodo(EMPTY_TODO)'],
    quiz: [
      { q: 'Why does render depend only on the state?', options: ['The same state then always draws the same screen, so screens can be compared and tests can check them', 'For speed', 'Screens have no memory', 'It doesn\'t'], answer: 0, why: 'A render that read the clock or a global would draw differently each time.' },
      { q: 'What does the diff save?', options: ['Touching the slow real screen only where something changed', 'Memory', 'Rendering', 'Nothing'], answer: 0, why: 'Rendering to data is cheap; drawing is not. A tick redraws 2 cells, not 144.' },
      { q: 'Why did removing the first item change many cells?', options: ['Every row below moved up one, so their characters all changed position', 'A bug', 'The count changed', 'It didn\'t'], answer: 0, why: 'Real frameworks give list rows keys (here, ids) so they can move rows instead of redrawing them.' },
    ],
    limit: 'People make mistakes. Since the reducer never destroys old states, keeping them gives undo almost for nothing.',
  },

  {
    id: 'fcu-13-3-undo', stage: STAGE, num: '13.3', minutes: 30,
    title: 'Undo and redo: a history of states',
    makes: 'A past, a present and a future; undo and redo as moves along them; and a new edit dropping the future',
    walk: [
      {"say": "Keep three things: the **past** (earlier states), the **present**, and the **future** (states you undid). Doing something pushes the present onto the past and makes the reducer's answer the new present. Start empty, add milk, add bread.", "ask": {"kind": "number", "prompt": "How many states are in the past now?", "answer": 2, "hint": "The empty list, and the list with only milk.", "why": "Empty and milk-only are behind you; milk-and-bread is the present."}},
      {"say": "**Undo** moves the present to the front of the future and takes the last past state as the present.", "ask": {"kind": "number", "prompt": "After one undo, how many items does the present have?", "answer": 1, "hint": "Which state was last in the past?", "why": "The milk-only list is back, and milk-and-bread waits in the future. **Redo** moves it back."}},
      {"say": "Now, instead of redo, you add eggs. Doing something new **empties the future**.", "ask": {"kind": "choice", "prompt": "Can you still redo to milk-and-bread?", "options": ["Yes", "No"], "answer": "No", "hint": "What was just emptied?", "why": "That state belonged to a road you left: the present is now milk-and-eggs, and redoing bread on top of it would make no sense."}},
      {"say": "This is cheap because states share everything they didn't change, and safe because no state is ever modified. Below you write makeHistory, record, undo and redo."},
    ],
    board: [
      `Keep three things: the **past** (a list of earlier states), the **present** state, and the **future** (states you undid). Doing something new pushes the present onto the past, makes the reducer's answer the new present, and **empties the future**: after undoing and then editing, the old "redo" path no longer makes sense. **Undo** moves the present to the front of the future and takes the last past state as the present; **redo** does the reverse.

This is cheap because states share everything they didn't change (the reducer copies only what changed), and safe because no state is ever modified.`,
    ],
    play: { widget: 'undo', say: 'The history as a timeline: past states, the present, the future. Do things, undo, redo, then edit after undoing and watch the future disappear.' },
    predict: { q: 'Add milk, add bread, undo, add eggs. What is in the list, and can you redo bread?', a: 'milk and eggs. No: adding eggs emptied the future, so bread is gone from the history.' },
    pieces: [
      {
        note: 'undo is given; record and redo are yours. Each returns a new history and never changes the old one.',
        code: `// makeHistory(state): nothing to undo or redo yet.
function makeHistory(state) {
  return { past: [], present: state, future: [] }
}

// undo(h): the last past state becomes the present.
function undo(h) {
  if (h.past.length === 0) return h
  return {
    past: h.past.slice(0, -1),
    present: h.past[h.past.length - 1],
    future: [h.present, ...h.future],
  }
}`,
      },
    ],
    flow: { id: 'history', after: 0, say: 'Step through do, undo, redo and a new edit after undo.' },
    turn: {
      know: 'record: `{ past: [...h.past, h.present], present: reducer(h.present, ev), future: [] }`. redo mirrors undo: take the first future state; the present joins the end of the past. Nothing to redo: return h.',
      task: 'Write record and redo.',
      needs: [
        'In **codes.js**, write `record(h, reducer, ev)`: apply the event and keep the old present in the past; the future empties.',
        'Write `redo(h)`: the reverse of undo (and h unchanged when the future is empty).',
      ],
      hint: '`function redo(h) { if (h.future.length === 0) return h; return { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) } }`.',
      solution: `// record(h, reducer, ev): a new present; the old one joins
// the past, and any redo path is dropped.
function record(h, reducer, ev) {
  return {
    past: [...h.past, h.present],
    present: reducer(h.present, ev),
    future: [],
  }
}

// redo(h): the first future state becomes the present.
function redo(h) {
  if (h.future.length === 0) return h
  return {
    past: [...h.past, h.present],
    present: h.future[0],
    future: h.future.slice(1),
  }
}`,
    },
    checks: [
      { call: `(h => h.present.items.map(it => it.text))(undo(record(record(makeHistory(EMPTY_TODO), todoReducer, ${MILK}), todoReducer, ${BREAD})))`, expect: ['milk'], message: 'Undo the bread.' },
      { call: `(h => h.present.items.map(it => it.text))(redo(undo(record(record(makeHistory(EMPTY_TODO), todoReducer, ${MILK}), todoReducer, ${BREAD}))))`, expect: ['milk', 'bread'], message: 'Redo brings it back.' },
      { call: `(h => [h.present.items.map(it => it.text), h.future.length])(record(undo(record(record(makeHistory(EMPTY_TODO), todoReducer, ${MILK}), todoReducer, ${BREAD})), todoReducer, { type: "add", text: "eggs" }))`, expect: [['milk', 'eggs'], 0], message: 'A new edit after undo drops the future.' },
      { call: 'redo(makeHistory(EMPTY_TODO)).past.length', expect: 0, message: 'Nothing to redo: nothing changes.' },
    ],
    tryIt: [`record(makeHistory(EMPTY_TODO), todoReducer, ${MILK})`, `undo(makeHistory(EMPTY_TODO))`],
    quiz: [
      { q: 'Why does a new edit empty the future?', options: ['The undone states followed a path that no longer leads from the new present', 'To save memory', 'A rule of JavaScript', 'It doesn\'t'], answer: 0, why: 'Redoing "add bread" on top of "add eggs" would be a different history.' },
      { q: 'Why is keeping every state cheap?', options: ['Each new state shares every item it didn\'t change with the old one', 'States are small', 'Memory is free', 'It isn\'t'], answer: 0, why: 'The reducer copies only what changed; the rest are the same objects.' },
      { q: 'What would break undo?', options: ['A reducer that changes the old state in place', 'Too many events', 'Long texts', 'Nothing'], answer: 0, why: 'The past states would then all be the present in disguise.' },
    ],
    limit: 'Close the app and everything is gone. Saving means turning the state into text, and loading means trusting text written by an older version.',
  },

  {
    id: 'fcu-13-4-save', stage: STAGE, num: '13.4', minutes: 35,
    title: 'Saving and loading, across versions',
    makes: 'State written as text with a version number, read back exactly, and the old format migrated',
    walk: [
      {"say": "To keep the list after the app closes, **serialise** it: turn the state into text (JSON), save it, and **parse** it back at start. The test is the **round trip**: load(save(state)) must equal state exactly.", "ask": {"kind": "choice", "prompt": "Saving drops nextId, and loading guesses it from the items. Does the round trip pass?", "options": ["Not always", "Always"], "answer": "Not always", "hint": "Add three items, remove the last. What's nextId? What would you guess?", "why": "nextId is 4, but the items end at 2, so a guess gives 3 and id 3 gets reused. Save everything the state holds."}},
      {"say": "Files from last year's version are still on people's disks. Version 1 saved plain lines, x|milk for a done item and a space instead of x for one not done, with no ids. Loading must **migrate** them: ids 1, 2, 3… in order, and nextId one more than the last.", "ask": {"kind": "number", "prompt": "Version 1 text: \"x|milk\" then \" |bread\". What id does bread get?", "answer": 2, "hint": "In order, from 1.", "why": "milk is 1, bread is 2."}},
      {"say": "Same file, the counter.", "ask": {"kind": "number", "prompt": "And nextId?", "answer": 3, "hint": "One more than the last id.", "why": "The last id is 2, so nextId is 3."}},
      {"say": "Below you write saveTodo (version 2 JSON) and loadTodo, which reads both versions."},
    ],
    board: [
      `To keep the list after the app closes, **serialise** it: turn the state into text (here JSON), save the text, and **parse** it back when the app starts. The test of a save format is the **round trip**: load(save(state)) must equal state, exactly.

Apps change, and files written by last year's version are still on people's disks. So a save file starts with a **version**. Version 1 of this app saved plain lines: \`x|bread\` for a done item, a space instead of x for one not done, and no ids at all. Version 2 is JSON with ids and nextId. Loading must accept both: if the text is version 2, parse it; otherwise **migrate** the version 1 lines, giving the items ids 1, 2, 3… in order and nextId one more than the last.`,
    ],
    play: { widget: 'save', say: 'The current list, the text it saves to, and what that text loads back as. Edit the old-format text on the right and watch your loader migrate it.' },
    predict: { q: 'Version 1 text: "x|milk" then " |bread". What state should it load as?', a: 'milk (id 1, done) and bread (id 2, not done), nextId 3.' },
    pieces: [
      {
        note: 'saveTodo writes version 2. JSON.parse reads JSON text back into objects.',
        code: `// saveTodo(state): version 2, JSON with ids.
function saveTodo(state) {
  return JSON.stringify({ version: 2, ...state })
}`,
      },
    ],
    flow: { id: 'loadTodo', after: 0, say: 'Step through loading a version 2 file and a version 1 file.' },
    turn: {
      know: 'Version 2 text starts with "{": `const d = JSON.parse(text)`, then return `{ items: d.items, nextId: d.nextId }`. Otherwise split into lines (`text.split("\\n")`), skip empty ones, and for each line: done = the first character is "x", text = everything after the "|".',
      task: 'Write the loader.',
      needs: [
        'In **codes.js**, write `loadTodo(text)`, returning a state.',
        'Read version 2 JSON as it is; migrate version 1 lines, with ids 1, 2, 3… and nextId one past the last.',
      ],
      hint: 'For version 1: `const lines = text.split("\\n").filter(l => l.length > 0); const items = lines.map((l, i) => ({ id: i + 1, text: l.slice(l.indexOf("|") + 1), done: l[0] === "x" })); return { items, nextId: items.length + 1 }`.',
      solution: `// loadTodo(text): read version 2 directly; migrate the plain
// lines of version 1, giving ids in order.
function loadTodo(text) {
  if (text.startsWith('{')) {
    const d = JSON.parse(text)
    return { items: d.items, nextId: d.nextId }
  }
  const lines = text.split('\\n').filter(l => l.length > 0)
  const items = lines.map((l, i) => ({
    id: i + 1,
    text: l.slice(l.indexOf('|') + 1),
    done: l[0] === 'x',
  }))
  return { items, nextId: items.length + 1 }
}`,
    },
    checks: [
      { call: 'loadTodo("x|milk\\n |bread\\n")', expect: { items: [{ id: 1, text: 'milk', done: true }, { id: 2, text: 'bread', done: false }], nextId: 3 }, message: 'Version 1, migrated.' },
      { call: `(s => JSON.stringify(loadTodo(saveTodo(s))) === JSON.stringify(s))(applyAll(todoReducer, ${TWO_ITEMS}, [{ type: "remove", id: 1 }, { type: "toggle", id: 2 }]))`, expect: true, message: 'Round trip: exactly the same state (nextId 3 kept, though only id 2 is left).' },
      { call: 'loadTodo("")', expect: { items: [], nextId: 1 }, message: 'An empty old file is an empty list.' },
      { call: 'loadTodo(" |a|b").items[0].text', expect: 'a|b', message: 'Only the first "|" separates.' },
    ],
    tryIt: [`saveTodo(${TWO_ITEMS})`, 'loadTodo("x|done thing\\n |todo thing")'],
    quiz: [
      { q: 'Why put a version number in a save file?', options: ['So a newer app can tell which format it is reading and migrate old files', 'For copyright', 'To make it longer', 'It is not needed'], answer: 0, why: 'Without it, the loader has to guess.' },
      { q: 'What is the round-trip test?', options: ['load(save(state)) equals state exactly', 'Saving twice', 'Loading twice', 'Comparing files'], answer: 0, why: 'Anything lost on the way, such as nextId, is a bug a user will hit.' },
      { q: 'Why must nextId be saved, not worked out from the items?', options: ['Removed items leave gaps: working it out could reuse a removed id', 'It is faster', 'JSON needs it', 'It needn\'t'], answer: 0, why: 'In the check, only id 2 is left but nextId must stay 3.' },
    ],
    limit: 'Each piece works on the examples we thought of. Real people do things nobody thought of. The next lesson lets a machine think of them.',
  },

  {
    id: 'fcu-13-5-shrink', stage: STAGE, num: '13.5', minutes: 40,
    title: 'Testing with random sessions, and shrinking a failure',
    makes: 'Seeded random event lists, invariants checked after every event, and a failing list cut down to its essence',
    walk: [
      {"say": "Instead of hand-written cases, state **invariants**, things true after every event: ids all different, every id below nextId, no empty text. Then run random sessions from seeds and check after each event: **property-based testing**.", "ask": {"kind": "choice", "prompt": "Items have ids 1, 2, 2. Which invariant breaks?", "options": ["Ids all different", "No empty text"], "answer": "Ids all different", "hint": "Look at the ids.", "why": "Two items share id 2, so toggle 2 would hit the wrong one."}},
      {"say": "A random failure is long and noisy. **Shrinking**: try removing one event; if it still fails, keep the shorter list and start again; stop when no single removal still fails.", "ask": {"kind": "number", "prompt": "The list [1, 5, 2, 7, 3] fails whenever it contains 7. How many items are left after shrinking?", "answer": 1, "hint": "Every item but 7 can go.", "why": "Only [7] is left: the one item that matters."}},
      {"say": "The buggy reducer makes a new id from the number of items plus 1 instead of from nextId. Add a (id 1), add b (id 2), remove 1, add c.", "ask": {"kind": "number", "prompt": "What id does the buggy reducer give c?", "answer": 2, "hint": "How many items are there when c is added?", "why": "One item is left, so 1 + 1 = 2: the same id as b. Those four events are exactly what shrinking finds."}},
      {"say": "Below you write shrink and run it on a 30-event random failure until four events are left."},
    ],
    board: [
      `Instead of writing test cases by hand, state **invariants**, things that must be true after every event whatever happened: ids are all different, every id is below nextId, no item has empty text. Then generate random sessions (lists of events, from a seed so any failure can be replayed) and check the invariants after each event. This is **property-based testing**.

A random failure is usually long and noisy: 30 events, most irrelevant. **Shrinking** cuts it down: try removing one event; if the list still fails, keep it shorter and start again; when no single removal still fails, stop. What is left is a short list where every event matters, which usually shows the bug at a glance.`,
      `buggyReducer below has a real bug: it makes an id from the number of items instead of from nextId. Hand-written tests that only add items never catch it.`,
    ],
    play: { widget: 'shrink', say: 'A random session against the buggy reducer, the event where an invariant breaks, then the shrink stepped removal by removal until four events are left.' },
    predict: { q: 'buggyReducer gives a new item the id (number of items + 1). Find a short list of events that makes two items share an id.', a: 'add (id 1), add (id 2), remove 1 (one item left), add: id = 1 + 1 = 2, the same as the remaining item.' },
    pieces: [
      {
        note: 'randomEvents makes a session from a seed (with seededRandom from 12.4). invariantsOk is the property. stillFails replays a list and says whether any state broke it.',
        code: `const WORDS = ['milk', 'bread', 'call mum', 'pay rent', 'walk dog']

// randomEvents(seed, n): n events, repeatable from the seed.
function randomEvents(seed, n) {
  const r = seededRandom(seed)
  const out = []
  for (let i = 0; i < n; i++) {
    const k = r()
    const id = 1 + Math.floor(r() * 4)
    if (k < 0.45) {
      const text = WORDS[Math.floor(r() * WORDS.length)]
      out.push({ type: 'add', text })
    } else if (k < 0.65) out.push({ type: 'toggle', id })
    else if (k < 0.9) out.push({ type: 'remove', id })
    else out.push({ type: 'clear' })
  }
  return out
}

// invariantsOk(state): what must hold after every event.
function invariantsOk(state) {
  const ids = state.items.map(it => it.id)
  return new Set(ids).size === ids.length &&
    ids.every(id => id < state.nextId) &&
    state.items.every(it => it.text.length > 0)
}

// stillFails(reducer, events): does any state break them?
function stillFails(reducer, events) {
  let s = EMPTY_TODO
  for (const ev of events) {
    s = reducer(s, ev)
    if (!invariantsOk(s)) return true
  }
  return false
}

// buggyReducer: ids from the item count. A real bug.
function buggyReducer(state, ev) {
  if (ev.type === 'add' && ev.text) {
    const id = state.items.length + 1
    const item = { id, text: ev.text, done: false }
    return { items: [...state.items, item], nextId: id + 1 }
  }
  return todoReducer(state, ev)
}`,
      },
    ],
    flow: { id: 'shrink', after: 0, say: 'Step through shrinking: remove one event, test, keep or put back.' },
    turn: {
      know: 'Keep `cur`. Loop: for each position i, make the list without event i (`[...cur.slice(0, i), ...cur.slice(i + 1)]`). If `fails(that)` is true, make it `cur` and start over from i = 0. If no position works, return cur.',
      task: 'Write the shrinker.',
      needs: [
        'In **codes.js**, write `shrink(events, fails)`, where `fails(list)` says whether a list still fails.',
        'Remove one event at a time while the list still fails; return the list when no single removal still fails.',
      ],
      hint: '`let cur = events; let changed = true; while (changed) { changed = false; for (let i = 0; i < cur.length; i++) { const t = [...cur.slice(0, i), ...cur.slice(i + 1)]; if (fails(t)) { cur = t; changed = true; break } } } return cur`.',
      solution: `// shrink(events, fails): drop events one at a time while the
// list still fails; stop when every event is needed.
function shrink(events, fails) {
  let cur = events
  let changed = true
  while (changed) {
    changed = false
    for (let i = 0; i < cur.length; i++) {
      const t = [...cur.slice(0, i), ...cur.slice(i + 1)]
      if (fails(t)) {
        cur = t
        changed = true
        break
      }
    }
  }
  return cur
}`,
    },
    checks: [
      { call: 'shrink([1, 5, 2, 7, 3], l => l.includes(7))', expect: [7], message: 'Only the 7 matters.' },
      { call: 'shrink(randomEvents(2, 30), e => stillFails(buggyReducer, e))', expect: [{ type: 'add', text: 'walk dog' }, { type: 'add', text: 'pay rent' }, { type: 'remove', id: 1 }, { type: 'add', text: 'call mum' }], message: '30 events shrink to add, add, remove 1, add.' },
      { call: '(m => m.every((_, i) => !stillFails(buggyReducer, [...m.slice(0, i), ...m.slice(i + 1)])))(shrink(randomEvents(2, 30), e => stillFails(buggyReducer, e)))', expect: true, message: 'Every event left is needed.' },
      { call: `${SEEDS}.filter(s => stillFails(todoReducer, randomEvents(s, 30))).length`, expect: 0, message: 'Your reducer survives all 200 sessions.' },
    ],
    tryIt: ['randomEvents(2, 8)', 'stillFails(buggyReducer, randomEvents(2, 30))'],
    quiz: [
      { q: 'What is an invariant?', options: ['Something that must be true after every event, whatever happened', 'A constant', 'A test case', 'A type'], answer: 0, why: 'One invariant covers sessions nobody wrote down.' },
      { q: 'Why shrink a failing session?', options: ['A short list where every event matters shows the cause; 30 noisy events hide it', 'To save memory', 'To make it pass', 'Habit'], answer: 0, why: 'add, add, remove 1, add points straight at the id bug.' },
      { q: 'Why generate sessions from a seed?', options: ['So a failure can be replayed exactly, again and again, while fixing it', 'Seeds are faster', 'Randomness is bad', 'It is required'], answer: 0, why: 'The same seed gives the same events every time.' },
    ],
    limit: 'The last test puts everything together: reducer, render, undo, save and load, under hundreds of random sessions.',
  },

  {
    id: 'fcu-13-6-gate', stage: STAGE, num: '13.6', minutes: 35,
    title: 'Gate: the app survives a soak test',
    makes: 'Every session checked for invariants, a clean render, working undo and an exact save/load round trip',
    walk: [
      {"say": "A **soak test** runs the whole product under many sessions. After every event it checks four things: the invariants (13.5), the screen is 6 rows of 24 (13.2), undo then redo returns to the same states (13.3), and loading the saved text gives the same state (13.4).", "ask": {"kind": "number", "prompt": "200 seeds, 30 events each. How many times are the four checks run?", "answer": 6000, "hint": "200 × 30.", "why": "6000 rounds, each with all four checks."}},
      {"say": "The soak collects every seed that fails. It is never told what the bug is.", "ask": {"kind": "choice", "prompt": "Which check catches the buggy reducer's repeated ids?", "options": ["The invariants", "The screen size"], "answer": "The invariants", "hint": "Which one is about ids?", "why": "\"Ids all different\" fails the moment it hands out a used id."}},
      {"say": "Below you write soak: your reducer must pass all 200 sessions, and the buggy one must be caught."},
    ],
    board: [
      `A **soak test** runs the whole product, not one piece, under many sessions. For each seed, run its events through the history (13.3) and after every event check four things: the invariants hold (13.5); the screen renders to exactly ROWS lines of WIDTH (13.2); undo gets back exactly the state from before the event, and redo returns to the present; and loading the saved text gives exactly the same state (13.4). Collect every seed that fails any of them.

Your reducer must pass all 200 sessions. The buggy one must not; and the soak must catch it without being told what the bug is.`,
    ],
    play: { widget: 'soak', say: 'Two hundred sessions as a grid: green passed every check after every event. Switch to the buggy reducer and click a red square to replay the session to the event that broke it.' },
    predict: { q: 'Why compare undo with a copy of the state taken before the event, not with the past state itself?', a: 'A reducer that changes the old state in place changes the past state too, so comparing with it would always agree. A copy made before the event can\'t be changed.' },
    pieces: [
      {
        note: 'same compares two states by their JSON text. screenOk checks the render\'s shape.',
        code: `// same(a, b): equal as data.
function same(a, b) { return JSON.stringify(a) === JSON.stringify(b) }

// screenOk(state): ROWS lines of exactly WIDTH characters.
function screenOk(state) {
  const screen = renderTodo(state)
  return screen.length === ROWS &&
    screen.every(line => line.length === WIDTH)
}`,
      },
    ],
    flow: { id: 'soak', after: 0, say: 'Step through one session of the soak test.' },
    turn: {
      know: 'For each seed: `let h = makeHistory(EMPTY_TODO)`; for each event of `randomEvents(seed, n)`: copy the text `const before = JSON.stringify(h.present)`, then `h = record(h, reducer, ev)`, then check `invariantsOk(h.present)`, `screenOk(h.present)`, `JSON.stringify(undo(h).present) === before`, `same(redo(undo(h)).present, h.present)` and `same(loadTodo(saveTodo(h.present)), h.present)`. If any is false, the seed fails (stop that session).',
      task: 'Write the soak test.',
      needs: [
        'In **codes.js**, write `soak(reducer, seeds, n)`.',
        'Run each seed\'s n events as above and return the list of seeds that failed any check.',
      ],
      hint: 'An inner function `ok(seed)` that returns false at the first failed check and true at the end; then `return seeds.filter(s => !ok(s))`.',
      solution: `// soak(reducer, seeds, n): every seed's session, checked
// after every event. Returns the seeds that failed.
function soak(reducer, seeds, n) {
  const ok = seed => {
    let h = makeHistory(EMPTY_TODO)
    for (const ev of randomEvents(seed, n)) {
      // a copy of the state as text: nothing can change it
      const before = JSON.stringify(h.present)
      h = record(h, reducer, ev)
      const s = h.present
      if (!invariantsOk(s) || !screenOk(s)) return false
      if (JSON.stringify(undo(h).present) !== before) return false
      if (!same(redo(undo(h)).present, s)) return false
      if (!same(loadTodo(saveTodo(s)), s)) return false
    }
    return true
  }
  return seeds.filter(s => !ok(s))
}`,
    },
    checks: [
      { call: `soak(todoReducer, ${SEEDS}, 30)`, expect: [], message: 'All 200 sessions pass every check.' },
      { call: `soak(buggyReducer, ${SEEDS}, 30).length`, expect: 198, message: 'The buggy reducer fails 198 of 200.' },
      { call: 'soak(buggyReducer, [1, 2, 3], 30)', expect: [1, 2, 3], message: 'Seeds 1 to 3 all catch it.' },
      { call: 'soak((s, ev) => { if (ev.type === "toggle") { for (const it of s.items) if (it.id === ev.id) it.done = !it.done; return s } return todoReducer(s, ev) }, [1, 2, 3, 4, 5], 30).length > 0', expect: true, message: 'A reducer that changes the old state in place is caught too.' },
    ],
    tryIt: [`soak(todoReducer, [1, 2, 3], 10)`, 'screenOk(EMPTY_TODO)'],
    quiz: [
      { q: 'What does a soak test check that unit tests miss?', options: ['The pieces working together, over many long sessions nobody wrote by hand', 'Speed', 'Spelling', 'Nothing'], answer: 0, why: 'The in-place reducer passes simple checks but breaks undo.' },
      { q: 'How did the soak catch the in-place reducer?', options: ['Undo no longer gave back the state from before the event', 'The screen broke', 'Saving failed', 'It didn\'t'], answer: 0, why: 'The past state had been changed along with the present, so undo returned the changed one.' },
      { q: 'What did this stage build?', options: ['An app from state and events, rendering with a diff, undo, versioned saving, and random testing with shrinking', 'A compiler', 'A network', 'A neural network'], answer: 0, why: 'How real products are kept working as they change.' },
    ],
    limit: 'Every stage so far rebuilt something that already exists. The last stage is about building something that doesn\'t yet: invention.',
  },
]
