---
series: contributor-series
level: 5
title: Understanding Components
lang: javascript
---

# Understanding Components

You don't need to know React to contribute a lesson — lessons are Markdown files. But when you look at the lesson engine source code, you'll see files like `LessonCard.tsx`, `CellsBlock.tsx`, `CodeCell.tsx`. Understanding what these are and how they relate to each other lets you read the codebase without getting lost.

A component is a function that takes data (props) and returns UI. The lesson engine is a tree of these functions: `LessonPage` renders `CellsBlock`, which renders `CodeCell`, which renders the Monaco editor. Each component owns one piece of the UI.

By the end of this lesson you will understand what a React component is, how props flow from parent to child, and how to read the lesson engine component tree to understand which file controls which part of the UI you see.

## What a component is

```javascript
// A React component is a function that returns UI.
// The function takes 'props' (data passed in from the parent).
// It returns JSX — HTML-like syntax that React renders to the DOM.

function LessonCard({ title, level, isDone }) {
  return (
    <div className="card">
      <span className="level">Level {level}</span>
      <h2 className="title">{title}</h2>
      {isDone && <span className="badge">✓ Complete</span>}
    </div>
  )
}

// Usage:
// <LessonCard title="Variables" level={0} isDone={true} />
// <LessonCard title="Functions" level={1} isDone={false} />
```

This is JSX, which Vite compiles before the browser sees it, so it is here to read, not to run.

```text
Key ideas:
  Props:    data passed INTO the component (like arguments to a function)
  JSX:      the HTML-like return value (compiled to JavaScript by Vite)
  {}:       curly braces in JSX = "run JavaScript here"
  &&:       conditional rendering — if isDone is true, show the badge

React components are just functions. The only special thing:
  - Function name starts with uppercase (LessonCard, not lessonCard)
  - Returns JSX (HTML-like syntax), not a plain value
```

**CS lens:** A React component is a **pure function** from props to UI — given the same props, it always returns the same JSX. This is the key design principle: UI as a function of data. When data changes, React re-calls the function and re-renders. This is fundamentally different from "imperatively updating the DOM" (finding an element and changing it). Instead: describe what the UI should look like for any given data, and React handles the DOM updates.

## How the lesson engine uses components

```javascript
// The lesson engine has three main views:
// 1. Series list — shows all available series
// 2. Level list — shows all levels in a series
// 3. Lesson view — shows one lesson

// This is managed with a 'view' state variable in LessonEngineLab.tsx:
const [view, setView] = useState({ kind: 'series-list' })

// When the user clicks a series:
setView({ kind: 'level-list', series: selectedSeries })

// When the user clicks a level:
setView({ kind: 'lesson', lesson: parsedLesson, series: currentSeries })

// The component renders different UI based on view.kind:
if (view.kind === 'series-list') return <SeriesListView ... />
if (view.kind === 'level-list')  return <LevelListView ... />
if (view.kind === 'lesson')      return <LessonView ... />
```

That is a sketch of the real code in `LessonEngineLab.tsx`, which also has a `placement` view for the placement test.

```text
This pattern is called a "state machine UI" or "view switcher."
The 'view' variable is the state. The component renders based on state.
No page navigation — the URL doesn't change — just the state variable.

This is why when you click "← Series" inside a lesson, the URL doesn't change:
setView({ kind: 'series-list' }) is called, React re-renders the series list.
```

```check
A component receives `title = "<b>Loops</b>"` as a prop and React renders `{title}`. What does the learner see?
- [x] The text `<b>Loops</b>`, tags and all :: React escapes text, so data can't inject HTML. Building HTML strings by hand loses that protection.
- [ ] **Loops** in bold :: Only `dangerouslySetInnerHTML` would turn the text into markup.
- [ ] Nothing: React refuses the prop :: Any string is a valid child.
```

```check
In the lesson engine, clicking a course changes `view` from `{ kind: 'series-list' }` to `{ kind: 'level-list', series }`. What does React do?
- [ ] Loads a new page from the server :: The URL doesn't change and nothing is fetched.
- [x] Calls the component again with the new state and updates the page to match what it returns :: UI is a function of state.
- [ ] Edits the old list in place :: The component describes the new screen; React works out the changes.
```

## Reading component files

```javascript
// When you open a component file, look for these sections in order:

// 1. Imports at the top
import { useState } from 'react'
import { parseLesson } from '../../engines/lesson-engine/parser'

// 2. Type definitions (TypeScript interfaces)
interface Props {
  onBack?: () => void
}

// 3. The component function
export default function LessonEngineLab({ onBack }: Props) {
  // State variables
  const [view, setView] = useState(...)
  
  // Event handlers / helper functions
  function openLesson(file, series) { ... }
  
  // The JSX return (what gets rendered)
  return (
    <div>...</div>
  )
}

// 4. Sub-components at the bottom
function SeriesListView({ ui, onSelectSeries }) { ... }
function LevelListView({ ui, series, ... }) { ... }
```

**SE lens:** Components let you build UI the same way you build a program — by breaking complexity into small, named, reusable pieces. `SeriesListView`, `LevelListView` and `LessonView` each draw one screen. If they were all one function, every change to one screen would mean reading the code of all three. The component boundary also determines what data a piece of UI needs — the props interface is a contract: "give me this data and I'll render this UI."

