// Lessons 10–16: effects, fetching, refs, custom hooks, context and reducers. Checks run timers faster than
// usual (`speed`) and answer fetches themselves, so they need no network.
import { isStruck, numberAfter, rowOf } from './shared.js'

const shownNumber = t => numberAfter(t, '')

export default {
  '10 ch-document-title': {
    checks: [
      ['The tab\'s title says “Score: 0” at the start', t => t.ok(t.doc.title === 'Score: 0', `The title is “${t.doc.title}”.`)],
      ['Three clicks on Add: 3 on the page and “Score: 3” in the title', async t => {
        for (let i = 0; i < 3; i++) await t.click(t.button(/add/i))
        t.ok(/\b3\b/.test(t.text()), 'The page doesn\'t show 3.')
        t.ok(t.doc.title === 'Score: 3', `The title is “${t.doc.title}”.`)
      }],
      ['The title is set in an effect that depends on count', t => t.ok(/useEffect\([^]*document\.title[^]*\[\s*count\s*\]/.test(t.code()), 'Set document.title inside useEffect, with [count] as its second argument.')],
    ],
    hint: 'An effect has two parts: a function that does the work, and an array of the values it uses. React runs the function again when one of those values changes.',
    answer: [
      ['main', `  // Add a useEffect here that sets document.title to 'Score: N'
  // whenever count changes`, `  useEffect(() => {
    document.title = 'Score: ' + count
  }, [count])`],
      ['main', '{/* Show count and an Add button */}', `<p style={{ fontSize: '2rem', margin: '0 0 12px' }}>{count}</p>
      <button onClick={() => setCount(c => c + 1)}>Add</button>`],
    ],
    why: 'The title is outside what React draws, so it needs an effect: a job done after drawing. `[count]` says the job depends on `count`, so it runs at the start and then only when `count` has changed.',
  },

  '10 ch-stopwatch': {
    checkOptions: { speed: 10 },
    checks: [
      ['It waits at 0 until you press Start', async t => {
        await t.seconds(3)
        t.button(/start/i)
        t.ok(shownNumber(t) === 0, `After 3 seconds without Start it shows ${shownNumber(t)}.`)
      }],
      ['It counts one a second', async t => {
        await t.click(t.button(/start/i))
        await t.seconds(4)
        t.ok(shownNumber(t) >= 2 && shownNumber(t) <= 6, `4 seconds after Start it shows ${shownNumber(t)}.`)
      }],
      ['Stop stops it, and Start goes on from there at the same pace', async t => {
        await t.click(t.button(/start/i))
        await t.seconds(3)
        await t.click(t.button(/stop/i))
        const stopped = shownNumber(t)
        await t.seconds(4)
        t.ok(stopped > 0 && shownNumber(t) === stopped, `Stopped at ${stopped}, and 4 seconds later it shows ${shownNumber(t)}.`)
        await t.click(t.button(/start/i))
        await t.seconds(3)
        const more = shownNumber(t) - stopped
        t.ok(more >= 1 && more <= 5, `In the next 3 seconds it went up by ${more}.`)
      }],
    ],
    hint: 'The effect depends on `running`. When it is true, start an interval and return a function that clears it. React calls that function before the effect runs again, so Stop only has to set `running` to false.',
    answer: [
      ['main', `  // useEffect: when 'running' is true, start setInterval
  // Return a cleanup that clears the interval`, `  useEffect(() => {
    if (!running) return
    const id = setInterval(() => setSeconds(s => s + 1), 1000)
    return () => clearInterval(id)
  }, [running])`],
      ['main', '{/* Show seconds, Start and Stop buttons */}', `<p style={{ fontSize: '2.5rem', margin: '0 0 12px' }}>{seconds}</p>
      <button onClick={() => setRunning(true)}>Start</button>
      <button onClick={() => setRunning(false)}>Stop</button>`],
    ],
    why: 'Pressing Stop changes `running`, so React first calls the cleanup from last time (`clearInterval`) and then runs the effect again, which leaves at once. `s => s + 1` asks for the newest value: `seconds + 1` would use the number from when the interval was made and stick at 1.',
  },

  '11 ch-post-list': {
    checkOptions: { delay: 600 },
    checks: [
      ['“Loading” shows while the posts are on their way, and goes', async t => {
        t.ok(/loading/i.test(t.text()), 'Nothing says “Loading” before the posts arrive.')
        await t.until(() => !/loading/i.test(t.text()), 'It still says “Loading” after the posts have arrived.')
      }],
      ['The five titles show, each with its id', async t => {
        await t.until(() => t.text().includes('practice post 5'), `The titles don't show. The page says “${t.text()}”.`)
        for (let id = 1; id <= 5; id++) t.ok(new RegExp(`\\b${id}\\b.*practice post ${id}|practice post ${id}\\b.*\\b${id}\\b`).test(t.text()), `Post ${id} is missing its title or id.`)
        t.ok(t.text().match(/\b[1-5]\b/g).length >= 10, 'Show each post\'s id as well as its title.')
      }],
      ['It asks for the posts once', async t => {
        await t.tick()
        await t.until(() => !/loading/i.test(t.text()), 'It never finishes loading.')
        t.ok(t.fetched.length === 1, `It fetched ${t.fetched.length} times. An effect with [] runs once.`)
      }],
    ],
    hint: 'An effect with `[]` runs once, after the first draw. Inside it: `fetch(url)`, then `.json()`, then `setPosts`. Turn `loading` off in `finally`, so it goes off after a failure too.',
    answer: [
      ['main', `  // Fetch https://jsonplaceholder.typicode.com/posts?_limit=5
  // Store in posts state, set loading to false when done`, `  useEffect(() => {
    async function load() {
      try {
        const response = await fetch('https://jsonplaceholder.typicode.com/posts?_limit=5')
        setPosts(await response.json())
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])`],
      ['main', '{/* Show loading message, then list of posts */}', `{loading && <p>Loading...</p>}
      {posts.map(post => (
        <div key={post.id} style={{ background: '#0f172a', padding: '10px', borderRadius: '6px', marginBottom: '8px' }}>
          #{post.id} {post.title}
        </div>
      ))}`],
    ],
    why: 'The component draws at once with an empty list, then again when the answer arrives and `setPosts` runs. Without `[]`, the effect would run after that second draw too, fetch again, draw again, and never stop.',
  },

  '11 ch-user-by-id': {
    checks: [
      ['Nothing is fetched until Load is pressed', async t => {
        t.button(/load/i)
        t.ok(t.fetched.length === 0, 'It fetched before the button was pressed.')
      }],
      ['Loading user 3 shows their name and email', async t => {
        await t.type(t.$('input'), '3')
        await t.click(t.button(/load/i))
        t.ok(/loading/i.test(t.text()), 'Nothing says “Loading” while the user is on the way.')
        await t.until(() => t.text().includes('Clementine Bauch'), `User 3 is Clementine Bauch. The page says “${t.text()}”. Did you use the id that was typed?`)
        t.ok(t.text().includes('clementine@example.com'), 'The email doesn\'t show.')
      }],
      ['“Loading” goes when the user has arrived', async t => {
        const before = t.text()
        await t.click(t.button(/load/i))
        await t.until(() => t.text().includes('Leanne Graham'), 'User 1 is Leanne Graham, and the name doesn\'t show.')
        t.ok(!/loading/i.test(t.text().replace(before, '')), 'It still says “Loading”.')
      }],
    ],
    hint: 'No effect here: the fetch belongs in `loadUser`, because a click starts it. Four steps: loading on, fetch, store the user, loading off. `user` starts as `null`, so only read `user.name` when there is a user.',
    answer: [
      ['main', `    // Fetch https://jsonplaceholder.typicode.com/users/ + id
    // setUser with the result`, `    setLoading(true)
    const response = await fetch('https://jsonplaceholder.typicode.com/users/' + id)
    setUser(await response.json())
    setLoading(false)`],
      ['main', '{/* Input for ID, Load button, display user name + email */}', `<input type="number" min="1" max="10" value={id} onChange={e => setId(e.target.value)} />
      <button onClick={loadUser}>Load</button>
      {loading && <p>Loading...</p>}
      {user && !loading && <p>{user.name}<br />{user.email}</p>}`],
    ],
    why: 'A fetch that answers a click goes in the click\'s own function. An effect is for work that must follow from what is on the screen. `user && …` draws nothing while `user` is `null`: reading `null.name` would crash the page.',
  },

  '12 ch-debounce-fetch': {
    checkOptions: { speed: 2 },
    checks: [
      ['It waits for a pause in the typing', async t => {
        for (const typed of ['L', 'Le', 'Lea']) await t.type(t.$('input'), typed)
        t.ok(t.fetched.length === 0, `It had already fetched ${t.fetched.length} time(s) while the typing was going on.`)
      }],
      ['Three quick letters make one fetch', async t => {
        for (const typed of ['L', 'Le', 'Lea']) await t.type(t.$('input'), typed)
        await t.seconds(1.5)
        t.ok(t.fetched.length === 1, `It fetched ${t.fetched.length} times. The cleanup should cancel the timers of the first two letters.`)
      }],
      ['Only the matching users show', async t => {
        await t.type(t.$('input'), 'Lea')
        await t.until(() => t.text().includes('Leanne Graham'), 'Typing “Lea” should find Leanne Graham.', 2500)
        t.ok(!t.text().includes('Ervin Howell'), 'Ervin Howell shows too, and the name has no “Lea” in it.')
      }],
    ],
    hint: 'The effect depends on `query`. It starts a 500 ms timer and returns a function that clears it. Each new letter runs that cleanup first, so only the last timer ever goes off. The address gives every user: keep the ones whose name includes the search.',
    answer: [
      ['main', `  // useEffect that sets a 500ms setTimeout to fetch users
  // Return clearTimeout(id) as the cleanup
  // When query changes the old timeout is cancelled and a new one starts`, `  useEffect(() => {
    if (!query) { setUsers([]); return }
    const id = setTimeout(async () => {
      const response = await fetch('https://jsonplaceholder.typicode.com/users')
      const everyone = await response.json()
      setUsers(everyone.filter(user => user.name.toLowerCase().includes(query.toLowerCase())))
    }, 500)
    return () => clearTimeout(id)
  }, [query])`],
      ['main', '{/* Render matching users */}', '{users.map(user => <p key={user.id}>{user.name}</p>)}'],
    ],
    why: 'Typing L, e, a runs the effect three times. Before the second run React calls the first one\'s cleanup, which cancels its timer, and so on. Only the last timer gets its 500 ms of quiet, so there is one fetch.',
  },

  '12 ch-countdown': {
    checkOptions: { speed: 20 },
    checks: [
      ['It counts down from 10', async t => {
        await t.seconds(4)
        t.ok(shownNumber(t) < 10 && shownNumber(t) >= 1, `After about 4 seconds it shows ${shownNumber(t) ?? 'no number'}.`)
      }],
      ['It stops at 0', async t => {
        await t.seconds(16)
        t.ok(shownNumber(t) === 0 || /done/i.test(t.text()), `After 16 seconds it shows ${shownNumber(t)}.`)
        t.ok(!/-\d/.test(t.text()), 'It went below 0.')
      }],
      ['Reset starts it again from 10', async t => {
        await t.seconds(14)
        await t.click(t.button(/reset|restart|again/i))
        t.ok(shownNumber(t) >= 7, `Right after Reset it shows ${shownNumber(t) ?? 'no number'}.`)
        await t.seconds(5)
        t.ok(shownNumber(t) >= 1 && shownNumber(t) < 9, `5 seconds after Reset it shows ${shownNumber(t)}.`)
      }],
    ],
    hint: 'Let the effect depend on `count`, and leave it early when `count` is 0: then no interval is started and nothing can go below. What does Reset have to change to make the effect run again?',
    answer: [
      ['main', `  // useEffect: start interval that decrements count each second
  // When count reaches 0, clear the interval
  // Return cleanup function`, `  useEffect(() => {
    if (count === 0) return
    const id = setInterval(() => setCount(c => c - 1), 1000)
    return () => clearInterval(id)
  }, [count])`],
      ['main', "{/* Show count, show 'Done!' when 0, Reset button */}", `<p style={{ fontSize: '2.5rem', margin: '0 0 12px' }}>{count === 0 ? 'Done!' : count}</p>
      <button onClick={() => setCount(10)}>Reset</button>`],
    ],
    why: 'Each tick changes `count`, so the old interval is cleared and a new one made. At 0 the old one is cleared and none is made: that is the stop. Reset sets `count` to 10, which runs the effect again, so it needs no code of its own to restart.',
  },

  '13 ch-focus-ref': {
    checks: [
      ['The button empties the box', async t => {
        await t.type(t.$('input'), 'hello')
        await t.click(t.button(/clear/i))
        t.ok(t.$('input').value === '', `The box still says “${t.$('input').value}”.`)
      }],
      ['The cursor is in the box afterwards', async t => {
        t.$('input').blur()
        await t.click(t.button(/clear/i))
        t.ok(t.doc.activeElement === t.$('input'), 'The input is not focused after the click.')
      }],
    ],
    hint: 'Two halves: `setValue` for the text, because React owns it, and a ref for the focus, because only the real element can do that. The ref has to be attached to the `<input>` before `.current` holds anything.',
    answer: [
      ['main', '  // Create a ref for the input element', '  const inputRef = useRef(null)'],
      ['main', '    // Clear the value and focus the input', "    setValue('')\n    inputRef.current.focus()"],
      ['main', '        <input\n          value={value}', '        <input\n          ref={inputRef}\n          value={value}'],
    ],
    why: '`ref={inputRef}` makes React put the real input element in `inputRef.current`. Focus isn\'t something you can describe in JSX: it is an action on that element. The text is still changed through state, because the box shows whatever `value` holds.',
  },

  '13 ch-render-counter': {
    checks: [
      ['It starts by counting the first draw', t => t.ok(numberAfter(t, 'Render count') === 1, `It shows ${numberAfter(t, 'Render count') ?? 'nothing'} at the start. The first draw is number 1.`)],
      ['Each click adds exactly one', async t => {
        const seen = []
        for (let i = 0; i < 3; i++) {
          await t.click(t.button(/increment/i))
          seen.push(numberAfter(t, 'Render count'))
        }
        t.ok(seen.join() === '2,3,4', `After three clicks it showed ${seen.join(', ')}. It should be 2, 3, 4.`)
      }],
      ['The count is in a ref, not in state', t => t.ok(/useRef\(/.test(t.code()) && t.code().match(/useState\(/g).length === 1, 'Use useRef for the render count, and keep the one useState for the counter.')],
    ],
    hint: 'A ref is a box with one slot, `.current`, that lasts from one draw to the next. Changing the slot doesn\'t cause a draw. Add 1 to it in the body of the function, above the `return`.',
    answer: [
      ['main', `  // Create a ref to count renders
  // Increment it at the TOP of the function (not in useEffect)`, '  const renderCount = useRef(0)\n  renderCount.current++'],
      ['main', '{/* show renderCount.current */}', '{renderCount.current}'],
    ],
    why: 'With state, adding 1 while drawing would ask for another draw, which would add 1 again, for ever. A ref keeps its value without asking for a draw, so it can watch without disturbing. Changing a ref while drawing is fine for measuring like this, but real features should do it in an effect or an event.',
  },

  '14 ch-use-toggle': {
    checks: [
      ['The three switches show, all with ON or OFF', t => {
        for (const label of ['Notifications', 'Dark Mode', 'Auto-save']) t.withText(new RegExp(label, 'i'))
        t.ok(t.buttons(/^(ON|OFF)$/).length === 3, `There are ${t.buttons(/^(ON|OFF)$/).length} switches.`)
      }],
      ['Each switch flips by itself', async t => {
        const states = () => t.buttons().map(button => t.text(button))
        t.ok(states().length === 3, 'There should be three switches.')
        for (let i = 0; i < 3; i++) {
          const before = states()
          await t.click(t.buttons()[i])
          const changed = states().map((state, j) => state !== before[j])
          t.ok(changed.every((did, j) => did === (j === i)), `Clicking switch ${i + 1} changed ${changed.filter(Boolean).length} of them.`)
        }
      }],
      ['useToggle is called three times', t => t.ok(t.code().replace(/function useToggle/, '').match(/useToggle\(/g)?.length === 3, 'Call useToggle once for each switch in App.')],
    ],
    hint: 'The hook holds one `useState` and returns an array of two things: the value, and a function that flips it. In `App`, `const [dark, toggleDark] = useToggle()` works just like `useState` does.',
    answer: [
      ['main', '  // Return [value, toggleFn]', '  const [on, setOn] = useState(initial)\n  return [on, () => setOn(value => !value)]'],
      ['main', '  // Use useToggle 3 times for independent switches', '  const [notifications, toggleNotifications] = useToggle(true)\n  const [dark, toggleDark] = useToggle()\n  const [autoSave, toggleAutoSave] = useToggle()'],
      ['main', '{/* Three Switch components, each driven by useToggle */}', `<Switch label="Notifications" value={notifications} onToggle={toggleNotifications} />
        <Switch label="Dark Mode" value={dark} onToggle={toggleDark} />
        <Switch label="Auto-save" value={autoSave} onToggle={toggleAutoSave} />`],
    ],
    why: 'A hook shares code, not state. Each call to `useToggle` makes its own `useState`, so the three switches have the same behaviour and separate values.',
  },

  '14 ch-use-fetch': {
    checks: [
      ['“Loading” shows first, then the todo\'s title', async t => {
        t.ok(/loading/i.test(t.text()), 'Nothing says “Loading” before the todo arrives.')
        await t.until(() => t.text().includes('practice todo 1'), `The title doesn't show. The page says “${t.text()}”.`)
        t.ok(!/loading/i.test(t.text()), 'It still says “Loading”.')
      }, { delay: 600 }],
      ['A failed fetch shows an error', async t => {
        await t.until(() => /error|fail|wrong|could/i.test(t.text()), 'With the network off, the page shows no error.')
        t.ok(!/loading/i.test(t.text()), 'It still says “Loading” after the fetch failed.')
      }, { offline: true }],
    ],
    hint: 'Three `useState` calls and one effect that depends on `url`. `try` sets the data, `catch` sets the error, and `finally` ends the loading either way. In `App`, `data` is `null` until it arrives.',
    answer: [
      ['main', `  // Return { data, loading, error }
  // Fetch the url on mount, track loading and error states`, `  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const response = await fetch(url)
        setData(await response.json())
      } catch (problem) {
        setError(problem)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [url])

  return { data, loading, error }`],
      ['main', '{/* Show loading, error, or data.title */}', `{loading && <p style={{ color: '#94a3b8' }}>Loading...</p>}
        {error && <p style={{ color: '#ef4444' }}>Error: {error.message}</p>}
        {data && <p style={{ color: '#f1f5f9' }}>{data.title}</p>}`],
    ],
    why: 'The hook hides how the data is fetched and hands back the three facts a page needs. Any component can now fetch in one line, and when `setData` runs inside the hook, the component that called it is drawn again.',
  },

  '15 ch-theme-context': {
    checks: [
      ['The button changes the card\'s colours', async t => {
        const look = () => t.all('#root div').map(box => t.style(box, 'background-color') + t.style(box, 'color')).join()
        const before = look()
        await t.click(t.button())
        t.settle()
        t.ok(look() !== before, 'After a click no box on the page has different colours.')
      }],
      ['The button itself is themed too', async t => {
        const look = () => t.style(t.button(), 'background-color') + t.style(t.button(), 'color')
        const before = look()
        await t.click(t.button())
        t.settle()
        t.ok(look() !== before, 'The button looks the same in both themes.')
      }],
      ['A second click brings the first theme back', async t => {
        const look = () => t.all('#root *').map(element => t.style(element, 'background-color')).join()
        const before = look()
        await t.click(t.button())
        const changed = look()
        await t.click(t.button())
        t.settle()
        t.ok(changed !== before && look() === before, 'After two clicks the page should look as it did at the start.')
      }],
    ],
    hint: 'The provider holds `isDark` and builds one object from it, with the colours and the `toggle` function in it. `Card` and `ToggleButton` both call `useTheme()` and read what they need.',
    answer: [
      ['main', `  // TODO: useState for isDark
  // Build theme = { bg, text, accent, toggle }
  // Return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>`, `  const [isDark, setIsDark] = useState(true)
  const colors = isDark
    ? { bg: '#1e293b', text: '#f1f5f9', accent: '#38bdf8' }
    : { bg: '#f8fafc', text: '#0f172a', accent: '#1d4ed8' }
  const theme = { ...colors, toggle: () => setIsDark(dark => !dark) }
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>`],
      ['main', `  // TODO: use theme colors for background and text
  return <div>Card</div>`, `  const theme = useTheme()
  return <div style={{ background: theme.bg, color: theme.text, padding: '20px', marginTop: '12px' }}>Card</div>`],
      ['main', `  // TODO: call theme.toggle on click
  return <button>Toggle Theme</button>`, `  const theme = useTheme()
  return <button onClick={theme.toggle} style={{ background: theme.accent, color: theme.bg }}>Toggle Theme</button>`],
    ],
    why: 'When `isDark` changes, the provider gives a new `value`, and React draws every component that called `useContext` again. `App`, in the middle, passes nothing along and doesn\'t know there is a theme.',
  },

  '15 ch-user-context': {
    checks: [
      ['The badge shows the name and role from the provider', t => {
        for (const field of ['name', 'role']) {
          const value = t.code().match(new RegExp(`\\b${field}:\\s*(['"\`])(.+?)\\1`))?.[2]
          t.ok(value, `The provider's value has no ${field} in it yet.`)
          t.ok(t.text().includes(value), `The page doesn't show the ${field}, “${value}”.`)
        }
      }],
      ['Section and Panel are passed nothing', t => t.ok(!/<(Section|Panel|UserBadge)\s+[\w{]/.test(t.code()), 'Take the props off: the badge should read the context itself.')],
      ['The badge reads the context', t => t.ok(/useContext\(\s*UserContext\s*\)/.test(t.code()), 'UserBadge should call useContext(UserContext).')],
    ],
    hint: 'The provider goes round everything that may need the user, with the object as its `value`. `useContext(UserContext)` then returns that same object, however deep the component is.',
    answer: [
      ['main', `  // TODO: useContext(UserContext) to get name and role
  return <div>UserBadge</div>`, "  const { name, role } = useContext(UserContext)\n  return <div style={{ color: '#f1f5f9' }}>{name} ({role})</div>"],
      ['main', "  // TODO: wrap Section in UserContext.Provider with value={{ name: '...', role: '...' }}\n", ''],
      ['main', '      <Section />\n', "      <UserContext.Provider value={{ name: 'Alex', role: 'Editor' }}>\n        <Section />\n      </UserContext.Provider>\n"],
    ],
    why: '`useContext` looks up through the parents for the nearest `UserContext.Provider` and returns its `value`. `Section` and `Panel` are in between, but nothing passes through their props, so they never need to change when the user does.',
  },

  '16 ch-todo-reducer': {
    checks: [
      ['Adding shows the new todos', async t => {
        await addTodos(t)
        t.ok(t.text().includes('Milk') && t.text().includes('Bread'), `After adding Milk and Bread the page says “${t.text()}”.`)
      }],
      ['Clicking a todo strikes it through, and clicking again undoes it', async t => {
        await addTodos(t)
        const flip = async () => t.click(t.find('input[type=checkbox]', rowOf(t, 'Milk')) ?? t.withText('Milk'))
        await flip()
        t.ok(isStruck(t, t.withText('Milk')), 'Clicking Milk (or its checkbox) doesn\'t strike it through.')
        t.ok(!isStruck(t, t.withText('Bread')), 'Bread was struck through as well.')
        await flip()
        t.ok(!isStruck(t, t.withText('Milk')), 'A second click should take the line away.')
      }],
      ['Each todo\'s delete button removes only that one', async t => {
        await addTodos(t)
        const buttons = [...rowOf(t, 'Milk').querySelectorAll('button')]
        await t.click(buttons.find(button => /delete|remove|×|✕|✖|^x$/i.test(t.text(button))) ?? buttons.at(-1))
        t.ok(!t.text().includes('Milk') && t.text().includes('Bread'), `After deleting Milk the page says “${t.text()}”.`)
      }],
    ],
    hint: 'A reducer never changes `state`: it returns a new object. Adding is a copy with one more, deleting is `filter`, and toggling is `map` with a changed copy of the one that matches. In the list, a click dispatches `{ type, payload: todo.id }`.',
    answer: [
      ['main', `      // TODO: add { id: Date.now(), text: action.payload, done: false }
      return state`, '      return { todos: [...state.todos, { id: Date.now(), text: action.payload, done: false }] }'],
      ['main', `      // TODO: flip done for the matching id
      return state`, '      return { todos: state.todos.map(todo => (todo.id === action.payload ? { ...todo, done: !todo.done } : todo)) }'],
      ['main', `      // TODO: remove item with matching id
      return state`, '      return { todos: state.todos.filter(todo => todo.id !== action.payload) }'],
      ['main', '{/* TODO: render state.todos — strikethrough done items, delete button each */}', `{state.todos.map(todo => (
        <div key={todo.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}>
          <span
            onClick={() => dispatch({ type: 'TOGGLE_TODO', payload: todo.id })}
            style={{ cursor: 'pointer', textDecoration: todo.done ? 'line-through' : 'none' }}
          >
            {todo.text}
          </span>
          <button onClick={() => dispatch({ type: 'DELETE_TODO', payload: todo.id })}>Delete</button>
        </div>
      ))}`],
    ],
    why: 'The buttons only say what happened: “toggle number 7”. How the state changes is in one function that you can read from top to bottom. It returns new arrays and objects because React compares old and new: change the old one in place and React sees no difference and draws nothing.',
  },

  '16 ch-bank-reducer': {
    checks: [
      ['Deposit 100, withdraw 30: $70', async t => {
        await move(t, 100, 'Deposit')
        t.ok(/\$100\b/.test(t.text()), 'After a deposit of 100 the balance should be $100.')
        await move(t, 30, 'Withdraw')
        t.ok(/\$70\b/.test(t.text()), 'After taking out 30 the balance should be $70.')
      }],
      ['Taking out too much changes nothing and says so in red', async t => {
        await move(t, 50, 'Deposit')
        t.ok(!redText(t), 'A red message shows before anything has gone wrong.')
        await move(t, 80, 'Withdraw')
        t.ok(/\$50\b/.test(t.text()), 'The balance should still be $50.')
        t.ok(redText(t), 'There is no message in red.')
      }],
      ['The next good deposit takes the message away', async t => {
        await move(t, 80, 'Withdraw')
        t.ok(redText(t), 'There is no message in red after taking out too much.')
        await move(t, 10, 'Deposit')
        t.ok(!redText(t), 'The message is still there after a deposit that worked.')
      }],
      ['Reset clears the balance and the message', async t => {
        await move(t, 50, 'Deposit')
        await move(t, 80, 'Withdraw')
        await t.click(t.button('Reset'))
        t.ok(/\$0\b/.test(t.text()) && !redText(t), 'After Reset the balance should be $0, with no message.')
      }],
    ],
    hint: 'Each case returns a whole new state with both fields: the balance and the error. A case that goes well sets the error to an empty string. In the page, `state.error && …` shows it only when there is one.',
    answer: [
      ['main', `      // TODO: add payload to balance, clear error
      return state`, "      return { balance: state.balance + action.payload, error: '' }"],
      ['main', `      // TODO: if balance < payload, set error; else subtract
      return state`, "      if (state.balance < action.payload) return { ...state, error: 'There is not enough money in the account.' }\n      return { balance: state.balance - action.payload, error: '' }"],
      ['main', `      // TODO: return initial state
      return state`, "      return { balance: 0, error: '' }"],
      ['main', '{/* TODO: show state.error in red if it exists */}', "{state.error && <p style={{ color: '#ef4444' }}>{state.error}</p>}"],
    ],
    why: 'The rule “never below zero” is inside the reducer, the only place that can change the balance, so no button can get round it. Balance and error change together in one step, so the page can never show a new balance with an old message.',
  },
}

async function addTodos(t) {
  for (const todo of ['Milk', 'Bread']) {
    await t.type(t.$('input'), todo)
    await t.click(t.button('Add'))
  }
}

async function move(t, amount, button) {
  await t.type(t.$('input'), String(amount))
  await t.click(t.button(button))
}

const redText = t => t.all('#root *').some(element => !element.closest('button') && !element.children.length && t.text(element) && t.colour(element) === 'red')
