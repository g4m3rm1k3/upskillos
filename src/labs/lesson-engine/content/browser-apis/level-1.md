---
series: browser-apis
level: 1
title: Events and the Event Loop
lang: javascript
---

# Events and the Event Loop

Every interactive browser application is event-driven: it responds to clicks, keystrokes, network responses, timer completions, and scroll events. These are not random — they follow a precise model called the event loop, which determines when event handlers run and why they run in the order they do.

You worked with the event loop in the debugging series (async code). This lesson goes deeper: how the browser event loop works at the browser level, how DOM events propagate through the document, how to use event delegation to handle events efficiently, and why event handling code must remain fast to keep the UI responsive.

## How DOM events work

When something happens in the browser — a button is clicked, a key is pressed, the page finishes loading — the browser creates an **Event** object describing what happened and dispatches it through the DOM.

```javascript
// Adding an event listener:
const button = document.querySelector('#submit-btn')

button.addEventListener('click', function handleClick(event) {
  // event: the Event object — describes what happened
  console.log(event.type)           // 'click'
  console.log(event.target)         // the element that was clicked (the button)
  console.log(event.clientX)        // X coordinate of the click in the viewport
  console.log(event.timeStamp)      // when the event occurred (ms since page load)
})
```

**What this shows:**

```text
Event object properties (common to all events):
  event.type:           'click', 'keydown', 'submit', 'load', 'resize', etc.
  event.target:         The element that TRIGGERED the event (where it originated).
  event.currentTarget:  The element whose listener is currently running.
                        (Differs from target when using event delegation — see below.)
  event.preventDefault(): Prevents the browser's default action (e.g., stops form submission,
                          stops a link from navigating).
  event.stopPropagation(): Stops the event from propagating further up the DOM tree.
  event.timeStamp:      When the event occurred.
```

## Event propagation: capturing and bubbling

When an event fires on a DOM element, it does not just fire on that element. It propagates through the DOM in two phases:

```text
DOM structure:
  <div id="container">
    <button id="btn">Click me</button>
  </div>

PHASE 1 — CAPTURING (top-down):
  The event travels DOWN from the document root to the target element.
  document → html → body → #container → #btn (the target)
  Listeners registered with { capture: true } fire during this phase.
  Rare in practice — most code uses bubbling.

PHASE 2 — BUBBLING (bottom-up):
  After reaching the target, the event travels BACK UP through ancestors.
  #btn → #container → body → html → document
  Listeners registered with addEventListener(type, handler) [no options] fire during bubbling.
  This is the default — most event handling uses bubbling.

Example:
  container.addEventListener('click', () => console.log('container clicked'))
  btn.addEventListener('click', () => console.log('button clicked'))

  User clicks the button:
    Button listener fires:    "button clicked"
    Container listener fires: "container clicked"   (the click bubbles up to container)
```

```javascript
// event.stopPropagation(): prevents the event from continuing to bubble
btn.addEventListener('click', (event) => {
  event.stopPropagation()   // event stops at the button; container listener does NOT fire
  console.log('button clicked')
})
```

**CS lens:** Event bubbling was designed to solve a fundamental UI problem: a container element often needs to react to events that originate in its children. Without bubbling, you would need to add listeners to every child element. With bubbling, one listener on the container receives events from all descendants. This is the basis of event delegation — and it makes adding and removing children from the DOM easy without managing individual listeners.

## Event delegation: one listener for many elements

Event delegation uses bubbling to handle events from many elements with a single listener on their parent.

```javascript
// WITHOUT delegation: a listener per list item (expensive if the list is dynamic)
const items = document.querySelectorAll('.list-item')
items.forEach(item => {
  item.addEventListener('click', handleItemClick)
})
// Problem: if items are added dynamically, they do not get a listener.
// Problem: 1000 items = 1000 listeners.

// WITH delegation: one listener on the parent handles all items
const list = document.querySelector('#item-list')
list.addEventListener('click', function(event) {
  const item = event.target.closest('.list-item')
  if (!item) return   // click was not on a list item (clicked the gap between items)
  handleItemClick(item)
})
```

**What this shows:**

```text
closest(selector) — Element method:
  Searches from the current element UP through its ancestors.
  Returns the first element that matches the selector.
  Returns null if no ancestor matches.

  event.target.closest('.list-item'):
    If a .list-item was clicked: returns that element.
    If the .list-item's child text was clicked: travels up, finds the .list-item parent.
    If something outside a .list-item was clicked: returns null.

Event delegation advantages:
  → One listener per container, not per item.
  → Works automatically for dynamically added items — they are already inside the container.
  → Easier cleanup: remove one listener instead of many.
```

