---
series: frontend-engineering
level: 2
title: Accessibility and Inclusive Design
lang: javascript
---

# Accessibility and Inclusive Design

Accessibility (a11y) is not a feature you add at the end. It is a property of your code from the beginning. An inaccessible interface excludes users who navigate by keyboard, use screen readers, have low vision, or have motor impairments. In many countries, digital accessibility is also a legal requirement.

More practically: accessible code is better code. Semantic HTML is more readable to humans and machines. Keyboard navigation is required by power users (not just screen readers). Good focus management makes apps usable with any input device. By the end of this lesson you will be able to write accessible HTML and JavaScript patterns that work for all users.

## Semantic HTML: the foundation

The first step in accessibility is using the right HTML element for the job. Semantic elements communicate meaning to assistive technology without JavaScript.

```html
<!-- BAD: div soup — no semantic meaning -->
<div class="nav">
  <div class="nav-item" onclick="navigate('/')">Home</div>
  <div class="nav-item" onclick="navigate('/about')">About</div>
</div>

<!-- GOOD: semantic HTML -->
<nav>
  <a href="/">Home</a>
  <a href="/about">About</a>
</nav>
```

```html
<!-- BAD: div as button — not keyboard accessible, no screen reader role -->
<div class="btn" onclick="handleClick()">Submit</div>

<!-- GOOD: real button — keyboard accessible (Enter/Space), correct role -->
<button type="button" onclick="handleClick()">Submit</button>
```

```text
SEMANTIC ELEMENT GUIDE:
  Navigation:     <nav>
  Page sections:  <main>, <header>, <footer>, <aside>, <article>, <section>
  Headings:       <h1>–<h6> (use in order, don't skip levels)
  Lists:          <ul>/<ol> + <li>
  Tables:         <table>, <thead>, <th scope="col/row">, <tbody>, <td>
  Forms:          <form>, <label for="id">, <input id="id">, <fieldset>, <legend>
  Buttons:        <button type="button"> for actions, <a href="..."> for navigation
  Interactive:    <details>/<summary> for toggleable content
                  <dialog> for modals

WHY IT MATTERS:
  A screen reader reads out element roles. "nav" becomes "navigation landmark".
  "button" gets announced as "button" — the user knows they can press it.
  A <div onclick> gets announced as nothing — the user cannot discover it.
```

## ARIA: filling gaps when HTML is insufficient

When you must build interactive components that have no native HTML equivalent (tabs, date pickers, comboboxes), ARIA (Accessible Rich Internet Applications) attributes communicate the role and state to assistive technology.

```html
<!-- ARIA roles for custom components: -->

<!-- Tab panel pattern -->
<div role="tablist" aria-label="Account Settings">
  <button role="tab" aria-selected="true"  aria-controls="panel-profile" id="tab-profile">Profile</button>
  <button role="tab" aria-selected="false" aria-controls="panel-security" id="tab-security">Security</button>
</div>
<div role="tabpanel" id="panel-profile"  aria-labelledby="tab-profile">
  Profile settings content...
</div>
<div role="tabpanel" id="panel-security" aria-labelledby="tab-security" hidden>
  Security settings content...
</div>
```

```javascript
// Managing ARIA states in JavaScript
function selectTab(selectedId) {
  const tabs = document.querySelectorAll('[role="tab"]')
  const panels = document.querySelectorAll('[role="tabpanel"]')

  tabs.forEach(tab => {
    const isSelected = tab.id === selectedId
    tab.setAttribute('aria-selected', isSelected)
    tab.tabIndex = isSelected ? 0 : -1   // roving tabindex pattern
  })

  panels.forEach(panel => {
    const isActive = panel.getAttribute('aria-labelledby') === selectedId
    panel.hidden = !isActive
  })
}
```

**What this shows:**

