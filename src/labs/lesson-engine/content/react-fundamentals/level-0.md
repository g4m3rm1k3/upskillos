---
series: react-fundamentals
level: 0
title: What React Is and Why It Exists
lang: jsx
---

# What React Is and Why It Exists

Every interactive page has the same chore: when the data changes, the screen has to change to match. With plain JavaScript you write that by hand. Find the element, change its text, add a row, remove a row, and remember every place that shows the same data. React's idea is to stop writing those updates. You describe **what the screen should look like for the current data**, and React works out what to change.

This course uses real React 18. Every example below runs: edit it and the preview updates. Challenges are graded by rendering your components and checking what appears on the page.

## The Problem: Keeping the Page in Sync by Hand

Here is a counter and a list written the old way. Click the buttons in the preview, then read the code.

```html
<p id="count">Clicked 0 times</p>
<button id="add">Click</button>
<ul id="log"></ul>
```

```javascript
let clicks = 0
document.querySelector('#add').addEventListener('click', () => {
  clicks++
  // Every place that shows `clicks` must be updated by hand:
  document.querySelector('#count').textContent = `Clicked ${clicks} times`
  const li = document.createElement('li')
  li.textContent = `Click number ${clicks}`
  document.querySelector('#log').appendChild(li)
})
```

**Walkthrough:**

- The data is one number, `clicks`. The page shows it in two places, and the click handler has to update both, step by step.
- That is fine for one button. In a real app, the same data appears in many places, changes for many reasons (clicks, server replies, timers), and every handler must remember every place. Forget one, and the page shows something the data doesn't say.
- The page has become a second copy of the data, and the code spends its effort keeping the two copies in step.

## React's Answer: The UI Is a Function of the Data

```jsx
import { createRoot } from 'react-dom/client'

function ClickReport({ clicks }) {
  const items = []
  for (let i = 1; i <= clicks; i++) items.push(<li key={i}>Click number {i}</li>)
  return (
    <div>
      <p>Clicked {clicks} times</p>
      <ul>{items}</ul>
    </div>
  )
}

createRoot(document.getElementById('root')).render(<ClickReport clicks={3} />)
```

```output
Clicked 3 times
Click number 1
Click number 2
Click number 3
```

**Walkthrough:**

- `ClickReport` is a **component**: a function that takes data and returns a description of the screen. It never touches the page. It just says "for 3 clicks, the page looks like this".
- The HTML-like syntax is **JSX**. It is JavaScript: `<p>Clicked {clicks} times</p>` compiles to a function call that builds a description of a `<p>`. Anything inside `{ }` is a JavaScript expression.
- `createRoot(...).render(<ClickReport clicks={3} />)` asks React to make the page match that description. Change `3` to `5` in the editor and watch: you only changed the data.
- When the data changes, React calls the component again, compares the new description with the previous one, and makes only the changes needed on the real page. That comparison is what people mean by the **virtual DOM**. You never write "add one `<li>`": React works it out.

```check
In React, what does a component function return?
- [ ] A reference to an element on the page that it has updated :: Components don't touch the page. That is React's job, done after the component returns.
- [x] A description of what that part of the screen should look like for its current inputs :: React compares that description with the previous one and changes only what differs on the real page.
- [ ] An HTML string that React pastes into the page :: JSX builds objects, not strings, so React can compare them and update in place, and text inside them is escaped.
```

## Components and Props

Components are combined like HTML tags. The values written as attributes become the component's **props**: one object, usually unpacked straight away in the parameter list.

```jsx
function Avatar({ name, size = 40 }) {
  const initials = name.split(' ').map(part => part[0]).join('')
  return <span className="avatar" style={{ fontSize: size / 2 }}>{initials}</span>
}

function UserRow({ user }) {
  return (
    <li>
      <Avatar name={user.name} /> {user.name}
      {user.admin && <strong> (admin)</strong>}
    </li>
  )
}

export default function App() {
  const users = [
    { id: 7, name: 'Ada Lovelace', admin: true },
    { id: 9, name: 'Alan Turing', admin: false },
  ]
  return <ul>{users.map(u => <UserRow key={u.id} user={u} />)}</ul>
}
```

```output
AL Ada Lovelace (admin)
AT Alan Turing
```

**Walkthrough:**

- A component's name must start with a **capital letter**. `<Avatar />` means "call my component"; `<avatar />` would mean an HTML tag called `avatar`.
- `{ name, size = 40 }` unpacks the props object and gives `size` a default. Props are read-only: a component never changes its own props.
- `{user.admin && <strong> (admin)</strong>}` shows the `<strong>` only when `user.admin` is true. `false`, `null` and `undefined` render nothing.
- `users.map(u => <UserRow key={u.id} user={u} />)` turns an array of data into an array of elements. Each element of a list needs a **`key`** that is unique among its siblings and stays with its item, here the user's id. React uses the key to tell which item is which when the list changes. Without keys, React warns in the console.
- In JSX, `class` is written `className`, and `style` takes an object, `{{ fontSize: 20 }}`: the outer braces mean "JavaScript here", the inner ones are the object.