```check
You click a `<button>` inside a `<li>` inside a `<ul>`, and all three have click listeners (none set `capture`). In what order do they run?
- [ ] `ul`, `li`, `button` :: That's the capture phase, which only runs listeners registered with `capture: true`.
- [x] `button`, `li`, `ul` :: The event bubbles from the target up through its ancestors.
- [ ] Only the button's :: Without `stopPropagation()`, the event keeps bubbling.
```

```check
Why does one listener on a list (event delegation) keep working for items added later?
- [x] The listener is on the parent, and clicks on any child bubble up to it; `event.target` says which child :: New children need nothing registered.
- [ ] The browser copies the listener onto new children :: Listeners are never copied.
- [ ] Because `addEventListener` watches for new elements :: It doesn't; bubbling does the work.
```

## Removing event listeners: preventing memory leaks

Event listeners keep a reference to the handler function. If the handler captures variables (via closure), those variables stay alive as long as the listener exists. Unremoved listeners on removed DOM elements cause memory leaks.

```javascript
// WRONG: anonymous function cannot be removed (no reference to pass to removeEventListener)
button.addEventListener('click', () => { /* ... */ })
button.removeEventListener('click', () => { /* ... */ })   // this is a DIFFERENT function — does nothing

// CORRECT: named function can be removed
function handleClick() { /* ... */ }
button.addEventListener('click', handleClick)
button.removeEventListener('click', handleClick)   // removes the exact same function reference

// AbortController: modern, clean way to remove many listeners at once
const controller = new AbortController()
button.addEventListener('click', handleClick, { signal: controller.signal })
input.addEventListener('input', handleInput, { signal: controller.signal })
// When done (e.g., component unmounts):
controller.abort()   // removes both listeners atomically
```

**SE lens:** Event listener leaks are the most common category of browser memory leaks. The pattern: a component or page adds listeners on a global element (window, document) and never removes them. When the user navigates away, the page is logically gone — but the listeners persist on window, keeping the component's variables alive. Over time (multiple navigation cycles), memory accumulates. The discipline: every `addEventListener` on a non-local element must have a corresponding `removeEventListener` or an AbortController that signals cleanup.

**Common mistakes:**
- Using `event.target` when `event.currentTarget` is needed — in delegation, `event.target` is the element that was clicked (possibly a child); `event.currentTarget` is the element the listener is attached to. Use `event.target.closest(selector)` to find the delegate target.
- Calling `event.preventDefault()` when the default is not a problem — stopping link navigation is useful when building SPA routing; stopping it everywhere causes links to break unexpectedly.
- Forgetting that `addEventListener` adds listeners cumulatively — calling `button.addEventListener('click', fn)` three times adds three listeners. All three fire on each click. Check whether you are adding listeners in a loop or on each render.

**Debug tip:** When an event fires too many times (2x, 3x, 4x the expected number), you have added the listener multiple times. In DevTools, open the Elements panel → Event Listeners tab for the element. It shows every listener currently attached, including duplicates. Remove the duplicate `addEventListener` calls.

## Challenge: event_delegation

Build a task list that handles every button with **one** listener on the container.

`createTaskList(container)` registers a single click listener on `container` and returns:

- `addTask(id, text)`: appends `<li data-task-id="id">` containing the text and two buttons, `<button data-action="complete" data-id="id">` and `<button data-action="delete" data-id="id">`;
- `getCompletedIds()` and `getDeletedIds()`: the ids, in click order.

Deleting also removes the task's `<li>`. Clicks that aren't on a button, or that land on something **inside** a button (an icon), must be handled correctly. Put the text in with `textContent`, not `innerHTML`: task text comes from users, and `'<img src=x>'` must show as text.