**Common mistakes:**
- Thinking JSX is HTML — it looks like HTML but it's JavaScript. `class` becomes `className`, `for` becomes `htmlFor`, event names are camelCase (`onClick`, not `onclick`).
- Confusing components and files — one file can contain multiple components. `LessonEngineLab.tsx` exports the main component (`LessonEngineLab`) and also contains sub-components such as `SeriesListView` and `LevelListView`; `LessonView` lives in its own file in `src/engines/lesson-engine/`.

**Debug tip:** The React DevTools browser extension (free, add it to Chrome or Firefox) lets you inspect any component on the page — see its props, state, and where it is in the component tree. This is the most useful tool for understanding a React codebase while it's running.

**Next:** The theming system — how colours and styles work across the entire app.

## Challenge: component_concepts

A component is a function from props to UI. Write one without React: `levelRow({ level, title, done, locked })` returns the HTML for one row of the level list, exactly like this:

```text
<li class="level-row">3. Grid areas</li>
<li class="level-row done">3. Grid areas ✓</li>
<li class="level-row locked">3. Grid areas 🔒</li>
```

`done` adds the class `done` and ` ✓`; otherwise `locked` adds `locked` and ` 🔒`; neither adds nothing. The title is **text**, so escape it: `&` → `&amp;`, `<` → `&lt;`, `>` → `&gt;` (React does this for you; here you do it yourself).

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Escape first: `title.replace(/&/g, '&amp;')` before the `<` and `>` replacements, or you'd escape your own `&lt;`.
---
Work out the extra class and the mark: `done ? [' done', ' ✓'] : locked ? [' locked', ' 🔒'] : ['', '']`.
---
Then a template string: `` `<li class="level-row${cls}">${level}. ${safe}${mark}</li>` ``.
```

```challenge javascript
function levelRow({ level, title, done, locked }) {
  return ''
}
```

```test
assert levelRow({ level: 3, title: 'Grid areas', done: false, locked: false }) === '<li class="level-row">3. Grid areas</li>'
assert levelRow({ level: 3, title: 'Grid areas', done: true, locked: false }) === '<li class="level-row done">3. Grid areas ✓</li>'
assert levelRow({ level: 0, title: 'Start', done: false, locked: true }) === '<li class="level-row locked">0. Start 🔒</li>'
assert levelRow({ level: 5, title: 'Done wins', done: true, locked: true }) === '<li class="level-row done">5. Done wins ✓</li>'
assert levelRow({ level: 7, title: '<b> & </b>', done: false, locked: false }) === '<li class="level-row">7. &lt;b&gt; &amp; &lt;/b&gt;</li>'
```

```solution
function levelRow({ level, title, done, locked }) {
  const safe = title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const [cls, mark] = done ? [' done', ' ✓'] : locked ? [' locked', ' 🔒'] : ['', '']
  return `<li class="level-row${cls}">${level}. ${safe}${mark}</li>`
}
```

## Challenge: view_switcher

Write the lesson engine's view switching as a pure function: `nextView(view, action)` returns the **new** view and never changes the old one.

Views: `{ kind: 'series-list' }`, `{ kind: 'level-list', series }`, `{ kind: 'lesson', series, file }`.

- `{ type: 'openSeries', series }` → the level list of that series (from any view);
- `{ type: 'openLevel', file }` → only from a level list: the lesson, keeping the series; from any other view, return the view unchanged;
- `{ type: 'back' }` → from a lesson to its series' level list; from a level list to the series list; the series list stays;
- any other action → the view unchanged.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
A `switch (action.type)` with one case per action.
---
Build new objects: `{ kind: 'lesson', series: view.series, file: action.file }`; never assign to `view.kind`.
---
For back: `view.kind === 'lesson' ? { kind: 'level-list', series: view.series } : { kind: 'series-list' }`.
```

```challenge javascript
function nextView(view, action) {
  return view
}
```

```test
const css = { id: 'css' }, list = { kind: 'level-list', series: css }
assert JSON.stringify(nextView({ kind: 'series-list' }, { type: 'openSeries', series: css })) === '{"kind":"level-list","series":{"id":"css"}}'
assert JSON.stringify(nextView(list, { type: 'openLevel', file: 'level-2.md' })) === '{"kind":"lesson","series":{"id":"css"},"file":"level-2.md"}' && list.kind === 'level-list' && !('file' in list)
assert JSON.stringify(nextView({ kind: 'lesson', series: css, file: 'x' }, { type: 'back' })) === '{"kind":"level-list","series":{"id":"css"}}' && JSON.stringify(nextView(list, { type: 'back' })) === '{"kind":"series-list"}'
assert JSON.stringify(nextView({ kind: 'series-list' }, { type: 'back' })) === '{"kind":"series-list"}' && JSON.stringify(nextView({ kind: 'series-list' }, { type: 'openLevel', file: 'a' })) === '{"kind":"series-list"}'
assert nextView(list, { type: 'dance' }) === list && JSON.stringify(nextView({ kind: 'lesson', series: css, file: 'x' }, { type: 'openSeries', series: { id: 'py' } })) === '{"kind":"level-list","series":{"id":"py"}}'
```

```solution
function nextView(view, action) {
  switch (action.type) {
    case 'openSeries': return { kind: 'level-list', series: action.series }
    case 'openLevel': return view.kind === 'level-list' ? { kind: 'lesson', series: view.series, file: action.file } : view
    case 'back':
      if (view.kind === 'lesson') return { kind: 'level-list', series: view.series }
      return { kind: 'series-list' }
    default: return view
  }
}
```
