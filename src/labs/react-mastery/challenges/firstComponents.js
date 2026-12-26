// Lessons s01–s03 and 01–04: elements, components, props and lists. The shape of an entry is ChallengeHelp in
// src/components/lesson/player/lessonSeries.ts; what `t` can do is in pageTools.js beside it.
import { isStruck, noKeyWarning } from './shared.js'

const decrementChecks = [
  ['There are two buttons', t => t.ok(t.buttons().length === 2, `The page has ${t.buttons().length} button(s).`)],
  ['The new one takes 1 off, and Increment still adds 1', async t => {
    const other = t.buttons().find(button => !/increment/i.test(t.text(button)))
    t.ok(other, 'There is no button besides Increment.')
    await t.click(t.button(/increment/i))
    await t.click(t.button(/increment/i))
    await t.click(other)
    t.ok(/Count:\s*1\b/.test(t.text()), `After two clicks on Increment and one on yours, the page says “${t.text(t.$('h2'))}”, not “Count: 1”.`)
  }],
]

export default {
  's1 ch-raw-react': {
    checks: decrementChecks,
    hint: 'The parent `div` already has two children, separated by commas. A third is one more `React.createElement(…)` after the first button. What does its `onClick` have to pass to `setCount`?',
    answer: [['main', `      'Increment'
    )
    
    // TODO: Add a second button here that calls setCount(count - 1)
`, `      'Increment'
    ),

    React.createElement(
      'button',
      {
        onClick: () => setCount(count - 1),
        style: { padding: '8px 16px', cursor: 'pointer' }
      },
      'Decrement'
    )
`]],
    why: 'Everything after the second argument of `createElement` is a child, so a comma and another call puts a second button in the `div`. Its `onClick` is a function, not a call: React runs it on each click, and `setCount` makes React draw the component again with the new count.',
  },

  's3 challenge-1': {
    checks: decrementChecks,
    hint: 'Copy the Increment button and change two things: what it says and what it passes to `setCount`.',
    answer: [['main', '{/* ADD DECREMENT BUTTON HERE */}', `<button
          onClick={() => setCount(count - 1)}
          style={{
            padding: '10px 20px',
            backgroundColor: '#ef4444',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer'
          }}
        >
          Decrement
        </button>`]],
    why: 'Both buttons set the same piece of state. You never change the text on the page yourself: `setCount` stores the new number, React calls `Counter` again, and `{count}` is read afresh.',
  },

  '01 ch-jsx-basics': {
    checks: [
      ['At least two badges show, each with a background colour', t => {
        const badges = t.all('#root span').filter(span => t.text(span) && t.colour(span, 'background-color') !== 'none')
        t.ok(badges.length >= 2, `There are ${badges.length} spans with text and a background colour.`)
      }],
      ['The badges have different words and different colours', t => {
        const badges = t.all('#root span').filter(span => t.text(span))
        t.ok(new Set(badges.map(badge => t.text(badge))).size >= 2, 'They all say the same thing. The words should come from the label prop.')
        t.ok(new Set(badges.map(badge => t.style(badge, 'background-color'))).size >= 2, 'They all have the same background. It should come from the color prop.')
      }],
    ],
    hint: 'Inside `style={{ … }}` you can use the prop itself as a value, with no quotes: `backgroundColor: color`. Between the tags, a variable needs curly braces.',
    answer: [
      ['main', `  // Return a span styled with backgroundColor: color
  // Show the label text inside`, `  return (
    <span style={{ backgroundColor: color, color: 'white', padding: '4px 12px', borderRadius: '999px' }}>
      {label}
    </span>
  )`],
      ['main', '{/* Render two Badge components with different label and color props */}', `<Badge label="New" color="#3b82f6" />
      <Badge label="Sale" color="#ef4444" />`],
    ],
    why: '`Badge` runs once for each `<Badge />`, with that tag\'s own `label` and `color`. One description of a badge gives as many different badges as you like.',
  },

  '01 ch-expressions': {
    checks: [
      ['The three topics are a bulleted list', t => {
        const items = t.all('#root ul li').map(item => t.text(item))
        t.ok(items.join() === 'React,JSX,Components', `The list items are: ${items.join(', ') || 'none'}.`)
      }],
      noKeyWarning,
      ['The list is built from the array', t => t.ok(/items\s*\.map\(/.test(t.code()), 'Make the <li> elements with items.map(…), so a fourth topic would show by itself.')],
    ],
    hint: '`items.map(…)` turns each word into an `<li>`. It goes inside the `<ul>`, in curly braces because it is JavaScript. Which attribute does React need on each `<li>`?',
    answer: [['main', `{/* Render items as an unordered list */}
      {/* Each <li> needs a key prop */}`, `<ul>
        {items.map(item => <li key={item}>{item}</li>)}
      </ul>`]],
    why: '`map` returns an array of three `<li>` elements, and JSX draws an array by drawing each thing in it. The `key` is how React tells the items apart when the list changes. The words are all different, so each word can be its own key.',
  },

  '02 ch-card-component': {
    checks: [
      ['Three cards show, each with a heading and a paragraph', t => {
        const [headings, texts] = ['h3', 'p'].map(tag => t.all(`#root ${tag}`).filter(element => t.text(element)).length)
        t.ok(headings === 3 && texts >= 3, `There are ${headings} h3 headings and ${texts} paragraphs.`)
      }],
      ['App uses <Card /> three times', t => t.ok(t.code().match(/<Card\b/g)?.length === 3, 'Write the heading and paragraph once, inside Card, and use <Card /> three times.')],
    ],
    hint: '`Card` returns one `<div>` with the `<h3>` and the `<p>` in it. Then `<Card />` in `App` stands for all of that.',
    answer: [
      ['main', `  // Return a styled div with an h3 title and a p description
  // Hardcode the text for now — props come next lesson`, `  return (
    <div style={{ background: '#0f172a', padding: '16px', borderRadius: '10px' }}>
      <h3 style={{ color: '#38bdf8', margin: '0 0 6px' }}>Fast delivery</h3>
      <p style={{ color: '#94a3b8', margin: 0 }}>Your order arrives the next day.</p>
    </div>
  )`],
      ['main', '{/* Render three Card components here */}', `<Card />
      <Card />
      <Card />`],
    ],
    why: 'Each `<Card />` makes React call the `Card` function, so the markup is written once and drawn three times. They all say the same thing because nothing is passed in yet. That is the gap props fill in the next lesson.',
  },

  '02 ch-layout-components': {
    checks: [
      ['Three parts are stacked, each with its own background and some text', t => {
        const parts = t.all('#root *').map(element => [...element.children]).find(children =>
          children.length === 3 && children.every(child => t.text(child) && t.style(child, 'background-color') !== 'rgba(0, 0, 0, 0)'))
        t.ok(parts, 'I can\'t find three boxes in a row in the page that each have text and a background colour.')
        t.ok(new Set(parts.map(part => t.style(part, 'background-color'))).size === 3, 'Two of the parts have the same background colour.')
        t.ok(t.box(parts[0]).bottom <= t.box(parts[1]).top + 1 && t.box(parts[1]).bottom <= t.box(parts[2]).top + 1, 'The parts are not one below another.')
      }],
      ['App is made of <Header />, <Main /> and <Footer />', t => {
        for (const name of ['Header', 'Main', 'Footer']) t.ok(new RegExp(`<${name}\\b`).test(t.code()), `App doesn't use <${name} />.`)
      }],
    ],
    hint: 'Each function needs a `return`: without one the component draws nothing. A `<div>` is as wide as its parent, so three of them stack without any extra styles.',
    answer: [
      ['main', '  // A top bar with your app name', '  return <div style={{ background: \'#1e3a5f\', color: \'white\', padding: \'16px\' }}>My App</div>'],
      ['main', '  // A content area — just some placeholder text', '  return <div style={{ background: \'#1e293b\', color: \'#cbd5e1\', padding: \'32px 16px\' }}>The main content goes here.</div>'],
      ['main', '  // A footer with a copyright line or similar', '  return <div style={{ background: \'#020617\', color: \'#64748b\', padding: \'12px 16px\' }}>© My App</div>'],
      ['main', '{/* Compose Header, Main, Footer here */}', `<Header />
      <Main />
      <Footer />`],
    ],
    why: '`App` now reads like an outline of the page, and each part can change without touching the others. They stack because a `div` is a block: it takes the whole width, so the next one starts below it.',
  },

  '03 ch-alert-component': {
    checks: [
      ['Both messages show', t => { t.withText('Your changes have been saved.'); t.withText('Something went wrong. Please try again.') }],
      ['The success alert is green', t => {
        const tones = t.tones(t.withText('Your changes have been saved.'))
        t.ok(tones.includes('green') && !tones.includes('red'), `Its colours are: ${tones.join(', ')}.`)
      }],
      ['The error alert is red', t => {
        const tones = t.tones(t.withText('Something went wrong.'))
        t.ok(tones.includes('red') && !tones.includes('green'), `Its colours are: ${tones.join(', ')}.`)
      }],
    ],
    hint: 'Make an object whose keys are the two types and whose values are colours. `colors[type]` then picks the right one, because `type` holds the key.',
    answer: [['main', `  // Map type to colors
  // Return a styled div with the message`, `  const colors = { success: '#10b981', error: '#ef4444' }
  return (
    <div style={{ background: colors[type], color: 'white', padding: '12px 16px', borderRadius: '8px' }}>
      {message}
    </div>
  )`]],
    why: '`type` is \'success\' in one alert and \'error\' in the other, so `colors[type]` reads a different entry each time. A third kind of alert would need one more line in the object and no new `if`.',
  },

  '03 ch-button-component': {
    checks: [
      ['There are three buttons, one of them switched off', t => {
        t.ok(t.buttons().length === 3, `There are ${t.buttons().length} buttons.`)
        t.ok(t.buttons().filter(button => button.disabled).length === 1, 'Exactly one button should have the disabled attribute.')
      }],
      ['Clicking one of them counts up', async t => {
        for (const button of t.buttons().filter(button => !button.disabled)) await t.click(button)
        t.ok(/Clicked: [1-9]/.test(t.text()), 'After a click on every working button the page still says “Clicked: 0”.')
      }],
      ['The switched-off button looks different', t => {
        const look = button => ['background-color', 'color', 'opacity'].map(name => t.style(button, name)).join()
        const off = t.buttons().find(button => button.disabled)
        t.ok(off, 'No button is disabled yet.')
        t.ok(t.buttons().every(button => button === off || look(button) !== look(off)), 'It has the same colours as a working button, so nobody can see it is off.')
      }],
    ],
    hint: 'Pass the props on to a real `<button>`: `onClick={onClick}` and `disabled={disabled}`. For the look, `disabled ? … : …` works inside the style object.',
    answer: [
      ['main', `  // Style differently when disabled
  // Use the disabled attribute on <button>`, `  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        background: disabled ? '#475569' : '#3b82f6',
        color: disabled ? '#94a3b8' : 'white',
        border: 'none', padding: '10px 18px', borderRadius: '6px',
        cursor: disabled ? 'not-allowed' : 'pointer',
      }}
    >
      {label}
    </button>
  )`],
      ['main', '{/* Render 3 Button instances: normal, click-counter, disabled */}', `<Button label="Save" onClick={() => console.log('Saved')} />
      <Button label="Count a click" onClick={() => setCount(c => c + 1)} />
      <Button label="Not available" onClick={() => setCount(c => c + 1)} disabled />`],
    ],
    why: '`Button` doesn\'t know what its click does: it is handed a function and passes it on, so the same component can save, count or anything else. The browser itself ignores clicks on a `disabled` button. The grey only tells people so.',
  },

  '04 ch-task-list': {
    checks: [
      ['All four tasks show', t => { for (const name of ['Buy groceries', 'Write tests', 'Fix bug', 'Update README']) t.withText(name) }],
      ['Only the finished ones are struck through', t => {
        for (const [name, done] of [['Buy groceries', true], ['Write tests', false], ['Fix bug', true], ['Update README', false]]) {
          t.ok(isStruck(t, t.withText(name)) === done, `“${name}” ${done ? 'is done, so it should be' : 'is not done, so it should not be'} struck through.`)
        }
      }],
      noKeyWarning,
    ],
    hint: 'Inside `map`, `task.done` is true or false for that one task. A style value can be a choice: `task.done ? … : …`. Which field is different for every task and so makes a good key?',
    answer: [['main', '{/* Map over tasks, key on each, strikethrough if done */}', `{tasks.map(task => (
          <div key={task.id} style={{ color: '#e2e8f0', textDecoration: task.done ? 'line-through' : 'none' }}>
            {task.name}
          </div>
        ))}`]],
    why: 'The function you give `map` runs once per task, so `task.done` is asked afresh for each row. The key is `task.id` because two tasks could have the same name, but never the same id.',
  },

  '04 ch-filtered-list': {
    checks: [
      ['At least five items show at the start', t => t.ok(names(t).length >= 5, `There are ${names(t).length} items.`)],
      ['Typing keeps only the matching items, in capitals or not', async t => {
        const before = names(t)
        t.ok(before.length, 'There are no items to search.')
        await t.type(t.$('input'), before[0].toUpperCase())
        const after = names(t)
        t.ok(after.includes(before[0]), `Typing “${before[0].toUpperCase()}” should still find “${before[0]}”.`)
        t.ok(after.length < before.length, 'Typing a name leaves the whole list on the page.')
      }],
      ['“No results” shows only when nothing matches', async t => {
        t.ok(!/no results/i.test(t.text()), 'It shows before anything is typed.')
        await t.type(t.$('input'), 'zzzz')
        t.ok(/no results/i.test(t.text()), 'Typing “zzzz” should show “No results”.')
      }],
      noKeyWarning,
    ],
    hint: 'Turn both sides into small letters before you compare them, then ask `includes`. An empty search is inside every word, so at the start everything matches. For the message, look at `filtered.length`.',
    answer: [
      ['main', '    // Add at least 5 items here', "    'Apple', 'Banana', 'Cherry', 'Grape', 'Mango', 'Orange',"],
      ['main', 'const filtered = []', 'const filtered = items.filter(item => item.toLowerCase().includes(query.toLowerCase()))'],
      ['main', `{/* Render filtered items with keys */}
      {/* Show a "No results" message when filtered is empty */}`, `{filtered.map(item => <div key={item} style={{ color: '#e2e8f0', padding: '4px 0' }}>{item}</div>)}
      {filtered.length === 0 && <p style={{ color: '#94a3b8' }}>No results</p>}`],
    ],
    why: 'Only the search text is state. Each keystroke draws the component again, and `filtered` is worked out from `items` and `query` on the way, so the two can never disagree. The original list is never changed.',
  },
}

const names = t => t.all('#root *').filter(element => !element.children.length && t.text(element) && !/no results/i.test(t.text(element))).map(element => t.text(element))
