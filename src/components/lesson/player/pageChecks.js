// Checks a challenge whose answer is a page. Each check gets a fresh copy of the page in a hidden iframe,
// so one check's clicks can't spoil the next. See pageTools.js for what a check can do.
import { buildPage, installPage } from './pageDocument.js'
import { CheckFailure, makePageTools } from './pageTools.js'

const LOAD_LIMIT_MS = 10000
const CHECK_LIMIT_MS = 8000
const SETTLE_MS = 60
const FETCH_MS = 250

const people = ['Leanne Graham', 'Ervin Howell', 'Clementine Bauch', 'Patricia Lebsack', 'Chelsey Dietrich', 'Dennis Schulist', 'Kurtis Weissnat', 'Nicholas Runolfsdottir', 'Glenna Reichert', 'Clementina DuBuque']
  .map((name, i) => ({ id: i + 1, name, username: name.split(' ')[0], email: `${name.split(' ')[0].toLowerCase()}@example.com` }))
const posts = Array.from({ length: 20 }, (_, i) => ({ id: i + 1, userId: 1 + Math.floor(i / 10), title: `practice post ${i + 1}`, body: 'Text of the post.' }))
const todos = Array.from({ length: 20 }, (_, i) => ({ id: i + 1, userId: 1, title: `practice todo ${i + 1}`, completed: i % 2 === 0 }))

/** Answers what jsonplaceholder.typicode.com would, so checking needs no network and always gets the same data. */
function practiceData(address) {
  const url = new URL(address, 'https://jsonplaceholder.typicode.com')
  const [, collection, id] = url.pathname.split('/')
  const list = { users: people, posts, todos }[collection]
  if (!list) return undefined
  if (id) return list.find(item => item.id === Number(id))
  return list.slice(0, Number(url.searchParams.get('_limit')) || undefined)
}

function installPractice(win, { speed = 1, offline = false, delay = FETCH_MS }, fetched) {
  for (const name of ['setTimeout', 'setInterval']) {
    const original = win[name].bind(win)
    win[name] = (run, ms = 0, ...args) => original(run, ms / speed, ...args)
  }
  win.fetch = (address, { signal } = {}) => new Promise((resolve, reject) => {
    fetched.push(String(address?.url ?? address))
    signal?.addEventListener('abort', () => reject(new win.DOMException('The fetch was cancelled.', 'AbortError')))
    setTimeout(() => {
      if (offline) return reject(new win.TypeError('Failed to fetch'))
      const data = practiceData(fetched.at(-1))
      resolve(new win.Response(JSON.stringify(data ?? {}), { status: data ? 200 : 404, headers: { 'Content-Type': 'application/json' } }))
    }, delay)
  })
}

const within = (work, ms, message) => Promise.race([
  work, new Promise((_, reject) => { setTimeout(() => reject(new CheckFailure(message)), ms) }),
])

async function runOne([label, test, options], { page, files }) {
  const logs = []
  const fetched = []
  const frame = document.createElement('iframe')
  frame.title = 'Checking your page'
  frame.setAttribute('aria-hidden', 'true')
  frame.tabIndex = -1
  // In view and see-through: a browser stops drawing a page that is off the screen, and with it its animations.
  frame.style.cssText = 'position:fixed;left:0;top:0;width:1100px;height:800px;border:0;opacity:0;pointer-events:none;z-index:-1'
  frame.installPage = win => {
    installPage(win, (level, line) => logs.push({ level, line }))
    installPractice(win, options, fetched)
  }
  frame.srcdoc = page
  try {
    const loaded = new Promise(resolve => { frame.addEventListener('load', resolve, { once: true }) })
    document.body.append(frame)
    await within(loaded, LOAD_LIMIT_MS, 'The page took too long to load.')
    await new Promise(resolve => setTimeout(resolve, SETTLE_MS))
    const crash = () => logs.find(({ level, line }) => level === 'error' && /^(Uncaught|Error:|A loop ran)/.test(line))?.line
    try {
      await within(test({ ...makePageTools({ frame, files, logs, speed: options.speed }), fetched }), CHECK_LIMIT_MS, 'This took too long, so the check was stopped.')
      return { label, passed: true }
    } catch (failure) {
      const error = crash()
      return { label, passed: false, message: `${failure.message}${error ? ` The page stopped with an error: ${error}` : ''}` }
    }
  } catch (failure) {
    return { label, passed: false, message: failure.message }
  } finally {
    frame.remove()
  }
}

/** Checks the learner's files. Returns { passed, results: [{ label, passed, message }] }. */
export async function checkPage(segment, files, language) {
  let page
  try {
    page = await buildPage(files, language)
  } catch {
    return { passed: false, results: [], detail: null }
  }
  const results = await Promise.all(segment.checks.map(([label, test, options]) =>
    runOne([label, test, { ...segment.checkOptions, ...options }], { page, files })))
  return { passed: results.every(result => result.passed), results, detail: null }
}
