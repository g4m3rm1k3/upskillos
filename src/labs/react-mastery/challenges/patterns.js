// Lessons 17–24: memo, keys, forms, compound components, data patterns, stores and error boundaries.
import { numberAfter, oneOpenAtATime } from './shared.js'

const reds = t => t.all('#root *').filter(element => !element.children.length && t.text(element) && t.colour(element) === 'red')

export default {
  '17 ch-memo-list': {
    checks: [
      ['TaskList shows how often it has been drawn, starting at 1', t => t.ok(numberAfter(t, 'TaskList renders') === 1, `It shows ${numberAfter(t, 'TaskList renders') ?? 'nothing'}.`)],
      ['Clicking the parent\'s button doesn\'t draw TaskList again', async t => {
        for (let i = 0; i < 3; i++) await t.click(t.button(/parent renders/i))
        t.ok(numberAfter(t, 'Parent renders') === 3, 'The parent\'s own counter should have gone up to 3.')
        t.ok(numberAfter(t, 'TaskList renders') === 1, `TaskList has been drawn ${numberAfter(t, 'TaskList renders') ?? 'an unknown number of'} times. Is it wrapped in memo, and does it get the very same tasks array each time?`)
      }],
    ],
    hint: '`memo` compares the old and the new props with `===`. `tasks` is built inside `App`, so every draw makes a new array, and a new array is never `===` to the old one. Where could it go so that it is made only once?',
    answer: [
      ['main', '// Wrap this in React.memo\nfunction TaskList({ tasks }) {\n  // Add a useRef render counter here to prove memo works', 'const TaskList = memo(function TaskList({ tasks }) {\n  const renderCount = useRef(0)\n  renderCount.current++'],
      ['main', '{/* render count here */}', '{renderCount.current}'],
      ['main', `      ))}
    </div>
  )
}

function App() {
  const [count, setCount] = useState(0)
  const tasks = [
    { id: 1, title: 'Learn React.memo' },
    { id: 2, title: 'Understand shallow comparison' },
    { id: 3, title: 'Profile before optimizing' },
  ]
`, `      ))}
    </div>
  )
})

const tasks = [
  { id: 1, title: 'Learn React.memo' },
  { id: 2, title: 'Understand shallow comparison' },
  { id: 3, title: 'Profile before optimizing' },
]

function App() {
  const [count, setCount] = useState(0)
`],
    ],
    why: '`memo` skips the draw when every prop is `===` to last time. Outside `App` the array is made once, so it is the same one on every draw. Inside `App`, `memo` alone would change nothing: the array would look equal to you and be a different array to `===`.',
  },

  '17 ch-custom-comparator': {
    checks: [
      ['Changing the label doesn\'t draw the card again', async t => {
        await t.click(t.button(/change label/i))
        await t.click(t.button(/change label/i))
        t.ok(numberAfter(t, 'renders:') === 1, `After two label changes the card says renders: ${numberAfter(t, 'renders:')}.`)
      }],
      ['Changing the score does', async t => {
        await t.click(t.button(/change score/i))
        t.ok(numberAfter(t, 'renders:') === 2 && /\b10\b/.test(t.text()), `After one score change it should show 10 and renders: 2. It says renders: ${numberAfter(t, 'renders:')}.`)
      }],
    ],
    hint: 'The second argument of `memo` is a function that gets the old props and the new props. It answers the question “are they the same, as far as you care?”, so `true` means “skip the draw”.',
    answer: [
      ['main', `// Wrap in memo with a custom comparator
// Only re-render when score changes, not when label changes
function ScoreCard(`, 'const ScoreCard = memo(function ScoreCard('],
      ['main', `      <div style={{ color: '#f1f5f9', fontSize: '2rem', fontWeight: 700 }}>{score}</div>
    </div>
  )
}`, `      <div style={{ color: '#f1f5f9', fontSize: '2rem', fontWeight: 700 }}>{score}</div>
    </div>
  )
}, (prev, next) => prev.score === next.score)`],
    ],
    why: 'Your function says two sets of props are the same when the scores are equal, so a new label alone is skipped. The price is on the screen: the card goes on showing the old label until the score changes. That is why a comparator which ignores a prop is rarely right in a real app.',
  },

  '18 ch-usememo-filter': {
    checks: [
      ['All 100 products are there at the start', t => t.ok(numberAfter(t, 'asc') === 100 || /\b100 results/.test(t.text()), `The page says “${t.text().match(/\d+ results/)?.[0] ?? 'nothing'}”.`)],
      ['Searching narrows them', async t => {
        await t.type(t.$('input'), 'Product A-')
        t.ok(/\b4 results/.test(t.text()), `Four names contain “Product A-”. The page says “${t.text().match(/\d+ results/)?.[0]}”.`)
      }],
      ['The sort button changes the order', async t => {
        await t.type(t.$('input'), 'Product A-')
        const rows = () => t.all('#root span').map(span => t.text(span)).join(' ')
        const before = rows()
        await t.click(t.button(/asc/))
        t.ok(before && rows() !== before && /\b4 results/.test(t.text()), 'After a click on the sort button the same four rows should be in another order.')
      }],
      ['Sorting doesn\'t filter all over again', async t => {
        let filters = 0
        const { filter } = t.win.Array.prototype
        t.win.Array.prototype.filter = function counted(...args) {
          if (this.length === 100) filters += 1
          return filter.apply(this, args)
        }
        await t.type(t.$('input'), 'B')
        t.ok(filters > 0, 'Typing should filter the products.')
        filters = 0
        await t.click(t.button(/asc/))
        t.ok(filters === 0, 'Clicking the sort button went through all 100 products again. Its useMemo should depend on [products, query] only.')
      }],
    ],
    hint: 'Two steps, each in its own `useMemo`. The first depends on `products` and `query`. The second depends on the first one\'s result and on `sortOrder`. `sort` changes the array it is given, so sort a copy: `[...filtered]`.',
    answer: [
      ['main', 'const filtered = null // replace with useMemo', 'const filtered = useMemo(\n    () => products.filter(p => p.name.includes(query)),\n    [products, query],\n  )'],
      ['main', 'const sorted = null // replace with useMemo', "const sorted = useMemo(\n    () => [...filtered].sort((a, b) => (sortOrder === 'asc' ? a.price - b.price : b.price - a.price)),\n    [filtered, sortOrder],\n  )"],
    ],
    why: 'Changing `sortOrder` leaves `products` and `query` as they were, so the first `useMemo` hands back its stored array and only the second runs. If you sorted `filtered` itself, you would be changing the stored array behind React\'s back.',
  },

  '18 ch-usecallback': {
    checkOptions: { speed: 10 },
    checks: [
      ['Three ticks go by and MessageInput isn\'t drawn again', async t => {
        const [ticks, renders] = [numberAfter(t, 'Tick:'), numberAfter(t, '[^-]renders:')]
        t.ok(renders !== null, 'Show the count in MessageInput as “renders: 1”.')
        await t.seconds(4)
        t.ok(numberAfter(t, 'Tick:') >= ticks + 2, 'The tick counter has stopped.')
        t.ok(numberAfter(t, '[^-]renders:') === renders, `It went from ${renders} to ${numberAfter(t, '[^-]renders:')} while nobody touched it.`)
      }],
      ['Sending a message adds it to the list', async t => {
        for (const message of ['hello', 'again']) {
          await t.type(t.$('input'), message)
          await t.click(t.button(/send/i))
        }
        t.ok(t.text().includes('hello') && t.text().includes('again'), `After sending “hello” and “again” the page says “${t.text()}”.`)
      }],
    ],
    hint: 'A function written inside `App` is a new function on every draw, so `memo` sees a changed prop. `useCallback(fn, [])` keeps the first one. For that to be safe it must not read `messages`: use `setMessages(prev => …)`.',
    answer: [
      ['main', 'const { useState, useEffect, useCallback, memo } = React', 'const { useState, useEffect, useCallback, useRef, memo } = React'],
      ['main', '  // Add a visible render counter with useRef', '  const renderCount = useRef(0)\n  renderCount.current++'],
      ['main', "borderRadius: '6px', cursor: 'pointer' }}>Send</button>", "borderRadius: '6px', cursor: 'pointer' }}>Send</button>\n      <span style={{ color: '#64748b' }}>renders: {renderCount.current}</span>"],
      ['main', 'const handleSend = null // replace with useCallback', 'const handleSend = useCallback(message => setMessages(prev => [...prev, message]), [])'],
    ],
    why: '`App` draws every second, but `useCallback` hands back the same function each time, so `memo` finds nothing changed. The function would go wrong with `[...messages, message]`: it was made on the first draw, when `messages` was empty, and would throw the earlier ones away. `prev` is always the newest list.',
  },

  '19 ch-stable-keys': {
    checks: [
      ['“Delete First Todo” removes the first one', async t => {
        await t.click(t.button(/delete first/i))
        t.ok(!t.text().includes('Buy groceries') && t.text().includes('Write tests'), `After the click the page says “${t.text()}”.`)
      }],
      ['Its notes go with it', async t => {
        await t.type(t.all('input')[1], 'milk and eggs')
        await t.click(t.button(/delete first/i))
        t.ok(t.all('input').length === 2, 'There should be one todo left.')
        t.ok(t.all('input')[1].value === '', `“Write tests” now has the note “${t.all('input')[1].value}”, which was written for the todo you deleted.`)
      }],
      ['Adding a todo puts it in the list', async t => {
        await t.type(t.all('input')[0], 'Read a book')
        await t.click(t.button('Add'))
        t.ok(t.text().includes('Read a book'), '“Read a book” doesn\'t show.')
        t.ok(!t.warned(/same key/), 'React warned that two todos have the same key.')
      }],
    ],
    hint: 'React matches old rows to new rows by key. The key has to belong to the todo, not to its place in the list. For a new todo, `nextId++` gives a number nobody has had before.',
    answer: [
      ['main', '    // Add with stable ID', '    setTodos(prev => [...prev, { id: nextId++, title: input }])'],
      ['main', '    // Remove the first todo', '    setTodos(prev => prev.slice(1))'],
      ['main', `          // Use todo.id as key — NOT the index
          <div key={/* YOUR KEY HERE */0}`, '          <div key={todo.id}'],
    ],
    why: 'The notes live in the input element itself, not in state. With `key={todo.id}`, key 1 disappears, so React removes that row and its input. With the index as key, key 0 would still be there after the delete: React would keep the first input, notes and all, and only change the words beside it.',
  },

  '19 ch-key-reset': {
    checkOptions: { speed: 10 },
    checks: [
      ['The timer counts, and Reset puts it back to 0', async t => {
        await t.seconds(4)
        const before = numberAfter(t, '')
        t.ok(before >= 2, `After 4 seconds it shows ${before}.`)
        await t.click(t.button(/reset/i))
        t.ok(numberAfter(t, '') <= 1, `Right after Reset it shows ${numberAfter(t, '')}.`)
      }],
      ['It goes on counting after a reset', async t => {
        await t.click(t.button(/reset/i))
        await t.seconds(4)
        t.ok(numberAfter(t, '') >= 2 && numberAfter(t, '') <= 6, `4 seconds after Reset it shows ${numberAfter(t, '')}.`)
      }],
      ['Timer is as it was: the reset is done with a key', t => t.ok(/<Timer\s+key=\{/.test(t.code()), 'Give <Timer> a key that changes when the button is clicked.')],
    ],
    hint: 'A component with a new key is a new component to React: the old one is thrown away, state and all. So `App` needs a number that goes up on each click.',
    answer: [
      ['main', `  // Use a key state to reset Timer via remounting
  // Don't add any reset logic to Timer itself`, '  const [gameKey, setGameKey] = useState(0)'],
      ['main', '        {/* Render Timer with a key prop */}\n        <Timer />\n        <button\n', '        <Timer key={gameKey} />\n        <button\n          onClick={() => setGameKey(key => key + 1)}\n'],
    ],
    why: 'When the key goes from 0 to 1, React finds no component with key 1. It removes the old `Timer`, which runs its cleanup and clears its interval, and starts a fresh one whose `seconds` is 0. `Timer` needs no reset code at all.',
  },

  '20 ch-registration-form': {
    checks: [
      ['An empty form shows three messages in red, only after Register', async t => {
        t.ok(reds(t).length === 0, 'There are red messages before anything is submitted.')
        await t.submit(t.$('form'))
        t.ok(reds(t).length === 3, `Submitting the empty form shows ${reds(t).length} red message(s).`)
        t.ok(!/success/i.test(t.text()), 'It says the registration worked.')
      }],
      ['Each rule is checked by itself', async t => {
        for (const [values, name] of [[['ab', 'a@b.co', 'longenough'], 'a 2-letter username'], [['abc', 'nobody', 'longenough'], 'an email with no @'], [['abc', 'a@b.co', 'short12'], 'a 7-letter password']]) {
          await register(t, values)
          t.ok(reds(t).length === 1, `With ${name} and nothing else wrong there are ${reds(t).length} red messages, not 1.`)
        }
      }],
      ['A good form succeeds and the messages go', async t => {
        await t.submit(t.$('form'))
        await register(t, ['abc', 'a@b.co', '12345678'])
        t.ok(/success/i.test(t.text()), 'A username of 3 letters, a@b.co and a password of 8 should be accepted.')
        t.ok(reds(t).length === 0, 'Red messages are still there.')
      }],
    ],
    hint: 'Start `validate` with an empty object and add an entry for each rule that is broken. No entries means the form is good: `Object.keys(found).length === 0`. Store the object even then, so that old messages go.',
    answer: [
      ['main', `    // Return an object with error messages for invalid fields
    // username: min 3 chars
    // email: must contain '@'
    // password: min 8 chars`, `    const found = {}
    if (v.username.length < 3) found.username = 'Use at least 3 characters.'
    if (!v.email.includes('@')) found.email = 'An email address has an @ in it.'
    if (v.password.length < 8) found.password = 'Use at least 8 characters.'
    return found`],
      ['main', `    // Call validate, set errors, bail out if any errors
    // On success, setSuccess(true)`, `    const found = validate(values)
    setErrors(found)
    setSuccess(Object.keys(found).length === 0)`],
      ...['username', 'email', 'password'].map(field => ['main', `{/* Show errors.${field} here */}`, `{errors.${field} && <p style={{ color: '#ef4444', margin: '4px 0 0' }}>{errors.${field}}</p>}`]),
    ],
    why: '`validate` knows the rules and nothing about React, so you can read or test it alone. It returns every broken rule at once, so people can fix them all in one go. Storing the result each time, empty or not, is what clears the old messages.',
  },

  '20 ch-async-contact-form': {
    checkOptions: { speed: 4 },
    checks: [
      ['While it sends, the button is off and says “Sending...”', async t => {
        t.ok(!t.button().disabled, 'The button should work at the start.')
        await sendMessage(t)
        t.ok(t.button().disabled, 'The button can still be clicked while the message is being sent.')
        t.ok(/sending/i.test(t.text(t.button())), `The button says “${t.text(t.button())}”.`)
      }],
      ['After a second it says so, empties the form and lets you write again', async t => {
        await sendMessage(t)
        t.ok(!/message sent/i.test(t.text()), 'It says “Message sent!” before the second is over.')
        await t.until(() => /message sent/i.test(t.text()), '“Message sent!” never shows.')
        t.ok(t.$('input').value === '' && t.$('textarea').value === '', 'The two boxes should be empty again.')
        t.ok(!t.button().disabled, 'The button is still off.')
      }],
    ],
    hint: 'Follow the four numbered comments, in order. State set before the `await` shows during the wait, and state set after it shows when the wait is over. The button reads `isLoading` twice: for `disabled` and for its words.',
    answer: [
      ['main', `    // 1. Set isLoading to true
    // 2. Await a 1-second delay: await new Promise(r => setTimeout(r, 1000))
    // 3. Set isLoading false, success true
    // 4. Reset form values`, `    setIsLoading(true)
    setSuccess(false)
    await new Promise(done => setTimeout(done, 1000))
    setIsLoading(false)
    setSuccess(true)
    setValues({ name: '', message: '' })`],
      ['main', "{/* Button: disabled while loading, shows 'Sending...' text */}\n        <button type=\"submit\"", '<button type="submit" disabled={isLoading}'],
      ['main', '          Send\n', "          {isLoading ? 'Sending...' : 'Send'}\n"],
    ],
    why: '`await` lets go of the page while it waits, so React can draw the “Sending...” state. The function then picks up where it left off. Switching the button off isn\'t decoration: without it, two quick clicks would send the message twice.',
  },

  '21 ch-tabs': {
    checks: [
      ['Three tabs show, with only the Code panel open', t => {
        for (const tab of [/^Code$/, /^Preview$/, /^Docs$/]) t.withText(tab)
        t.ok(openPanels(t).join() === 'code', `The open panels are: ${openPanels(t).join(', ') || 'none'}.`)
      }],
      ['Clicking a tab shows its panel and hides the others', async t => {
        for (const [tab, panel] of [[/^Preview$/, 'preview'], [/^Docs$/, 'docs'], [/^Code$/, 'code']]) {
          await t.click(t.withText(tab))
          t.ok(openPanels(t).join() === panel, `After clicking ${panel}, the open panels are: ${openPanels(t).join(', ') || 'none'}.`)
        }
      }],
      ['The open tab looks different', t => {
        const look = tab => { const { backgroundColor, color, borderBottomColor, fontWeight } = t.win.getComputedStyle(t.withText(tab)); return [backgroundColor, color, borderBottomColor, fontWeight].join() }
        t.ok(look(/^Code$/) !== look(/^Docs$/), 'The open tab and a closed one look the same.')
      }],
    ],
    hint: '`Tabs` holds the open tab\'s id and gives `{ active, setActive }` to everything inside it through the context. A `Tab` compares its own `id` with `active`. A `Panel` does the same and returns `null` when they differ.',
    answer: [
      ['main', '  // Hold active tab state, provide context', '  const [active, setActive] = useState(defaultTab)\n  return <TabsCtx.Provider value={{ active, setActive }}>{children}</TabsCtx.Provider>'],
      ['main', '  // Read context, style based on isActive, call setActive on click', `  const { active, setActive } = useContext(TabsCtx)
  return (
    <button
      onClick={() => setActive(id)}
      style={{ flex: 1, border: 'none', padding: '8px', borderRadius: '6px', background: id === active ? '#3b82f6' : 'transparent', color: id === active ? 'white' : '#94a3b8' }}
    >
      {children}
    </button>
  )`],
      ['main', '  // Read context, return null if not active', '  const { active } = useContext(TabsCtx)\n  return id === active ? <div>{children}</div> : null'],
    ],
    why: 'The person who writes `<Tabs>` never sees the state: they only put tabs and panels inside. The context connects the parts however deeply they are nested, and two `<Tabs>` on one page don\'t disturb each other because each is its own provider.',
  },

  '21 ch-accordion': {
    checks: oneOpenAtATime([
      ['What is React?', 'with a component model'], ['What are hooks?', 'Hooks are functions'], ['What is the virtual DOM?', 'A lightweight copy'],
    ]),
    hint: '`Accordion` keeps one id and shares it through `AccordionCtx`. In an item, “am I open?” is `openId === id`. The button still needs an `onClick`: what should it set when the item is already open?',
    answer: [
      ['main', '  // Hold openId state, provide context', '  const [openId, setOpenId] = useState(null)\n  return <AccordionCtx.Provider value={{ openId, setOpenId }}>{children}</AccordionCtx.Provider>'],
      ['main', `  // Read context, show/hide children based on openId
  const isOpen = false // replace with context check`, '  const { openId, setOpenId } = useContext(AccordionCtx)\n  const isOpen = openId === id'],
      ['main', '      <button\n        style', '      <button\n        onClick={() => setOpenId(isOpen ? null : id)}\n        style'],
    ],
    why: 'In lesson 9 the parent passed `isOpen` and `onToggle` to every item by hand. Here each item asks the context, so whoever uses the accordion only writes titles and text. One id still means at most one open item.',
  },

  '22 ch-four-states': {
    checks: [
      ['Fetch User shows “loading”, then the name and email', async t => {
        await t.click(t.button(/fetch/i))
        t.ok(/loading|fetching…|fetching\.\.\./i.test(t.text()), 'Nothing says it is loading.')
        await t.until(() => t.text().includes('Leanne Graham'), `The user's name doesn't show. The page says “${t.text()}”.`)
        t.ok(t.text().includes('leanne@example.com'), 'The email doesn\'t show.')
        t.ok(!/loading/i.test(t.text()), 'It still says “loading”.')
      }],
      ['With the network off it shows a red message and a Retry button', async t => {
        await t.click(t.button(/fetch/i))
        await t.until(() => t.buttons(/retry|try again/i).length, 'There is no Retry button after the fetch failed.')
        t.ok(reds(t).length > 0, 'There is no message in red.')
      }, { offline: true }],
      ['Retry fetches again', async t => {
        await t.click(t.button(/fetch/i))
        await t.until(() => t.buttons(/retry|try again/i).length, 'There is no Retry button after the fetch failed.')
        await t.click(t.button(/retry|try again/i))
        t.ok(t.fetched.length === 2, `After Retry it has fetched ${t.fetched.length} time(s), not 2.`)
      }, { offline: true }],
    ],
    hint: '`fetchUser` moves `status` along: to loading before the `await`, to success after it, and to error in `catch`. The Retry button calls the same `fetchUser`. The page then needs one `status === … && …` for each state.',
    answer: [
      ['main', '    // Implement: set loading, fetch, handle success and error', `    setStatus('loading')
    try {
      const response = await fetch('https://jsonplaceholder.typicode.com/users/1')
      if (!response.ok) throw new Error('The server answered ' + response.status)
      setData(await response.json())
      setStatus('success')
    } catch (problem) {
      setError(problem.message)
      setStatus('error')
    }`],
      ['main', '{/* loading: show loading message */}', "{status === 'loading' && <p style={{ color: '#94a3b8' }}>Loading...</p>}"],
      ['main', '{/* error: show error + retry button */}', `{status === 'error' && (
          <div>
            <p style={{ color: '#ef4444' }}>{error}</p>
            <button onClick={fetchUser}>Retry</button>
          </div>
        )}`],
      ['main', '{/* success: show user name and email */}', "{status === 'success' && <p style={{ color: '#f1f5f9' }}>{data.name}<br />{data.email}</p>}"],
    ],
    why: '`setStatus(\'success\')` comes after `setData`, so whenever the page says success there is data to show. `fetch` only fails by itself when there is no answer at all. A “404 not found” is an answer, which is why `response.ok` needs its own check.',
  },

  '22 ch-optimistic-todo': {
    checkOptions: { speed: 4 },
    checks: [
      ['A new todo shows at once, marked as saving', async t => {
        await addTodo(t, 0.9)
        t.ok(t.text().includes('Buy milk'), '“Buy milk” doesn\'t show until later, or at all.')
        t.ok(/saving/i.test(t.text()), 'It isn\'t marked as pending.')
      }],
      ['When the save works, the mark goes and the todo stays', async t => {
        await addTodo(t, 0.9)
        t.ok(/saving/i.test(t.text()), 'The new todo was never marked as pending.')
        await t.until(() => !/saving/i.test(t.text()), 'It says “saving...” for ever.')
        t.ok(t.text().includes('Buy milk') && t.text().includes('Existing todo'), `The page says “${t.text()}”.`)
      }],
      ['When the save fails, the todo goes and a message says why', async t => {
        await addTodo(t, 0.1)
        t.ok(t.text().includes('Buy milk'), '“Buy milk” should show while it is being saved.')
        const inList = () => reds(t).reduce((words, message) => words.replace(t.text(message), ''), t.text()).includes('Buy milk')
        await t.until(() => !inList(), '“Buy milk” is still in the list after the save failed.')
        t.ok(reds(t).length > 0, 'There is no message in red.')
        t.ok(t.text().includes('Existing todo'), 'The todo that was already saved has gone too.')
      }],
    ],
    hint: 'Before the `await`: add `newTodo`. After it, change that one todo: `map` gives a copy with `pending: false`, `filter` a list without it. Find it by `newTodo.id`, and use `setTodos(prev => …)`, because the list may have changed during the wait.',
    answer: [
      ['main', '    // 1. Optimistically add to list', '    setTodos(prev => [...prev, newTodo])'],
      ['main', '      // 3. On success: mark as not pending', '      setTodos(prev => prev.map(todo => (todo.id === newTodo.id ? { ...todo, pending: false } : todo)))'],
      ['main', '      // 4. On error: remove the todo, show error', '      setTodos(prev => prev.filter(todo => todo.id !== newTodo.id))\n      setSaveError(\'“\' + newTodo.text + \'” could not be saved.\')'],
    ],
    why: 'Most saves work, so the page behaves as if this one had and puts it right if not. Everything after the `await` runs a second later, when more todos may have been added. `prev` is the list as it is then. `todos` would be the list from before the wait, and using it would wipe them out.',
  },

  '23 ch-notification-store': {
    checks: [
      ['Each button adds a notification with its own Dismiss button', async t => {
        const before = t.buttons().length
        t.ok(before >= 3, `There are ${before} buttons in the controls, not three.`)
        for (const kind of [/info/i, /success/i, /error/i]) await t.click(t.button(kind))
        t.ok(t.buttons().length === before + 3, `After three clicks there are ${t.buttons().length - before} new buttons in the list, not 3.`)
      }],
      ['Dismiss removes only that one', async t => {
        const controls = new Set(t.buttons())
        await t.click(t.button(/info/i))
        await t.click(t.button(/error/i))
        const dismiss = t.buttons().filter(button => !controls.has(button))
        t.ok(dismiss.length === 2, `Two notifications should have two dismiss buttons. There are ${dismiss.length}.`)
        await t.click(dismiss[0])
        t.ok(t.doc.contains(dismiss[1]) && !t.doc.contains(dismiss[0]), 'After dismissing the first, the second should be the only one left.')
      }],
      ['React has no complaints about keys', async t => {
        await t.click(t.button(/info/i))
        await t.click(t.button(/info/i))
        t.ok(!t.warned(/unique "key"|same key/), 'Two notifications have the same key, or none.')
      }],
    ],
    hint: 'The reducer needs two cases: one returns a list with one more, the other a list without the id it is given. `Controls` only dispatches, `NotificationList` only draws `state.notifications` and dispatches DISMISS.',
    answer: [
      ['main', '    default: return state', `    case 'ADD_NOTIFICATION':
      return { notifications: [...state.notifications, action.notification] }
    case 'DISMISS':
      return { notifications: state.notifications.filter(item => item.id !== action.id) }
    default: return state`],
      ['main', '  // Handle ADD_NOTIFICATION and DISMISS actions\n', ''],
      ['main', 'const NotificationCtx = createContext(null)', 'const NotificationCtx = createContext(null)\nconst colors = { info: \'#3b82f6\', success: \'#10b981\', error: \'#ef4444\' }\nlet nextId = 1'],
      ['main', "  // Add buttons to dispatch ADD_NOTIFICATION with type 'info', 'success', 'error'\n", `  const add = type => dispatch({
    type: 'ADD_NOTIFICATION',
    notification: { id: nextId++, type, message: 'A message of type ' + type },
  })
`],
      ['main', '{/* Buttons here */}', "{Object.keys(colors).map(type => <button key={type} onClick={() => add(type)}>{type}</button>)}"],
      ['main', '  // Render state.notifications, each with a dismiss button\n', ''],
      ['main', '{/* Map over state.notifications */}', `{state.notifications.map(({ id, type, message }) => (
        <div key={id} style={{ background: colors[type], color: 'white', padding: '8px 12px', borderRadius: '6px', display: 'flex', justifyContent: 'space-between' }}>
          {message}
          <button onClick={() => dispatch({ type: 'DISMISS', id })}>Dismiss</button>
        </div>
      ))}`],
    ],
    why: '`Controls` and `NotificationList` are side by side and never mention each other: both talk to the store through the context. The id is made in the click, not in the reducer, because a reducer must give the same answer every time it is asked with the same state and action.',
  },

  '23 ch-cart-store': {
    checks: [
      ['Two laptops and a mouse make 3 items, in two lines', async t => {
        await fillCart(t)
        t.ok(/Cart: 3 items/.test(t.text()), `The badge says “${t.text().match(/Cart: \S+ items/)?.[0] ?? 'nothing'}”.`)
        t.ok(t.buttons(/remove/i).length === 2, `There are ${t.buttons(/remove/i).length} lines with a Remove button. A second laptop should add to the first one's quantity.`)
      }],
      ['Remove takes the whole line out', async t => {
        await fillCart(t)
        await t.click(t.button(/remove/i))
        t.ok(/Cart: 1 items/.test(t.text()), `After removing the laptops the badge says “${t.text().match(/Cart: \S+ items/)?.[0]}”.`)
      }],
      ['Clear empties the cart', async t => {
        await fillCart(t)
        await t.click(t.button(/clear|empty/i))
        t.ok(/Cart: 0 items/.test(t.text()) && !t.buttons(/remove/i).length, `After clearing, the badge says “${t.text().match(/Cart: \S+ items/)?.[0]}”.`)
      }],
    ],
    hint: 'For ADD_ITEM, first ask whether the item is already there: `cart.some(line => line.id === …)`. If so, `map` with a new quantity; if not, add `{ ...item, qty: 1 }`. The new `CartLines` component reads the context the way `CartBadge` does.',
    answer: [
      ['main', `    // ADD_ITEM: add new or increment existing
    // REMOVE_ITEM: filter out by id
    // CLEAR_CART: return []`, `    case 'ADD_ITEM':
      if (state.some(line => line.id === action.item.id)) {
        return state.map(line => (line.id === action.item.id ? { ...line, qty: line.qty + 1 } : line))
      }
      return [...state, { ...action.item, qty: 1 }]
    case 'REMOVE_ITEM':
      return state.filter(line => line.id !== action.id)
    case 'CLEAR_CART':
      return []`],
      ['main', '// Add a CartLines component here: one line per item, a Remove button on each, and a Clear cart button', `function CartLines() {
  const { cart, dispatch } = useContext(CartCtx)
  return (
    <div style={{ color: '#e2e8f0' }}>
      {cart.map(line => (
        <div key={line.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
          {line.name} × {line.qty}
          <button onClick={() => dispatch({ type: 'REMOVE_ITEM', id: line.id })}>Remove</button>
        </div>
      ))}
      <button onClick={() => dispatch({ type: 'CLEAR_CART' })}>Clear cart</button>
    </div>
  )
}`],
      ['main', '          <ProductList />\n', '          <ProductList />\n          <CartLines />\n'],
    ],
    why: 'Adding the same product twice changes a number, not the length of the list, so the badge has to add up the `qty` values. All three components read the same cart, so the badge, the lines and the store can never disagree.',
  },

  '24 ch-error-boundary': {
    checks: [
      ['When the counter crashes, a message with a Reset button shows in its place', async t => {
        await crash(t)
        t.ok(t.text(), 'The whole page went blank: nothing caught the error.')
        t.button(/reset|try again|retry/i)
      }],
      ['Reset starts the counter again', async t => {
        await crash(t)
        await t.click(t.button(/reset|try again|retry/i))
        await t.click(t.button(/increment/i))
        t.ok(/\b1\b/.test(t.text()), `After Reset and one click the page says “${t.text()}”.`)
      }],
    ],
    hint: 'The class needs three things: `state = { error: null }`, a static `getDerivedStateFromError` that returns the new state, and a `render` that shows either the message or `this.props.children`. It only guards what is inside it.',
    answer: [
      ['main', '  // Add getDerivedStateFromError and render', `  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div style={{ color: '#fca5a5', textAlign: 'center' }}>
        <p>{this.state.error.message}</p>
        <button onClick={() => this.setState({ error: null })}>Reset</button>
      </div>
    )
  }`],
      ['main', `        {/* Wrap BuggyCounter in your ErrorBoundary */}
        <BuggyCounter />`, `        <ErrorBoundary>
          <BuggyCounter />
        </ErrorBoundary>`],
    ],
    why: 'When a component throws while drawing, React looks upwards for the nearest class with `getDerivedStateFromError` and stores what it returns. The crashed counter is thrown away, so after Reset a new one starts at 0. With no boundary, React removes the whole page.',
  },

  '24 ch-skeleton-loader': {
    checkOptions: { speed: 2 },
    checks: [
      ['Grey boxes show first, then the name and email', async t => {
        t.ok(!t.text().includes('Maya Chen'), 'The name shows straight away.')
        await t.until(() => t.text().includes('Maya Chen') && t.text().includes('maya@example.com'), 'The name and email never show.', 2500)
      }],
      ['Reload shows the grey boxes again', async t => {
        await t.until(() => t.text().includes('Maya Chen'), 'The name never shows.', 2500)
        await t.click(t.button(/reload/i))
        t.ok(!t.text().includes('Maya Chen'), 'After Reload the name shows without waiting.')
        await t.until(() => t.text().includes('Maya Chen'), 'After Reload the name never comes back.', 2500)
      }],
    ],
    hint: '`ready` becomes state that starts as false. An effect with `[]` starts one timer that sets it to true. Return a cleanup that clears the timer, in case the card is removed before the time is up.',
    answer: [['main', '  const ready = false // replace with state + useEffect', `  const [ready, setReady] = useState(false)

  useEffect(() => {
    const id = setTimeout(() => setReady(true), 1500)
    return () => clearTimeout(id)
  }, [])`]],
    why: 'The skeleton has the shape of the card, so nothing jumps when the real words arrive. Reload changes the card\'s key, which makes a new card with `ready` at false, and its effect starts a new timer.',
  },
}

async function register(t, values) {
  for (const [i, field] of ['username', 'email', 'password'].entries()) await t.type(t.$(`input[name=${field}]`), values[i])
  await t.submit(t.$('form'))
}

async function sendMessage(t) {
  await t.type(t.$('input'), 'Ada')
  await t.type(t.$('textarea'), 'Hello')
  await t.click(t.button())
}

const openPanels = t => [['code', 'Your code editor'], ['preview', 'Live preview renders'], ['docs', 'API documentation']]
  .filter(([, words]) => t.text().includes(words)).map(([name]) => name)

/** `chance` is what Math.random gives: the challenge's save works above 0.2. */
async function addTodo(t, chance) {
  t.win.Math.random = () => chance
  await t.type(t.$('input'), 'Buy milk')
  await t.click(t.button('Add'))
}

async function fillCart(t) {
  const [laptop, mouse] = t.buttons('Add')
  for (const button of [laptop, laptop, mouse]) await t.click(button)
}

async function crash(t) {
  for (let i = 0; i < 5; i++) await t.click(t.button(/increment/i))
}
