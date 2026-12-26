// Lessons 05–09: state, events, controlled inputs, conditional rendering and lifting state up.
import { numberAfter, oneOpenAtATime } from './shared.js'

/** The colour of the preview and everything else that isn't a button, as one string. */
const backgrounds = t => t.all('#root *').filter(element => !element.closest('button')).map(element => t.style(element, 'background-color')).join()
const elements = t => new Set(t.all('#root *'))

export default {
  '05 ch-toggle': {
    checks: [
      ['It starts at OFF, and a click makes it ON with a green background', async t => {
        const button = t.button()
        t.ok(/\bOFF\b/.test(t.text()) && t.colour(button, 'background-color') !== 'green', 'At the start the page should say OFF, and the button should not be green.')
        await t.click(button)
        t.ok(/\bON\b/.test(t.text()), `After a click the page says “${t.text()}”.`)
        t.ok(t.colour(t.button(), 'background-color') === 'green', `The button's background is ${t.colour(t.button(), 'background-color')}, not green.`)
      }],
      ['A second click turns it back', async t => {
        await t.click(t.button())
        await t.click(t.button())
        t.ok(/\bOFF\b/.test(t.text()) && !/\bON\b/.test(t.text()), `After two clicks the page says “${t.text()}”.`)
      }],
      ['The words beside the button change too', async t => {
        const words = () => t.text().replace(t.text(t.button()), '').trim()
        const before = words()
        await t.click(t.button())
        t.ok(before && words() !== before, 'Apart from the button, the page says the same in both states.')
      }],
    ],
    hint: '`setOn(prev => !prev)` flips it. Everything that depends on the state can then ask `on ? … : …`: the words, the button\'s label and its background.',
    answer: [['main', `{/* Show the current state as text */}
      {/* Button that toggles on/off */}
      {/* Style the button differently for each state */}`, `<p style={{ color: '#94a3b8' }}>{on ? 'The lights are lit.' : 'It is dark in here.'}</p>
      <button
        onClick={() => setOn(prev => !prev)}
        style={{ background: on ? '#10b981' : '#334155', color: 'white', border: 'none', padding: '12px 28px', borderRadius: '8px' }}
      >
        {on ? 'ON' : 'OFF'}
      </button>`]],
    why: 'There is one fact, `on`, and three things on the page are worked out from it. A click changes the fact, React draws the component again, and all three agree. You never tell the button to turn green.',
  },

  '05 ch-minmax-counter': {
    checks: [
      ['Up twice, then down three times: count −1, Min −1, Max 2', async t => {
        for (const label of ['+', '+', '−', '−', '−']) await t.click(t.button(label))
        t.ok(numberAfter(t, 'min') === -1, `Min should be -1 and shows ${numberAfter(t, 'min') ?? 'nothing'}.`)
        t.ok(numberAfter(t, 'max') === 2, `Max should be 2 and shows ${numberAfter(t, 'max') ?? 'nothing'}.`)
      }],
      ['Coming back up doesn\'t change the records', async t => {
        for (const label of ['−', '+', '+']) await t.click(t.button(label))
        t.ok(numberAfter(t, 'min') === -1 && numberAfter(t, 'max') === 1, `After one down and two up, Min should be -1 and Max 1. They show ${numberAfter(t, 'min') ?? 'nothing'} and ${numberAfter(t, 'max') ?? 'nothing'}.`)
      }],
    ],
    hint: 'Work the new number out first, in a variable: `count` itself still holds the old one until the next draw. Then `Math.max` of the old record and the new number is the new record.',
    answer: [
      ['main', '  // Add useState for min and max', '  const [min, setMin] = useState(0)\n  const [max, setMax] = useState(0)'],
      ['main', '    // Increment count, update max if needed', '    const next = count + 1\n    setCount(next)\n    setMax(Math.max(max, next))'],
      ['main', '    // Decrement count, update min if needed', '    const next = count - 1\n    setCount(next)\n    setMin(Math.min(min, next))'],
      ['main', '{/* Show min and max here */}', "<p style={{ color: '#94a3b8' }}>Min: {min} · Max: {max}</p>"],
    ],
    why: '`setCount(next)` doesn\'t change `count` in the function that is running: it asks for another draw. Comparing `next`, not `count`, is what keeps the record from being one click behind.',
  },

  '06 ch-color-picker': {
    checks: [
      ['There is a button for each of the four colours', t => t.ok(t.buttons().length === 4, `There are ${t.buttons().length} buttons.`)],
      ['A colour is already showing in the preview', t => {
        const shown = t.all('#root div').some(box => !box.closest('button') && !box.children.length && t.box(box).height >= 40 && !['none', 'grey', 'black'].includes(t.colour(box, 'background-color')))
        t.ok(shown, 'The preview box has no colour yet. Start the state at colors[0].')
      }],
      ['Each button gives the preview a different colour', async t => {
        const seen = new Set()
        for (const button of t.buttons()) {
          await t.click(button)
          t.settle()
          seen.add(backgrounds(t))
        }
        t.ok(seen.size === 4, `Clicking the buttons in turn gave ${seen.size} different preview(s), not 4.`)
      }],
    ],
    hint: 'State holds one colour. `map` over `colors` makes the buttons, and each one\'s `onClick` is a small function that remembers its own `color`: `() => setSelected(color)`.',
    answer: [
      ['main', '  // 1. Create state for the selected color (default to colors[0])', '  const [selected, setSelected] = useState(colors[0])'],
      ['main', "marginBottom: '20px' }}>\n      </div>", `marginBottom: '20px' }}>
        {colors.map(color => (
          <button key={color} aria-label={color} onClick={() => setSelected(color)} style={{ width: 48, height: 48, background: color, border: 'none', borderRadius: '8px' }} />
        ))}
      </div>`],
      ['main', "<div style={{ height: '80px', borderRadius: '8px' }}>", "<div style={{ height: '80px', borderRadius: '8px', background: selected }}>"],
    ],
    why: 'Each time round, `map` makes a new arrow function that holds that round\'s `color`, so four buttons share one line of code and still set four different values. `onClick={setSelected(color)}`, without the arrow, would call it while drawing instead of on the click.',
  },

  '06 ch-form-list': {
    checks: [
      ['Submitting adds the text below the form', async t => {
        await t.type(t.$('input'), 'Buy milk')
        await t.submit(t.$('form'))
        t.ok(t.doc.body && t.text().includes('Buy milk'), '“Buy milk” doesn\'t show. If the page reloaded, the form still does what the browser does by default.')
      }],
      ['The box is empty again afterwards', async t => {
        await t.type(t.$('input'), 'Buy milk')
        await t.submit(t.$('form'))
        t.ok(t.find('input')?.value === '', 'The text is still in the box.')
      }],
      ['A second item joins the first', async t => {
        for (const item of ['Buy milk', 'Call Ana']) {
          await t.type(t.$('input'), item)
          await t.submit(t.$('form'))
        }
        t.ok(t.text().includes('Buy milk') && t.text().includes('Call Ana'), `The page says “${t.text()}”.`)
      }],
    ],
    hint: 'To empty the box from code, the box has to take its text from state: give it `value` and `onChange`. The new list is a copy of the old one with one more thing at the end: `[...list, input]`.',
    answer: [
      ['main', `  // 1. State for the input value
  // 2. State for the list of items`, "  const [input, setInput] = useState('')\n  const [items, setItems] = useState([])"],
      ['main', '    // 3. Prevent default, add item to list, clear input', "    e.preventDefault()\n    setItems([...items, input])\n    setInput('')"],
      ['main', 'placeholder="Add a task..."', 'value={input}\n          onChange={e => setInput(e.target.value)}\n          placeholder="Add a task..."'],
      ['main', '{/* 4. Render the list */}', '<ul>\n        {items.map((item, i) => <li key={i}>{item}</li>)}\n      </ul>'],
    ],
    why: 'A form reloads the page when it is submitted, which would throw the state away: `preventDefault` stops that. `[...items, input]` is a new array, and a new array is how React sees that the list changed. The index is a safe key here because nothing is ever removed or moved.',
  },

  '07 ch-char-counter': {
    checks: [
      ['It shows how many characters are left', async t => {
        await t.type(t.$('textarea'), 'x'.repeat(20))
        t.ok(/\b80\b/.test(t.text()), 'After typing 20 characters the page should show 80.')
      }],
      ['It stops at 100 characters', async t => {
        await t.type(t.$('textarea'), 'x'.repeat(130))
        t.ok(t.$('textarea').value.length === 100, `130 characters went in and ${t.$('textarea').value.length} stayed.`)
      }],
      ['The number is red with 10 or fewer left, and not before', async t => {
        await t.type(t.$('textarea'), 'x'.repeat(89))
        t.ok(t.colour(t.withText(/\b11\b/)) !== 'red', 'It is already red with 11 left.')
        await t.type(t.$('textarea'), 'x'.repeat(90))
        t.ok(t.colour(t.withText(/\b10\b/)) === 'red', 'It is not red with 10 left.')
      }],
    ],
    hint: 'Only the text needs to be state. What is left is `MAX` minus its length, so work it out on each draw. To enforce the limit, cut the text before you store it: `.slice(0, MAX)`.',
    answer: [
      ['main', '  // 1. State for the textarea value', "  const [bio, setBio] = useState('')\n  const remaining = MAX - bio.length"],
      ['main', '        rows={4}', '        value={bio}\n        onChange={e => setBio(e.target.value.slice(0, MAX))}\n        rows={4}'],
      ['main', '{/* 3. Show remaining characters — red when <= 10 */}', "<p style={{ color: remaining <= 10 ? '#ef4444' : '#94a3b8' }}>{remaining} characters left</p>"],
    ],
    why: 'The box shows whatever `bio` holds, so cutting `bio` cuts what is in the box: that is what “controlled” means. `remaining` isn\'t state, because it can always be worked out from `bio`, and a second copy could only be wrong.',
  },

  '07 ch-signup-form': {
    checks: [
      ['The preview follows all three fields', async t => {
        await fillIn(t)
        const shown = t.text().replace(/\s/g, '')
        for (const value of ['"name":"Ada"', '"email":"ada@example.com"', '"password":"secret123"']) t.ok(shown.includes(value), `The preview doesn't contain ${value.replace(':', ': ')}.`)
      }],
      ['Submitting shows a message in place of the form', async t => {
        await fillIn(t)
        await t.submit(t.$('form'))
        t.ok(!t.find('form') && t.text(), 'After Submit the form should be gone and a message shown.')
      }],
    ],
    hint: 'One function can serve all three fields if each `<input>` has a `name`: `{ ...form, [e.target.name]: e.target.value }` copies the object and replaces one entry. For the message, `return` something else early when `submitted` is true.',
    answer: [
      ['main', `  // 1. Single state object for all fields: { name, email, password }
  // 2. State to track if submitted
`, `  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [submitted, setSubmitted] = useState(false)

  const change = e => setForm({ ...form, [e.target.name]: e.target.value })
  function handleSubmit(e) {
    e.preventDefault()
    setSubmitted(true)
  }

  if (submitted) return <p style={{ color: '#10b981' }}>Welcome, {form.name}!</p>
`],
      ['main', `{/* 3. Form with name, email, password inputs — all controlled */}
      {/* 4. JSON preview below the form */}`, `<form onSubmit={handleSubmit} style={{ display: 'grid', gap: '10px' }}>
        <input name="name" value={form.name} onChange={change} placeholder="Name" />
        <input name="email" type="email" value={form.email} onChange={change} placeholder="Email" />
        <input name="password" type="password" value={form.password} onChange={change} placeholder="Password" />
        <button type="submit">Create account</button>
      </form>
      <pre>{JSON.stringify(form, null, 2)}</pre>`],
    ],
    why: '`{ ...form, [e.target.name]: … }` keeps the other two fields and replaces one. Leaving out `...form` would throw them away on the first keystroke, and the preview would show it. The preview is only here to let you watch the state: a real form never shows a password.',
  },

  '08 ch-notification': {
    checks: [
      ['Nothing shows at first, and the success button shows a green box', async t => {
        const before = elements(t)
        await t.click(t.button(/success/i))
        t.ok(newTones(t, before).includes('green'), 'After a click on the success button there is nothing green that wasn\'t there before.')
      }],
      ['The error button shows a red box', async t => {
        const before = elements(t)
        await t.click(t.button(/error/i))
        t.ok(newTones(t, before).includes('red'), 'After a click on the error button there is nothing red that wasn\'t there before.')
      }],
      ['Dismiss removes it', async t => {
        const before = t.text()
        await t.click(t.button(/success/i))
        t.ok(t.text() !== before, 'The success button shows no message.')
        await t.click(t.button(/dismiss|clear|close/i))
        t.ok(t.text() === before, 'After Dismiss the page should be as it was at the start.')
      }],
    ],
    hint: 'A component can leave early: `if (!message) return null`. `App` holds the message and the type, and the empty string means “no message”, so Dismiss has only one thing to set.',
    answer: [
      ['main', `  // 1. Return null if no message

  // 2. Render success (green) or error (red) based on type`, `  if (!message) return null
  return (
    <div style={{ background: type === 'success' ? '#10b981' : '#ef4444', color: 'white', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>
      {message}
    </div>
  )`],
      ['main', '  // 3. State for message and type', `  const [message, setMessage] = useState('')
  const [type, setType] = useState('success')

  function show(newType, text) {
    setType(newType)
    setMessage(text)
  }`],
      ['main', `{/* 4. Render Notification with current message and type */}
      {/* 5. Buttons: Show Success, Show Error, Dismiss */}`, `<Notification message={message} type={type} />
      <button onClick={() => show('success', 'Saved.')}>Show Success</button>
      <button onClick={() => show('error', 'That did not work.')}>Show Error</button>
      <button onClick={() => setMessage('')}>Dismiss</button>`],
    ],
    why: '`return null` means “draw nothing”, so `App` can always write `<Notification />` and the component decides. An empty string counts as false, which is why `!message` is true both at the start and after Dismiss.',
  },

  '08 ch-multi-state-display': {
    checks: [
      ['Each of the four states shows something of its own', async t => {
        const seen = []
        for (const state of ['loading', 'error', 'success', 'empty']) {
          const content = body(t)
          t.ok(content, `Nothing shows under the heading when the status is ${state}.`)
          t.ok(!seen.includes(content), `The ${state} state shows the same as an earlier one.`)
          seen.push(content)
          await t.click(t.button(/next/i))
        }
      }],
      ['Success shows a list of at least two items', async t => {
        const before = elements(t)
        await t.click(t.button(/next/i))
        await t.click(t.button(/next/i))
        const items = t.all('#root *').filter(element => !before.has(element) && !element.children.length && t.text(element))
        t.ok(items.length >= 2, `The success state shows ${items.length} item(s).`)
      }],
    ],
    hint: 'One `if (status === …) return …` per state inside `renderContent`. The last one doesn\'t need an `if`.',
    answer: [['main', `    // loading: show a loading message
    // error: show an error message
    // success: show a list of items
    // empty: show an empty state message`, `    if (status === 'loading') return <p>Loading…</p>
    if (status === 'error') return <p style={{ color: '#ef4444' }}>Something went wrong.</p>
    if (status === 'success') return <ul><li>First item</li><li>Second item</li><li>Third item</li></ul>
    return <p style={{ color: '#94a3b8' }}>There is nothing here yet.</p>`]],
    why: 'One `status` can hold only one value, so the page can\'t be loading and failed at the same time. With separate `isLoading` and `isError` flags it could be, and you would have to remember to turn each one off.',
  },

  '09 ch-lift-counter': {
    checks: [
      ['Two counters start at 0', t => t.ok(t.buttons('Count: 0').length === 2, `There are ${t.buttons('Count: 0').length} counters at 0.`)],
      ['Each counter counts its own clicks', async t => {
        t.ok(t.buttons().length === 2, 'There should be two counters.')
        const [first, second] = t.buttons()
        await t.click(first); await t.click(first); await t.click(second)
        t.ok(t.text(first) === 'Count: 2' && t.text(second) === 'Count: 1', `After two clicks and one click they say “${t.text(first)}” and “${t.text(second)}”.`)
      }],
      ['The total above them is their sum', async t => {
        t.ok(t.buttons().length === 2, 'There should be two counters.')
        const [first, second] = t.buttons()
        await t.click(first); await t.click(first); await t.click(second)
        const total = t.withText(/\b3\b/)
        t.ok(t.box(total).top < t.box(first).top, 'The total should be above the counters.')
      }],
    ],
    hint: 'Two `useState` calls in `App`, one for each counter. The total needs no state: it is the two numbers added together while drawing.',
    answer: [
      ['main', `  // Hold state for both counters here
  // Show the total above the two counters`, '  const [first, setFirst] = useState(0)\n  const [second, setSecond] = useState(0)'],
      ['main', '{/* Total: ? */}', "<p style={{ color: '#f1f5f9', margin: 0 }}>Total: {first + second}</p>"],
      ['main', '{/* Two Counter components */}', `<Counter value={first} onIncrement={() => setFirst(first + 1)} />
          <Counter value={second} onIncrement={() => setSecond(second + 1)} />`],
    ],
    why: '`App` can add the counts up only because it holds them. If each `Counter` kept its own number, the parent would have no way to read it. Numbers go down as props, and clicks come back up as function calls.',
  },

  '09 ch-accordion': {
    checks: oneOpenAtATime([
      ['What is React?', 'React is a JavaScript library'], ['What are props?', 'Props are read-only inputs'], ['What is state?', 'State is mutable data'],
    ]),
    hint: 'Keep the id of the open item, or `null`. An item is open when that id is its own. What should a click set when the item is already the open one?',
    answer: [
      ['main', '  // Track which accordion item is open (by id, or null)', '  const [openId, setOpenId] = useState(null)'],
      ['main', '{/* Render AccordionItems — pass isOpen and onToggle */}', `{items.map(item => (
          <AccordionItem
            key={item.id}
            {...item}
            isOpen={item.id === openId}
            onToggle={id => setOpenId(id === openId ? null : id)}
          />
        ))}`],
    ],
    why: 'One id can name only one item, so “only one open” can\'t go wrong: nothing has to be closed by hand. `{...item}` passes the item\'s id, title and content as three props.',
  },
}

async function fillIn(t) {
  t.ok(t.all('input').length === 3, `There are ${t.all('input').length} input boxes, not three.`)
  const email = t.all('input').find(input => /email/i.test(input.type + input.name + input.placeholder))
  const password = t.all('input').find(input => /pass/i.test(input.type + input.name + input.placeholder))
  const name = t.all('input').find(input => input !== email && input !== password)
  t.ok(email && password && name, 'I can\'t tell which box is which. Give them a type, name or placeholder.')
  await t.type(name, 'Ada')
  await t.type(email, 'ada@example.com')
  await t.type(password, 'secret123')
}

const newTones = (t, before) => t.all('#root *').filter(element => !before.has(element) && t.text(element)).flatMap(element => t.tones(element))
/** What shows under the heading of the four-state challenge. */
const body = t => t.text(t.$('#root')).replace(/Status: \w+/, '').replace(/Next →/, '').trim()