## JSX Rules That Trip People Up

Predict exactly what this page shows. One line is a famous React surprise.

```jsx
function Inbox({ messages }) {
  return (
    <>
      <h3>Inbox</h3>
      {messages.length && <p>You have {messages.length} messages</p>}
      {messages.length > 0 ? <p>Newest: {messages[0]}</p> : <p>Nothing new</p>}
    </>
  )
}

export default function App() {
  return <Inbox messages={[]} />
}
```

```output
Inbox
0
Nothing new
```

**Walkthrough:**

- A component returns **one** element. `<>...</>` is a **fragment**: it groups siblings without adding a wrapper `<div>` to the page.
- `messages.length && <p>...</p>` with an empty array is `0 && ...`, which is `0`. React renders the number `0`, because only `false`, `null` and `undefined` render as nothing. That's why a stray "0" appears on the page. Write `messages.length > 0 && ...` so the left side is a real boolean.
- `condition ? a : b` picks one of two elements, the usual way to show one thing or another.
- Text inside `{ }` is escaped. If a message contained `<script>`, it would show as text, not run. That protection is one reason React builds objects instead of strings.

```check
Which of these renders nothing at all when `count` is `0`?
- [ ] `{count && <Badge />}` :: `0 && x` is `0`, and React renders the number 0.
- [x] `{count > 0 && <Badge />}` :: `count > 0` is `false`, and `false` renders nothing.
- [ ] `{count || <Badge />}` :: `0 || x` is the `<Badge />`, so the badge renders: the opposite of what's wanted.
```

## Challenge: jsxConceptCheck

Write `ProfileCard({ name, role, skills })`, which renders:

- an `<h2>` with the name;
- a `<p className="role">` with the role, or `Role not set` if `role` is missing or empty;
- if `skills` has items, a `<ul>` with one `<li>` per skill, in order, each with a proper `key`;
- if `skills` is empty or missing, a `<p className="empty">No skills listed</p>` instead of the list.

Everything goes inside one `<article className="profile">`. The tests render your card with different props and read the page, including React's console warnings.

```hint
`function ProfileCard({ name, role, skills = [] })` gives `skills` a default, so a missing prop works like an empty array.
---
`{role || 'Role not set'}` covers both a missing and an empty role. For the list: `{skills.length > 0 ? <ul>...</ul> : <p className="empty">No skills listed</p>}`.
---
`skills.map(s => <li key={s}>{s}</li>)`. A skill name is unique within one card, so it works as the key.
```

```challenge
function ProfileCard({ name, role, skills }) {
  return <article className="profile">TODO</article>
}
```

```test
const warnings = []
console.error = (...args) => warnings.push(args.join(' '))
const a = render(<ProfileCard name="Grace Hopper" role="Admiral" skills={['COBOL', 'Compilers', 'Debugging']} />)
assert textOf(a.querySelector('article.profile h2')) === 'Grace Hopper' && textOf(a.querySelector('p.role')) === 'Admiral'
assert [...a.querySelectorAll('ul li')].map(li => li.textContent).join('|') === 'COBOL|Compilers|Debugging' && a.querySelector('p.empty') === null
assert !warnings.some(w => /unique "key"/.test(w))
const b = render(<ProfileCard name="New Hire" role="" skills={[]} />)
assert textOf(b.querySelector('p.role')) === 'Role not set' && textOf(b.querySelector('p.empty')) === 'No skills listed' && b.querySelector('ul') === null
const c = render(<ProfileCard name="Solo" />)
assert textOf(c) === 'Solo Role not set No skills listed' && c.querySelectorAll('article').length === 1
```

```solution
function ProfileCard({ name, role, skills = [] }) {
  return (
    <article className="profile">
      <h2>{name}</h2>
      <p className="role">{role || 'Role not set'}</p>
      {skills.length > 0 ? (
        <ul>
          {skills.map(s => <li key={s}>{s}</li>)}
        </ul>
      ) : (
        <p className="empty">No skills listed</p>
      )}
    </article>
  )
}
```

## Challenge: price_tag

Write `PriceTag({ price, salePrice })`. Prices are numbers of dollars. Show them with two decimals and a dollar sign, such as `$12.50`; `price.toFixed(2)` gives the digits.

- With no sale (no `salePrice`, or a `salePrice` that is not lower than `price`): render `<span className="price">$12.50</span>`.
- On sale: render the old price in `<s className="was">`, the new one in `<span className="price sale">`, and a badge `<em className="badge">-25%</em>` with the discount rounded to a whole percent.