```text
KEY ARIA ATTRIBUTES:
  role:             what kind of element this is ('button', 'dialog', 'tab', 'tabpanel', etc.)
  aria-label:       accessible name when there's no visible label
  aria-labelledby:  references another element's text as this element's name
  aria-describedby: additional descriptive text (beyond the label)
  aria-expanded:    is a disclosure (accordion, dropdown) open or closed?
  aria-selected:    is a tab/listitem selected?
  aria-disabled:    is the element disabled (but still in tab order, unlike HTML disabled)?
  aria-live:        announce dynamic content updates to screen readers
                    ('polite': wait for quiet; 'assertive': interrupt now)
  aria-hidden:      hide from assistive technology (decorative icons, duplicate content)

FIRST RULE OF ARIA:
  Don't use ARIA. Use native HTML elements with built-in semantics.
  ARIA is for when native HTML cannot express the pattern.
  A <button> is always better than a <div role="button">.
```

**CS lens:** ARIA is a **metadata layer** on top of HTML — it communicates the semantic model of the UI to the accessibility tree (the structured representation that screen readers consume). The browser builds two trees from HTML: the DOM (for visual rendering) and the accessibility tree (for screen readers). ARIA attributes modify the accessibility tree without changing the DOM. Understanding that these are two separate trees explains why `aria-hidden="true"` can hide something from screen readers while keeping it visible on screen.

```check
What is the first rule of ARIA?
- [x] If a native HTML element already does the job, use it instead of adding ARIA to a generic one :: A `<button>` is focusable, works with Enter and Space and is announced as a button, all for free.
- [ ] Add `role` to every element :: Redundant roles add noise; wrong ones break things.
- [ ] ARIA makes elements keyboard-accessible :: ARIA only changes what assistive technology announces; it adds no behaviour.
```

```check
What's wrong with `<div onclick="save()">Save</div>`?
- [ ] Nothing, if it looks like a button :: Looks aren't the problem.
- [x] It can't be reached with Tab, doesn't respond to Enter or Space, and isn't announced as a button :: Keyboard and screen-reader users can't use it.
- [ ] `onclick` doesn't work on a div :: It works with a mouse; that's the trap.
```

## Keyboard navigation

Every interactive element must be reachable and operable by keyboard.

```javascript
// KEYBOARD NAVIGATION REQUIREMENTS:
// → All interactive elements must be reachable via Tab
// → Tab order must be logical (left to right, top to bottom)
// → Custom components must handle arrow keys for navigation within them
// → Escape closes modals, dropdowns, tooltips
// → Enter/Space activates buttons and checkboxes

// FOCUS MANAGEMENT: when a modal opens, focus moves into it
function openModal(modal) {
  modal.removeAttribute('hidden')
  // Move focus to the first focusable element in the modal:
  const firstFocusable = modal.querySelector(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
  )
  firstFocusable?.focus()
}

// FOCUS TRAP: while modal is open, tab stays inside it
function trapFocus(modal) {
  const focusable = modal.querySelectorAll(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
  )
  const first = focusable[0]
  const last = focusable[focusable.length - 1]

  modal.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return
    if (e.shiftKey) {
      if (document.activeElement === first) { e.preventDefault(); last.focus() }
    } else {
      if (document.activeElement === last)  { e.preventDefault(); first.focus() }
    }
  })
}

// FOCUS RETURN: when modal closes, return focus to the element that opened it
function closeModal(modal, opener) {
  modal.setAttribute('hidden', '')
  opener?.focus()   // return focus to what opened the modal
}
```

## Accessible form patterns

```html
<!-- EVERY INPUT NEEDS A LABEL: -->
<label for="email">Email address</label>
<input type="email" id="email" required autocomplete="email"
       aria-describedby="email-error">
<span id="email-error" role="alert" aria-live="polite"></span>

<!-- When validation fails: -->
<script>
  function showError(inputId, message) {
    const input = document.getElementById(inputId)
    const error = document.getElementById(inputId + '-error')
    error.textContent = message
    input.setAttribute('aria-invalid', 'true')
    // role="alert" + aria-live="polite": screen reader announces the error
  }

  function clearError(inputId) {
    const input = document.getElementById(inputId)
    const error = document.getElementById(inputId + '-error')
    error.textContent = ''
    input.removeAttribute('aria-invalid')
  }
</script>
```

