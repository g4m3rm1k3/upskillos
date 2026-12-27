// Solves every tested challenge in a real browser, and checks that an empty page passes none of its tests.
// Start the app first, then: node src/labs/frontend-challenges/e2e/checks.mjs [address]
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const address = process.argv[2] ?? 'http://127.0.0.1:5188'
const RESPONSIVE_MENU = '* { box-sizing: border-box; }\nbody { margin: 0; }\nheader, nav { display: flex; gap: 16px; align-items: center; }\nheader { justify-content: space-between; padding: 16px; }\nbutton { display: none; }\n@media (max-width: 600px) {\n  header { flex-wrap: wrap; }\n  button { display: block; }\n  nav:not(.open) { display: none; }\n}'
const MENU_JS = "const button = document.querySelector('button')\nconst nav = document.querySelector('nav')\nbutton.addEventListener('click', () => {\n  nav.classList.toggle('open')\n  button.setAttribute('aria-expanded', nav.classList.contains('open'))\n})"
const SOLUTIONS = {
  choir: {
    html: '<main>\n<svg viewBox="0 0 100 60" role="img" aria-label="Three notes"><circle cx="20" cy="40" r="8"/><circle cx="50" cy="30" r="8"/><circle cx="80" cy="20" r="8"/></svg>\n<div><h1>Sing on Tuesdays.</h1><p>No audition, no experience, and there is always soup afterwards.</p><a href="#join">Come and try</a></div>\n</main>',
    css: 'main { display: grid; gap: 24px; }\nh1 { font-size: clamp(32px, 7vw, 72px); margin: 0; }\na { display: inline-block; padding: 14px 20px; background: #7e22ce; color: white; }\n@media (min-width: 800px) { main { grid-template-columns: 1fr 1fr; } }',
  },
  'museum-bar': {
    html: '<header><strong>Button Museum</strong><button aria-expanded="false">Menu</button><nav><a href="#a">Today</a><a href="#b">Tickets</a><a href="#c">Contact</a></nav></header>',
    css: RESPONSIVE_MENU, js: MENU_JS,
  },
  'library-card': {
    html: '<form novalidate><label for="name">Name</label><input id="name"><label for="email">Email</label><input id="email" type="email" required><p id="error"></p><button>Ask for a card</button><p role="status"></p></form>',
    css: '* { box-sizing: border-box; }\nform { display: grid; gap: 10px; max-width: 320px; }',
    js: "const email = document.querySelector('#email')\ndocument.querySelector('form').addEventListener('submit', event => {\n  event.preventDefault()\n  const right = email.validity.valid\n  document.querySelector('#error').textContent = right ? '' : 'That is not an email address.'\n  document.querySelector('[role=\"status\"]').textContent = right ? 'Your card is on its way.' : ''\n})",
  },
  'cancel-booking': {
    html: '<button id="open">Cancel my booking</button><dialog aria-labelledby="ask"><h2 id="ask">Give up your seat?</h2><button value="no">Keep it</button><button value="yes">Give it up</button></dialog><p role="status"></p>',
    js: "const dialog = document.querySelector('dialog')\nconst message = document.querySelector('[role=\"status\"]')\ndocument.querySelector('#open').addEventListener('click', () => {\n  dialog.returnValue = ''\n  message.textContent = ''\n  dialog.showModal()\n})\nfor (const button of dialog.querySelectorAll('button')) button.addEventListener('click', () => dialog.close(button.value))\ndialog.addEventListener('close', () => { if (dialog.returnValue === 'yes') message.textContent = 'Your booking is canceled.' })",
  },
  'recipe-box': {
    html: '<header>Recipes</header><nav><a href="#soup" aria-current="page">Soup</a><a href="#bread">Bread</a></nav><main tabindex="0"><ul></ul></main>',
    css: 'body { margin: 0; height: 100vh; display: grid; grid-template: auto 1fr / 160px 1fr; }\nheader { grid-column: 1 / -1; }\nmain { overflow: auto; }\n[aria-current="page"] { font-weight: 700; }\n@media (max-width: 600px) { body { grid-template: auto auto 1fr / 1fr; } }',
    js: "for (let i = 1; i <= 30; i++) {\n  const row = document.createElement('li')\n  row.textContent = 'Soup ' + i\n  document.querySelector('ul').append(row)\n}",
  },
  'train-times': {
    html: '<select aria-label="Show"><option>All</option><option>Late</option><option>On time</option></select><div class="scroll" tabindex="0"><table><caption>Trains</caption><thead><tr><th>To</th><th>Now</th><th>Platform</th></tr></thead><tbody>' + [['Hill', 'Late', 1], ['Lake', 'On time', 4], ['Moor', 'Late', 2], ['Coast', 'On time', 12]].map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('') + '</tbody></table></div>',
    css: '.scroll { overflow-x: auto; }\ntable { min-width: 440px; }\nth:last-child, td:last-child { text-align: right; }',
    js: "document.querySelector('select').addEventListener('change', event => {\n  for (const row of document.querySelectorAll('tbody tr')) row.hidden = event.target.value !== 'All' && row.cells[1].textContent !== event.target.value\n})",
  },
  'star-club': {
    html: '<h1>Star club</h1><p>Meet on the hill.</p><button aria-pressed="false">Dark colors</button>',
    css: ':root { --paper: white; --ink: #111827; }\n:root.dark { --paper: #111827; --ink: white; }\nbody { background: var(--paper); color: var(--ink); transition: background-color 0.3s, color 0.3s; }\nbutton { background: var(--ink); color: var(--paper); }\n@media (prefers-reduced-motion: reduce) { body { transition: none; } }',
    js: "const button = document.querySelector('button')\nbutton.addEventListener('click', () => button.setAttribute('aria-pressed', document.documentElement.classList.toggle('dark')))\nif (matchMedia('(prefers-color-scheme: dark)').matches) button.click()",
  },
  'notice-board': {
    html: '<button>Get the notices</button><p role="status"></p><main></main>',
    css: 'main { overflow-wrap: anywhere; }',
    js: "const message = document.querySelector('[role=\"status\"]')\nconst main = document.querySelector('main')\ndocument.querySelector('button').addEventListener('click', async () => {\n  message.textContent = 'Loading…'\n  main.replaceChildren()\n  try {\n    const response = await fetch('https://jsonplaceholder.typicode.com/posts?_limit=4')\n    if (!response.ok) throw Error('Status ' + response.status)\n    const notices = await response.json()\n    for (const notice of notices) {\n      const card = document.createElement('article')\n      card.textContent = notice.title\n      main.append(card)\n    }\n    message.textContent = notices.length ? '' : 'No notices.'\n  } catch { message.textContent = 'That did not work. Try again.' }\n})",
  },
  'morning-plan': {
    html: '<ol><li draggable="true">Wake up</li><li draggable="true">Make tea</li><li draggable="true">Walk</li></ol><p role="status"></p>',
    js: "const list = document.querySelector('ol')\nlet dragged = null\nlist.addEventListener('dragstart', event => { dragged = event.target })\nlist.addEventListener('dragover', event => {\n  event.preventDefault()\n  const row = event.target.closest('li')\n  if (!row || row === dragged) return\n  const box = row.getBoundingClientRect()\n  if (event.clientY > box.top + box.height / 2) row.after(dragged)\n  else row.before(dragged)\n})\nfor (const row of list.children) {\n  const name = row.textContent\n  const up = document.createElement('button')\n  up.textContent = 'Move ' + name + ' up'\n  row.append(up)\n  up.addEventListener('click', () => {\n    row.previousElementSibling?.before(row)\n    up.focus()\n    document.querySelector('[role=\"status\"]').textContent = name + ' is now number ' + ([...list.children].indexOf(row) + 1)\n  })\n}",
  },
  ticket: {
    css: '* { box-sizing: border-box; }\nbody { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #fef3c7; }\narticle { width: 100%; max-width: 340px; padding: 24px; background: white; border-radius: 12px; }\nbutton { background: #9a3412; color: white; }\nbutton:focus-visible { outline: 3px solid #1e3a8a; }',
  },
  inventory: {
    html: ['Stock', 'Orders', 'Returns'].map((name, i) => `<section class="card"><h2>${name}</h2><p>${i + 12}</p><button>Hide</button></section>`).join('\n').replace(/^/, '<main>') + '</main>',
    css: 'main { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); }',
    js: "for (const card of document.querySelectorAll('.card')) {\n  const button = card.querySelector('button')\n  const figure = card.querySelector('p')\n  button.addEventListener('click', () => {\n    figure.hidden = !figure.hidden\n    button.textContent = figure.hidden ? 'Show' : 'Hide'\n  })\n}",
  },
}

