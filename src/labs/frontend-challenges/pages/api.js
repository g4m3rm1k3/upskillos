const TASKS = [{ id: 1, title: 'Feed the goats' }, { id: 2, title: 'Mend the <i>gate</i>' }, { id: 3, title: 'Averyveryveryveryveryveryveryveryverylongwordwithoutaspace' }]
const ADDRESS = 'https://jsonplaceholder.typicode.com/todos?_limit=5'
const POSTS = 'https://jsonplaceholder.typicode.com/posts?_limit=4'

const shows = `async t => {
  await t.press(t.one('button'))
  await t.pause(250)
  if (!t.requests.length) return 'Pressing the button asks for nothing.'
  const cards = t.all('main > *')
  if (cards.length !== 3) return 'The server sent 3 things, and there are ' + cards.length + ' on the page. Put them directly inside main.'
  return t.says('Feed the goats') || 'The titles are not on the page.'
}`
const SHOWS = { text: 'Pressing the button puts one card in main for everything the server sends.', respond: { body: TASKS }, run: { toString: () => shows } }
const SAFE = { text: 'HTML in a title is shown as plain text, and a very long word does not make the page scroll sideways.', at: [360], respond: { body: TASKS }, run: async t => {
  await t.press(t.one('button'))
  await t.pause(250)
  if (!t.says('gate')) return 'The titles are not on the page.'
  if (t.all('main i').length) return 'The title was run as HTML. Use textContent.'
  return !t.scrollsSideways() || 'The page scrolls sideways.'
} }
const WAITS = { text: 'It says that it is loading while it waits, and pressing twice does not show everything twice.', respond: { body: TASKS }, run: async t => {
  const button = t.one('button')
  button.click()
  await t.pause(15)
  if (!t.one('[role="status"]').innerText.trim()) return 'Nothing in role="status" while it waits.'
  await t.pause(250)
  await t.press(button)
  await t.pause(250)
  return t.all('main > *').length === 3 || `After two presses there are ${t.all('main > *').length} cards.`
} }
const EMPTY = { text: 'An empty list gets a message of its own.', respond: { body: [] }, run: async t => {
  t.one('button').click()
  await t.pause(15)
  const waiting = t.one('[role="status"]').innerText.trim()
  await t.pause(250)
  const after = t.one('[role="status"]').innerText.trim()
  if (!after) return 'There is no message.'
  return after !== waiting || `It still says "${after}".`
} }
const failure = `async t => {
  t.one('button').click()
  await t.pause(15)
  const waiting = t.one('[role="status"]').innerText.trim()
  await t.pause(250)
  const after = t.one('[role="status"]').innerText.trim()
  if (!after || after === waiting) return 'It never says that something went wrong.'
  return !t.one('button').disabled || 'The button stays off, so nobody can try again.'
}`
const OFFLINE = { text: 'Without a connection it says so, and you can try again.', respond: 'offline', run: { toString: () => failure } }
const BROKEN = { text: 'The same when the server answers with an error.', respond: { status: 500, body: {} }, run: { toString: () => failure } }