**SE lens:** Accessible form validation is a good example of the layered approach to accessibility: the label provides the semantic name, the `required` attribute provides the native HTML constraint, `aria-describedby` links the error element to the input, `aria-live="polite"` announces the error to screen readers, and `aria-invalid` communicates the error state. Each layer works even if the others fail. This defence-in-depth approach is why well-built accessible interfaces work across a wide range of assistive technologies and browser combinations.

**Common mistakes:**
- Using `placeholder` as a substitute for `<label>` — placeholders disappear when the user types, making the field's purpose unclear. They have low contrast by default. Always use `<label for="...">`.
- Making custom interactive elements keyboard-inaccessible — a click handler on a `<div>` does not respond to Enter or Space. If you must use a `<div>`, add `role="button"`, `tabindex="0"`, and a keydown handler for Enter/Space.
- Forgetting `aria-live` for dynamic content — if an async action updates a section of the page (search results appear, error message shows), screen reader users won't know unless you announce the change. `aria-live="polite"` on the container announces changes automatically.

**Debug tip:** Test keyboard accessibility by unplugging the mouse. Can you reach every interactive element with Tab? Can you activate every button with Enter or Space? Can you close every modal with Escape? If not, fix those interactions. Also: install the axe DevTools browser extension — it automatically detects ARIA errors, missing labels, colour contrast violations, and other common a11y issues without requiring a screen reader.

## Challenge: accessible_tabs

Build a real, keyboard-accessible tab widget: `createTabs(container, tabs)`, where `tabs` is `[{ id, label, content }]`. Into `container` it renders:

- a `<div role="tablist">` holding one `<button type="button" role="tab">` per tab, with `id="tab-<id>"` and `aria-controls="panel-<id>"`;
- one `<div role="tabpanel">` per tab, with `id="panel-<id>"`, `aria-labelledby="tab-<id>"` and `tabindex="0"`, its text from `content` via `textContent`.

The selected tab has `aria-selected="true"` and `tabindex="0"`; the others `aria-selected="false"` and `tabindex="-1"` (a "roving tabindex": Tab reaches the tab list once, arrows move inside it). Only the selected panel is visible; the others have the `hidden` attribute. The first tab starts selected.