Wrap it all in one `<span className="price-tag">`.

```hint
`const fmt = n => '$' + n.toFixed(2)`. The sale test is `salePrice != null && salePrice < price`, which also handles a missing `salePrice`.
---
The discount is `Math.round((1 - salePrice / price) * 100)`.
---
Two classes in one `className`: `className="price sale"`.
```

```challenge
function PriceTag({ price, salePrice }) {
  return <span className="price-tag">TODO</span>
}
```

```test
const a = render(<PriceTag price={12.5} />)
assert a.querySelector('.price-tag .price').textContent === '$12.50' && a.querySelector('s') === null && a.querySelector('.badge') === null
const b = render(<PriceTag price={40} salePrice={30} />)
assert b.querySelector('s.was').textContent === '$40.00' && b.querySelector('.price.sale').textContent === '$30.00' && b.querySelector('em.badge').textContent === '-25%'
const c = render(<PriceTag price={9.99} salePrice={6.66} />)
assert c.querySelector('.badge').textContent === '-33%' && c.querySelector('.sale').textContent === '$6.66' && render(<PriceTag price={3} salePrice={1} />).querySelector('.badge').textContent === '-67%'
const d = render(<PriceTag price={10} salePrice={12} />)
assert d.querySelector('.sale') === null && d.querySelector('s') === null && d.querySelector('.price').textContent === '$10.00'
assert render(<PriceTag price={5} salePrice={0} />).querySelector('.badge').textContent === '-100%' && render(<PriceTag price={3} salePrice={3} />).querySelectorAll('span').length === 2
```

```solution
function PriceTag({ price, salePrice }) {
  const fmt = n => '$' + n.toFixed(2)
  const onSale = salePrice != null && salePrice < price
  if (!onSale) {
    return (
      <span className="price-tag">
        <span className="price">{fmt(price)}</span>
      </span>
    )
  }
  const off = Math.round((1 - salePrice / price) * 100)
  return (
    <span className="price-tag">
      <s className="was">{fmt(price)}</s> <span className="price sale">{fmt(salePrice)}</span> <em className="badge">-{off}%</em>
    </span>
  )
}
```

## Challenge: todo_summary

Write `TodoSummary({ todos })`, where each todo is `{ id, text, done }`:

- an `<h3>` saying `3 of 5 left` (the number not done, then the total);
- a `<ul>` with one `<li>` per todo, in order, keyed by `id`. A done todo's `<li>` has `className="done"`; others have no class;
- with no todos, the heading says `Nothing to do` and there is no `<ul>`;
- when every todo is done, the heading says `All done!`.

```hint
`const left = todos.filter(t => !t.done).length`. Pick the heading with an if/else chain before the `return`.
---
`<li key={t.id} className={t.done ? 'done' : undefined}>`. Passing `undefined` leaves the attribute off entirely, whereas `''` would leave an empty `class=""`.
---
Return early for the empty case: `if (todos.length === 0) return <section><h3>Nothing to do</h3></section>`.
```

```challenge
function TodoSummary({ todos }) {
  return <section>TODO</section>
}
```

```test
const warnings = []
console.error = (...args) => warnings.push(args.join(' '))
const todos = [{ id: 1, text: 'Write', done: true }, { id: 2, text: 'Test', done: false }, { id: 3, text: 'Ship', done: false }]
const a = render(<TodoSummary todos={todos} />)
assert textOf(a.querySelector('h3')) === '2 of 3 left' && [...a.querySelectorAll('li')].map(li => li.textContent).join(',') === 'Write,Test,Ship'
assert a.querySelectorAll('li.done').length === 1 && a.querySelector('li.done').textContent === 'Write' && !a.querySelectorAll('li')[1].hasAttribute('class')
assert !warnings.some(w => /unique "key"/.test(w))
const b = render(<TodoSummary todos={[]} />)
assert textOf(b.querySelector('h3')) === 'Nothing to do' && b.querySelector('ul') === null
const c = render(<TodoSummary todos={[{ id: 'x', text: 'Only', done: true }]} />)
assert textOf(c.querySelector('h3')) === 'All done!' && c.querySelectorAll('li.done').length === 1
```

```solution
function TodoSummary({ todos }) {
  if (todos.length === 0) {
    return (
      <section>
        <h3>Nothing to do</h3>
      </section>
    )
  }
  const left = todos.filter(t => !t.done).length
  const heading = left === 0 ? 'All done!' : `${left} of ${todos.length} left`
  return (
    <section>
      <h3>{heading}</h3>
      <ul>
        {todos.map(t => (
          <li key={t.id} className={t.done ? 'done' : undefined}>{t.text}</li>
        ))}
      </ul>
    </section>
  )
}
```