export default [
  {
    id: 'farm-jobs', page: 'api', level: 'Guided', title: 'Jobs on the farm',
    brief: 'The page is ready and the list is empty. First show one job of your own, then get them from a server. The last part needs an internet connection.',
    starter: {
      html: '<h1>Jobs today</h1>\n<button>Get the jobs</button>\n<p role="status"></p>\n<main>\n</main>',
      css: 'body {\n  margin: 0;\n  padding: 24px;\n  font-family: system-ui, sans-serif;\n  background: #ffedd5;\n}\n\nmain {\n  display: grid;\n  gap: 10px;\n}\n\narticle {\n  padding: 14px;\n  background: white;\n  border-radius: 10px;\n  overflow-wrap: anywhere;\n}',
      js: "const main = document.querySelector('main')\nconst message = document.querySelector('[role=\"status\"]')",
    },
    tasks: [
      { file: 'js', add: 'function showJob(job) {', do: 'Write a function called showJob. It gets one job as a parameter called job.', hint: 'The word function, a name, the parameter in brackets, and curly braces.', read: 'api/card' },
      { file: 'js', add: "const card = document.createElement('article')", do: 'Inside, make an article and call it card.', hint: 'The document makes new elements.', read: 'api/card' },
      { file: 'js', add: 'card.textContent = job.title', do: 'Give it the title of the job as its words.', hint: 'The job is an object, and title is one of its properties. A dot gets you there.', read: 'api/card' },
      { file: 'js', add: 'main.append(card)', do: 'Put it in main.', hint: 'The parent takes the child.', read: 'api/card' },
      { file: 'js', add: 'async function load() {', do: 'Below that function, write another one called load that will have to wait for things. It has no parameters.', hint: 'One word in front of function says that it waits.', read: 'api/fetch' },
      { file: 'js', add: "message.textContent = 'Loading…'", do: "Inside, say 'Loading…' first. The dots are one character: copy it from here.", hint: 'message is already found for you.', read: 'api/waiting' },
      { file: 'js', add: 'main.replaceChildren()', do: 'Empty main.', hint: 'Replace its children with nothing.', read: 'api/waiting' },
      { file: 'js', add: `const response = await fetch('${ADDRESS}')`, do: `Ask for ${ADDRESS}, wait for it, and call the answer response.`, hint: 'The function that asks takes the address as a text. The word for waiting goes in front of it.', read: 'api/fetch' },
      { file: 'js', add: 'const jobs = await response.json()', do: 'Turn the answer into data, and call it jobs. This takes a moment too.', hint: 'The response has a method named after the format. Wait for it.', read: 'api/fetch' },
      { file: 'js', add: 'for (const job of jobs) showJob(job)', do: 'Show every job, with a loop on one line.', hint: 'for...of, without curly braces, and then a call to your function.', read: 'api/all' },
      { file: 'js', add: "message.textContent = jobs.length + ' jobs'", do: "Then say how many there are, followed by ' jobs'.", hint: 'An array knows its own length. Join it with the text.', read: 'api/waiting' },
      { file: 'js', add: "document.querySelector('button').addEventListener('click', load)", do: 'Below the function, run load when the button is clicked. Hand over the function by its name.', hint: 'No arrow function is needed, and no brackets after load.', read: 'api/fetch' },
    ],
    help: [['Function', 'api', 'card'], ['Fetch', 'api', 'fetch'], ['Waiting', 'api', 'waiting']],
  },
  {
    id: 'notice-board', page: 'api', level: 'Brief', title: 'Village notice board',
    brief: `Make a button that gets notices from ${POSTS} and shows the title of each one in main. Be ready for a slow connection, no connection, an error, and no notices at all. Put your messages in an element with role="status".`,
    tests: [SHOWS, SAFE, WAITS, EMPTY, OFFLINE, BROKEN],
    help: [['Cards from data', 'api', 'card'], ['Fetch', 'api', 'fetch'], ['Waiting and empty', 'api', 'waiting'], ['Errors', 'api', 'errors']],
  },
  {
    id: 'postcards', page: 'api', level: 'Match it', title: 'Postcards',
    brief: `Start from nothing and match the goal. It gets its words from ${POSTS}, and each card shows the title and the body. Colors: page #fdf4ff, cards white with a line of #a21caf on the left, button #a21caf.`,
    target: {
      html: '<h1>Postcards</h1>\n<button>Empty the mailbox</button>\n<p role="status"></p>\n<main>\n</main>',
      css: '* { box-sizing: border-box; }\nbody { margin: 0; padding: 32px; font-family: system-ui, sans-serif; color: #4a044e; background: #fdf4ff; }\nbutton { padding: 12px 18px; border: 0; border-radius: 8px; background: #a21caf; color: white; font: inherit; }\nbutton:disabled { opacity: 0.5; }\nmain { display: grid; gap: 16px; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); }\narticle { padding: 18px; border-left: 6px solid #a21caf; background: white; overflow-wrap: anywhere; }\nh2 { margin: 0 0 8px; font-size: 18px; }\narticle p { margin: 0; }',
      js: `const main = document.querySelector('main')\nconst message = document.querySelector('[role="status"]')\nconst button = document.querySelector('button')\nfunction show(post) {\n  const card = document.createElement('article')\n  const title = document.createElement('h2')\n  title.textContent = post.title\n  const text = document.createElement('p')\n  text.textContent = post.body\n  card.append(title, text)\n  main.append(card)\n}\nasync function load() {\n  button.disabled = true\n  message.textContent = 'Opening the mailbox…'\n  main.replaceChildren()\n  try {\n    const response = await fetch('${POSTS}')\n    if (!response.ok) throw Error('Status ' + response.status)\n    const posts = await response.json()\n    for (const post of posts) show(post)\n    message.textContent = posts.length ? posts.length + ' postcards' : 'No postcards today.'\n  } catch {\n    message.textContent = 'The mailbox is stuck. Try again in a moment.'\n  } finally {\n    button.disabled = false\n  }\n}\nbutton.addEventListener('click', load)`,
    },
    tests: [
      { text: 'The page, the button and the cards look the same.', at: [1000], respond: { body: [{ title: 'One', body: 'First' }, { title: 'Two', body: 'Second' }] }, run: async t => {
        if (t.apart(t.pageColor(), [253, 244, 255]) > 10) return 'The page is a different color.'
        if (t.apart(t.rgb(t.css(t.one('button')).backgroundColor), [162, 28, 175]) > 25) return 'The button is a different color.'
        await t.press(t.one('button'))
        await t.pause(250)
        const cards = t.all('main > *')
        if (cards.length !== 2) return `The server sent 2 posts, and there are ${cards.length} cards.`
        if (!t.says('First') || !t.says('Two')) return 'A card should show the title and the body.'
        const style = t.css(cards[0])
        if (parseFloat(style.borderLeftWidth) < 3 || parseFloat(style.borderRightWidth) > 1) return 'The cards have no thick line on the left only.'
        return cards[0].getBoundingClientRect().top === cards[1].getBoundingClientRect().top || 'On a wide screen the cards are not side by side.'
      } },
      SHOWS, SAFE, WAITS, EMPTY, OFFLINE, BROKEN,
    ],
    help: [['Cards from data', 'api', 'card'], ['Card grid', 'api', 'look'], ['Fetch', 'api', 'fetch'], ['Waiting and empty', 'api', 'waiting'], ['Errors', 'api', 'errors']],
  },
]