Clicking a tab selects it. On a focused tab, `ArrowRight` and `ArrowLeft` select the next or previous tab (wrapping around) and move focus to it; `Home` and `End` go to the first and last. Return `{ select(id), selected() }`; `select` ignores unknown ids.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Build buttons and panels with `document.createElement`, setting `role` and the `aria-*` attributes with `setAttribute`. Keep them in two arrays in the same order.
---
One `select(index, moveFocus)` function updates every button (`aria-selected`, `tabIndex`) and panel (`hidden`), then calls `buttons[index].focus()` when asked.
---
Listen for `keydown` once on the tablist: map `ArrowRight` to `current + 1`, `ArrowLeft` to `current - 1`, `Home` to 0, `End` to the last, wrap with `(index + n) % n`, and `preventDefault()` so the page doesn't scroll.
```

```challenge javascript
function createTabs(container, tabs) {
  // render the tablist and panels; click and keyboard select
}
```

```test
document.body.innerHTML = '<section id="tabs"></section>'
const root = document.querySelector('#tabs')
const api = createTabs(root, [{ id: 'specs', label: 'Specs', content: 'Weight: 2 kg' }, { id: 'reviews', label: 'Reviews', content: '<b>5 stars</b>' }, { id: 'faq', label: 'FAQ', content: 'Ask us' }])
const tabEls = [...root.querySelectorAll('[role="tab"]')]
const panelEls = [...root.querySelectorAll('[role="tabpanel"]')]
const key = (el, k) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }))
assert root.querySelector('[role="tablist"]').contains(tabEls[0]) && tabEls.length === 3 && tabEls.every((t) => t.tagName === 'BUTTON') && panelEls.length === 3
assert tabEls[0].getAttribute('aria-selected') === 'true' && tabEls[1].getAttribute('aria-selected') === 'false' && tabEls[0].tabIndex === 0 && tabEls[1].tabIndex === -1 && !panelEls[0].hidden && panelEls[1].hidden
assert tabEls[1].getAttribute('aria-controls') === panelEls[1].id && panelEls[1].getAttribute('aria-labelledby') === tabEls[1].id && panelEls[1].id === 'panel-reviews' && root.querySelector('b') === null
tabEls[1].click(); api.select('nope')
assert api.selected() === 'reviews' && !panelEls[1].hidden && panelEls[0].hidden && tabEls[1].tabIndex === 0 && tabEls[0].tabIndex === -1
key(tabEls[1], 'ArrowRight'); key(tabEls[2], 'ArrowRight')
assert api.selected() === 'specs' && document.activeElement === tabEls[0] && tabEls[0].getAttribute('aria-selected') === 'true'
key(tabEls[0], 'End'); const atEnd = api.selected(); key(tabEls[2], 'Home'); key(tabEls[0], 'ArrowLeft')
assert atEnd === 'faq' && api.selected() === 'faq' && document.activeElement === tabEls[2]
```

```solution
function createTabs(container, tabs) {
  const tablist = document.createElement('div')
  tablist.setAttribute('role', 'tablist')
  const buttons = []
  const panels = []

  for (const tab of tabs) {
    const button = document.createElement('button')
    button.type = 'button'
    button.id = `tab-${tab.id}`
    button.setAttribute('role', 'tab')
    button.setAttribute('aria-controls', `panel-${tab.id}`)
    button.textContent = tab.label

    const panel = document.createElement('div')
    panel.id = `panel-${tab.id}`
    panel.setAttribute('role', 'tabpanel')
    panel.setAttribute('aria-labelledby', button.id)
    panel.tabIndex = 0
    panel.textContent = tab.content

    buttons.push(button)
    panels.push(panel)
  }
  tablist.append(...buttons)
  container.replaceChildren(tablist, ...panels)

  let current = 0
  function select(index, moveFocus = false) {
    current = (index + tabs.length) % tabs.length
    buttons.forEach((button, i) => {
      const isSelected = i === current
      button.setAttribute('aria-selected', String(isSelected))
      button.tabIndex = isSelected ? 0 : -1
      panels[i].hidden = !isSelected
    })
    if (moveFocus) buttons[current].focus()
  }

  tablist.addEventListener('click', (event) => {
    const index = buttons.indexOf(event.target.closest('[role="tab"]'))
    if (index !== -1) select(index)
  })
  tablist.addEventListener('keydown', (event) => {
    const moves = { ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: tabs.length - 1 }
    if (!Object.hasOwn(moves, event.key)) return
    event.preventDefault()
    select(moves[event.key], true)
  })

  select(0)
  return {
    select(id) {
      const index = tabs.findIndex((tab) => tab.id === id)
      if (index !== -1) select(index)
    },
    selected: () => tabs[current].id,
  }
}
```

## Challenge: accessible_form_errors

Write `validateForm(form)`: it checks every `<input data-label="...">` in the form, shows errors in a way screen readers announce, and returns the messages in order.

The rules, using the input's `data-label` as the name:

- `required` and empty (after trimming): `'Name is required'`.
- `type="email"` and not empty and not like `a@b.c`: `'Email must be an email address'`.
- a `minlength` attribute and not empty and shorter: `'Password must be at least 8 characters'`.

For an invalid input: put the message in a `<p id="<input id>-error">` right after the input (create it once, reuse it), set `aria-invalid="true"`, and **add** the error's id to `aria-describedby` without removing ids already there (a hint, say). For a valid input: remove its error element, `aria-invalid`, and only its own id from `aria-describedby` (remove the attribute if nothing is left). Finally, move focus to the first invalid input.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
One function returns the message for an input or `null`; check `input.required`, `input.type`, and `Number(input.getAttribute('minlength'))`. Email: `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`.
---
Treat `aria-describedby` as a list of words: split on spaces, drop your error id, push it back if the input is invalid, and join or remove.
---
Create the error with `input.after(error)`; find it next time with `document.getElementById(input.id + '-error')`.
```

