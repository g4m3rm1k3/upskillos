// Runs a challenge's tests on the learner's page. Every test gets a fresh hidden frame, so one that presses
// buttons can't affect the next. The frame has no access to the app, like the preview.
const HEIGHT = 640
const WAIT = 6000

// Runs inside the frame, sent as text: it can use nothing from this file.
async function inFrame(run, id) {
  const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  const rgba = color => {
    canvas.clearRect(0, 0, 1, 1)
    canvas.fillStyle = color
    canvas.fillRect(0, 0, 1, 1)
    return [...canvas.getImageData(0, 0, 1, 1).data]
  }
  const rgb = color => { const [r, g, b, a] = rgba(color); return a ? [r, g, b] : [255, 255, 255] }
  const css = element => getComputedStyle(element)
  const light = color => color.map(v => v / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0)
  const allRules = rules => [...rules].flatMap(rule => [rule, ...(rule.cssRules ? allRules(rule.cssRules) : [])])
  const pause = (ms = 30) => new Promise(done => setTimeout(done, ms))
  const enter = async (field, value) => {
    field.value = value
    for (const type of ['input', 'change']) field.dispatchEvent(new Event(type, { bubbles: true }))
    await pause()
  }
  // Last in line, like in the preview: nobody stopped the form, so the page would reload.
  addEventListener('submit', event => {
    if (event.defaultPrevented || event.target.method === 'dialog') return
    event.preventDefault()
    t.reloaded = true
  })
  // Notes who asked for the keyboard, without taking it from the learner. `kept` is false if the element was moved
  // on the page afterwards, because a browser takes the keyboard away from an element that moves.
  const position = element => [...document.querySelectorAll('*')].indexOf(element)
  let asked = null
  HTMLElement.prototype.focus = function () { asked = { element: this, at: position(this) } }
  const t = {
    focused: () => asked?.element ?? null,
    kept: () => Boolean(asked) && position(asked.element) === asked.at,
    pause, enter,
    reloaded: false,
    requests: window.testRequests ?? [],
    all: selector => [...document.querySelectorAll(selector)],
    shown: element => Boolean(element) && element.checkVisibility() && element.getBoundingClientRect().width > 0,
    says: words => document.body.innerText.toLowerCase().includes(words.toLowerCase()),
    // Drags one element onto another, to its lower or upper part.
    drag: async (from, to, part = 'lower') => {
      const dataTransfer = new DataTransfer()
      const fire = (target, type, y) => target.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer, clientX: 40, clientY: y }))
      const box = to.getBoundingClientRect()
      const y = box.top + box.height * (part === 'lower' ? 0.8 : 0.2)
      fire(from, 'dragstart', from.getBoundingClientRect().top + 5)
      fire(to, 'dragenter', y); fire(to, 'dragover', y); fire(to, 'drop', y); fire(from, 'dragend', y)
      await pause()
    },
    css, rgb, light,
    one: selector => { const found = document.querySelector(selector); if (!found) throw new Error(`There is no ${selector} on the page.`); return found },
    apart: (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i]))),
    contrast: (a, b) => { const [low, high] = [light(a), light(b)].sort((x, y) => x - y); return (high + 0.05) / (low + 0.05) },
    pageColor: () => rgb([document.body, document.documentElement].map(item => css(item).backgroundColor).find(color => rgba(color)[3]) ?? 'white'),
    offCenter: element => { const box = element.getBoundingClientRect(); return { x: Math.abs(box.left + box.width / 2 - document.documentElement.clientWidth / 2), y: Math.abs(box.top + box.height / 2 - innerHeight / 2) } },
    scrollsSideways: () => document.documentElement.scrollWidth > innerWidth + 1,
    // The biggest box around each button that holds no other button.
    cards: () => [...document.querySelectorAll('button')].map(button => {
      let card = button
      while (card.parentElement !== document.body && card.parentElement.querySelectorAll('button').length === 1) card = card.parentElement
      return card
    }).filter(card => card.tagName !== 'BUTTON'),
    label: button => button.innerText.trim(),
    wordsIn: card => { const words = card.innerText; const button = card.querySelector('button').innerText; return words.replace(button, '').replace(/\s+/g, ' ').trim() },
    press: async button => { button.click(); await pause() },
    // The styles of rules such as button:hover, for a state that a test can't put the mouse or keyboard into.
    stateRules: (element, state) => allRules([...document.styleSheets].flatMap(sheet => [...sheet.cssRules]))
      .filter(rule => rule.selectorText?.split(',').some(part => part.includes(`:${state}`) && element.matches(part.replace(/:(hover|focus-visible|focus-within|focus|active)/g, '').trim() || '*')))
      .map(rule => rule.style),
    showsOutline: style => (style.outlineStyle && style.outlineStyle !== 'none') || (style.boxShadow && style.boxShadow !== 'none'),
  }
  // Everything has run by now, and the text of a script is not text on the page.
  for (const script of document.querySelectorAll('script')) script.remove()
  let result
  try { result = await run(t) } catch (error) { result = error.message }
  parent.postMessage({ challengeTest: id, result }, '*')
}

/** A pretend server for one test: { status, body }, or 'offline'. The page can't tell the difference. */
const pretend = respond => `<script>{
  const respond = ${JSON.stringify(respond)}
  window.testRequests = []
  window.fetch = async address => {
    window.testRequests.push(String(address))
    await new Promise(done => setTimeout(done, 60))
    if (respond === 'offline') throw new TypeError('Failed to fetch')
    return new Response(JSON.stringify(respond.body), { status: respond.status ?? 200 })
  }
}</script>`

function runAt(files, run, width, respond) {
  return new Promise(resolve => {
    const id = crypto.randomUUID()
    // On the screen but see-through: browsers stop transitions and some events in a frame that is out of view.
    const frame = document.createElement('iframe')
    frame.setAttribute('sandbox', 'allow-scripts allow-forms')
    frame.setAttribute('aria-hidden', 'true')
    frame.tabIndex = -1
    frame.title = 'Test page'
    frame.style.cssText = `position:fixed;left:0;top:0;z-index:-1;opacity:0;pointer-events:none;border:0;max-width:none;width:${width}px;height:${HEIGHT}px`
    const finish = result => {
      clearTimeout(timer)
      window.removeEventListener('message', onMessage)
      frame.remove()
      resolve(result)
    }
    const onMessage = event => { if (event.source === frame.contentWindow && event.data?.challengeTest === id) finish(event.data.result) }
    const timer = setTimeout(() => finish('The page did not answer. Is there a loop that never ends?'), WAIT)
    window.addEventListener('message', onMessage)
    const css = files.css.replace(/<\/style/gi, '<\\/style')
    const js = files.js.replace(/<\/script/gi, '<\\/script')
    frame.srcdoc = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${css}</style>${respond ? pretend(respond) : ''}</head><body>${files.html}<script>${js}</script><script>addEventListener('load', () => (${inFrame})(${run}, ${JSON.stringify(id)}))</script></body></html>`
    document.body.append(frame)
  })
}

/** [{ text, passed, detail }] in the order of the tests. */
export async function runTests(files, tests) {
  const keyboard = document.activeElement // opening a popup in a test can take it
  const results = await Promise.all(tests.map(async ({ text, run, at = [800], respond }) => {
    const results = await Promise.all(at.map(width => runAt(files, run, width, respond)))
    const wrong = results.find(result => result !== true)
    return { text, passed: wrong === undefined, detail: wrong ?? '' }
  }))
  if (document.activeElement !== keyboard) keyboard?.focus?.()
  return results
}