// Guided challenges: what the learner's HTML and JavaScript look like at the end. The CSS comes from the tasks.
// `like` names tests of the same page's other challenges (challenge id: positions) that must pass too.
const GUIDED = {
  'cafe-menu': { css: '@media (max-width: 600px) {\n  button { display: block; }\n  nav:not(.open) {\n    display: none;\n  }\n}', js: MENU_JS, like: ['museum-bar', 0, 1, 2] },
  'plant-swap-form': {
    html: [['<label>', '<label for="email">'], ['id="email">\n', 'id="email" type="email">\n'], ['<form>', '<form novalidate>']],
    js: "const form = document.querySelector('form')\nconst email = document.querySelector('#email')\nconst problem = document.querySelector('#problem')\nform.addEventListener('submit', event => {\n  event.preventDefault()\n  problem.textContent = email.validity.valid ? '' : 'Enter an email address.'\n  if (!email.validity.valid) return\n  document.querySelector('[role=\"status\"]').textContent = 'You are signed up.'\n})", like: ['library-card', 0, 1, 2, 3] },
  'empty-basket': { js: "const dialog = document.querySelector('dialog')\nconst message = document.querySelector('[role=\"status\"]')\ndocument.querySelector('#empty').addEventListener('click', () => {\n  dialog.returnValue = ''\n  message.textContent = ''\n  dialog.showModal()\n})\nfor (const button of dialog.querySelectorAll('button')) {\n  button.addEventListener('click', () => {\n    dialog.close(button.value)\n  })\n}\ndialog.addEventListener('close', () => {\n  if (dialog.returnValue === 'empty') message.textContent = 'The basket is empty.'\n})", like: ['cancel-booking', 0, 1, 2, 3] },
  mailbox: { html: [['href="#in"', 'href="#in" aria-current="page"']], js: "const list = document.querySelector('ul')\nfor (let i = 1; i <= 30; i++) {\n  const row = document.createElement('li')\n  row.textContent = 'Letter ' + i\n  list.append(row)\n}", like: ['recipe-box', 0, 3] },
  gear: { js: "const filter = document.querySelector('select')\nfilter.addEventListener('change', () => {\n  for (const row of document.querySelectorAll('tbody tr')) {\n    const where = row.cells[1].textContent\n    row.hidden = filter.value !== 'All' && where !== filter.value\n  }\n})", like: ['train-times', 0, 1, 2] },
  'reading-lamp': { js: "const button = document.querySelector('button')\nbutton.addEventListener('click', () => {\n  const isOff = document.documentElement.classList.toggle('off')\n  button.setAttribute('aria-pressed', isOff)\n})", like: ['star-club', 0, 1, 2, 3] },
  'farm-jobs': { js: "const main = document.querySelector('main')\nconst message = document.querySelector('[role=\"status\"]')\nfunction showJob(job) {\n  const card = document.createElement('article')\n  card.textContent = job.title\n  main.append(card)\n}\nasync function load() {\n  message.textContent = 'Loading…'\n  main.replaceChildren()\n  const response = await fetch('https://jsonplaceholder.typicode.com/todos?_limit=5')\n  const jobs = await response.json()\n  for (const job of jobs) showJob(job)\n  message.textContent = jobs.length + ' jobs'\n}\ndocument.querySelector('button').addEventListener('click', load)", like: ['notice-board', 0, 1, 2, 3] },
  playlist: { js: "const list = document.querySelector('ol')\nlet dragged = null\nlist.addEventListener('dragstart', event => {\n  dragged = event.target\n})\nlist.addEventListener('dragover', event => {\n  event.preventDefault()\n  const row = event.target.closest('li')\n  if (!row || row === dragged) return\n  const box = row.getBoundingClientRect()\n  if (event.clientY > box.top + box.height / 2) row.after(dragged)\n  else row.before(dragged)\n})\nfor (const song of list.children) {\n  const up = document.createElement('button')\n  up.textContent = 'Move ' + song.textContent + ' up'\n  song.append(up)\n  up.addEventListener('click', () => {\n    song.previousElementSibling?.before(song)\n  })\n}", like: ['morning-plan', 0] },
}