The tests use a real DOM and real clicks, and count every `addEventListener` call your code makes.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
In the listener, find the button: `const button = event.target.closest('[data-action]')`. It works whether the target is the button or something inside it.
---
If there's no button, return. Otherwise read `button.dataset.action` and `button.dataset.id`.
---
Build each `<li>` and button with `document.createElement`, set `dataset` and `textContent`, and `append` them. Delete: `button.closest('li').remove()`.
```

```challenge javascript
function createTaskList(container) {
  const completedIds = []
  const deletedIds = []

  // one click listener on container goes here

  return {
    addTask(id, text) {
      // build the <li> with its two buttons
    },
    getCompletedIds: () => [...completedIds],
    getDeletedIds: () => [...deletedIds],
  }
}
```

```test
document.body.innerHTML = '<ul id="tasks"></ul>'
const container = document.querySelector('#tasks')
let listenerCount = 0
const realAdd = EventTarget.prototype.addEventListener
EventTarget.prototype.addEventListener = function (...args) { listenerCount++; return realAdd.apply(this, args) }
const list = createTaskList(container)
list.addTask('t1', 'Buy milk'); list.addTask('t2', 'Read book'); list.addTask('t3', '<img src=x>')
EventTarget.prototype.addEventListener = realAdd
const button = (action, id) => container.querySelector(`[data-action="${action}"][data-id="${id}"]`)
button('complete', 't1').click(); button('delete', 't2').click(); container.querySelector('[data-task-id="t3"]').click()
assert listenerCount === 1 && container.querySelectorAll('li').length === 2
assert list.getCompletedIds().join() === 't1' && list.getDeletedIds().join() === 't2' && container.querySelector('[data-task-id="t2"]') === null
assert container.querySelector('img') === null && /<img src=x>/.test(container.querySelector('[data-task-id="t3"]').textContent)
list.addTask('t4', 'Added later')
const icon = document.createElement('b'); button('complete', 't4').append(icon); icon.click()
assert list.getCompletedIds().join() === 't1,t4' && list.getDeletedIds().length === 1
```

```solution
function createTaskList(container) {
  const completedIds = []
  const deletedIds = []

  container.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]')
    if (!button || !container.contains(button)) return
    const { action, id } = button.dataset
    if (action === 'complete') completedIds.push(id)
    if (action === 'delete') {
      deletedIds.push(id)
      button.closest('li').remove()
    }
  })

  function makeButton(action, id, label) {
    const button = document.createElement('button')
    button.dataset.action = action
    button.dataset.id = id
    button.textContent = label
    return button
  }

  return {
    addTask(id, text) {
      const item = document.createElement('li')
      item.dataset.taskId = id
      item.append(text + ' ', makeButton('complete', id, 'Complete'), makeButton('delete', id, 'Delete'))
      container.appendChild(item)
    },
    getCompletedIds: () => [...completedIds],
    getDeletedIds: () => [...deletedIds],
  }
}
```

## Challenge: outside_click

Menus and pop-ups close when you click anywhere outside them. Write `onOutsideClick(element, callback)`: it calls `callback(event)` for every click on the page that is **not** on `element` or anything inside it, and returns a `stop()` function that removes the listener.

Two traps the tests check:

- A click on a child of `element` is inside. Comparing `event.target === element` gets that wrong.
- Some other code on the page calls `event.stopPropagation()` in its own click handler. A listener that waits for the click to bubble up to `document` never hears it. Listen in the **capture** phase, which runs on the way down, before any handler on the target.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`element.contains(event.target)` is true for the element itself and everything inside it.
---
Register on `document` with capture: `document.addEventListener('click', handleClick, true)`.
---
`removeEventListener` needs the same function **and** the same capture flag: `document.removeEventListener('click', handleClick, true)`.
```

```challenge javascript
function onOutsideClick(element, callback) {
  // call callback(event) for clicks outside element; return a stop function
}
```

```test
document.body.innerHTML = '<div id="menu"><button id="inside">Item</button></div><p id="outside">Page</p><p id="quiet">Quiet</p>'
document.querySelector('#quiet').addEventListener('click', (event) => event.stopPropagation())
const calls = []
const stop = onOutsideClick(document.querySelector('#menu'), (event) => calls.push(event.target.id))
document.querySelector('#inside').click(); document.querySelector('#menu').click()
assert calls.length === 0
document.querySelector('#outside').click()
assert calls.join() === 'outside'
document.querySelector('#quiet').click()
assert calls.join() === 'outside,quiet'
stop()
document.querySelector('#outside').click(); document.querySelector('#quiet').click()
assert calls.length === 2 && typeof stop === 'function'
```

```solution
function onOutsideClick(element, callback) {
  function handleClick(event) {
    if (!element.contains(event.target)) callback(event)
  }

  document.addEventListener('click', handleClick, true)
  return () => document.removeEventListener('click', handleClick, true)
}
```