```challenge javascript
function validateForm(form) {
  // validate each input[data-label], show accessible errors, focus the first invalid one
}
```

```test
document.body.innerHTML = '<form id="signup"><label for="name">Name</label><input id="name" data-label="Name" required><label for="email">Email</label><input id="email" type="email" data-label="Email" required aria-describedby="email-hint"><p id="email-hint">We never share it.</p><label for="password">Password</label><input id="password" type="password" data-label="Password" minlength="8"></form>'
const form = document.querySelector('#signup')
const [nameInput, emailInput, passwordInput] = ['name', 'email', 'password'].map((id) => document.getElementById(id))
emailInput.value = 'ada@'; passwordInput.value = 'short'
const messages = validateForm(form)
assert messages.join(' | ') === 'Name is required | Email must be an email address | Password must be at least 8 characters'
assert nameInput.getAttribute('aria-invalid') === 'true' && document.getElementById('name-error').textContent === 'Name is required' && nameInput.nextElementSibling.id === 'name-error'
assert emailInput.getAttribute('aria-describedby') === 'email-hint email-error' && document.activeElement === nameInput
nameInput.value = 'Ada'; emailInput.value = 'ada@example.com'; passwordInput.value = ''
assert validateForm(form).length === 0 && document.getElementById('name-error') === null && !nameInput.hasAttribute('aria-invalid')
assert emailInput.getAttribute('aria-describedby') === 'email-hint' && !passwordInput.hasAttribute('aria-describedby') && document.getElementById('email-hint') !== null
emailInput.value = 'nope'; validateForm(form); validateForm(form)
assert form.querySelectorAll('#email-error').length === 1 && document.activeElement === emailInput && emailInput.getAttribute('aria-describedby') === 'email-hint email-error'
```

```solution
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function messageFor(input) {
  const label = input.dataset.label
  const value = input.value.trim()
  if (input.required && value === '') return `${label} is required`
  if (value !== '' && input.type === 'email' && !EMAIL_PATTERN.test(value)) return `${label} must be an email address`
  const minimum = Number(input.getAttribute('minlength'))
  if (value !== '' && minimum && value.length < minimum) return `${label} must be at least ${minimum} characters`
  return null
}

function setDescribedBy(input, id, present) {
  const ids = (input.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((word) => word && word !== id)
  if (present) ids.push(id)
  if (ids.length > 0) input.setAttribute('aria-describedby', ids.join(' '))
  else input.removeAttribute('aria-describedby')
}

function validateForm(form) {
  const messages = []
  let firstInvalid = null

  for (const input of form.querySelectorAll('input[data-label]')) {
    const message = messageFor(input)
    const errorId = `${input.id}-error`
    let error = document.getElementById(errorId)
    if (message) {
      if (!error) {
        error = document.createElement('p')
        error.id = errorId
        input.after(error)
      }
      error.textContent = message
      input.setAttribute('aria-invalid', 'true')
      messages.push(message)
      firstInvalid ??= input
    } else {
      error?.remove()
      input.removeAttribute('aria-invalid')
    }
    setDescribedBy(input, errorId, Boolean(message))
  }

  firstInvalid?.focus()
  return messages
}
```