const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.goto(address)
  const problems = await page.evaluate(async ({ solutions, guided }) => {
    const { CHALLENGES } = await import('/src/labs/frontend-challenges/challenges.js')
    const { runTests } = await import('/src/labs/frontend-challenges/runTests.js')
    const EMPTY = { html: '', css: '', js: '' }
    const found = []
    for (const { id, tests, starter, target } of CHALLENGES.filter(challenge => challenge.tests)) {
      const solved = await runTests({ ...EMPTY, ...starter, ...target, ...solutions[id] }, tests)
      const empty = await runTests({ ...EMPTY, ...starter }, tests)
      found.push(...solved.filter(test => !test.passed).map(test => `${id}, solved: ${test.text} ${test.detail}`))
      found.push(...empty.filter(test => test.passed).map(test => `${id}, not started, passes: ${test.text}`))
    }
    const { doneTasks } = await import('/src/labs/frontend-challenges/check.js')
    for (const [id, { css = '', html = [], js, like: [other, ...which] }] of Object.entries(guided)) {
      const challenge = CHALLENGES.find(item => item.id === id)
      const own = challenge.tasks.filter(task => task.css).map(({ css: [selector, line] }) => `${selector} { ${line} }`).join('\n')
      const files = { html: html.reduce((text, [from, to]) => text.replace(from, to), challenge.starter.html), css: `${challenge.starter.css}\n${own}\n${css}`, js }
      doneTasks(challenge, files).forEach((done, i) => { if (!done) found.push(`${id}, task ${i + 1} is not seen: ${challenge.tasks[i].do}`) })
      const tests = CHALLENGES.find(item => item.id === other).tests
      const results = await runTests(files, which.map(i => tests[i]))
      found.push(...results.filter(test => !test.passed).map(test => `${id}, finished: ${test.text} ${test.detail}`))
    }
    return found
  }, { solutions: SOLUTIONS, guided: GUIDED })
  assert.deepEqual(problems, [])
  console.log('Every challenge can be solved, and none passes before it is started.')
} finally {
  await browser.close()
}
