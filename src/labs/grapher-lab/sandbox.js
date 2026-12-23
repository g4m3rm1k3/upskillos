// Learner code runs in a hidden iframe with sandbox="allow-scripts" and no allow-same-origin,
// so it has an opaque origin: it cannot touch the lab, its storage or the app. If a run takes too
// long (an endless loop), the frame is thrown away and a fresh one made for the next run.
import { buildProgram } from './runner-core.js'

const LIMIT_MS = 3000

// The code that actually runs the program. It lives in a Web Worker made inside the sandboxed
// frame: a separate thread, so an endless loop never freezes the lab, and removing the frame ends it.
const WORKER_JS = `
const show = v => typeof v === 'string' ? v : (() => { try { return JSON.stringify(v) ?? String(v) } catch { return String(v) } })()
onmessage = event => {
  const { id, program } = event.data
  const logs = []
  console.log = (...args) => { if (logs.length < 200) logs.push(args.map(show).join(' ')) }
  console.error = console.warn = console.info = console.log
  let results = null, error = null
  try { results = new Function(program)() } catch (e) { error = (e && e.name && e.name !== 'Error' ? e.name + ': ' : '') + (e && e.message ? e.message : String(e)) }
  try { postMessage({ id, logs, results, error }) }
  catch (e) { postMessage({ id, logs, results: null, error: 'A result could not be sent back: ' + e.message }) }
}`

const FRAME_HTML = `<!DOCTYPE html><html><body><script>
const worker = new Worker(URL.createObjectURL(new Blob([${JSON.stringify(WORKER_JS)}], { type: 'text/javascript' })))
worker.onmessage = event => parent.postMessage(event.data, '*')
window.addEventListener('message', event => { if (event.data && event.data.id) worker.postMessage(event.data) })
<\/script></body></html>`

let frame = null
let counter = 0

function makeFrame() {
  const element = document.createElement('iframe')
  element.setAttribute('sandbox', 'allow-scripts')
  element.setAttribute('aria-hidden', 'true')
  element.title = 'Code runner'
  element.style.cssText = 'position:absolute;width:0;height:0;border:0;visibility:hidden'
  element.srcdoc = FRAME_HTML
  const ready = new Promise(resolve => element.addEventListener('load', resolve, { once: true }))
  document.body.appendChild(element)
  return { element, ready }
}

/**
 * Run the project and some calls. Resolves to { logs, results, error }; `error` is set when the
 * project itself failed (a syntax error, or an error at the top level) or ran too long.
 */
export async function runInSandbox(source, calls) {
  // Compiling (without running) in the lab tells a typo in grapher.js apart from one in a console line.
  try { new Function(source) } catch (e) { return { logs: [], results: null, error: `grapher.js has a typo the browser cannot read: ${e.message}. Look near the last lines you typed.` } }
  calls = calls.map(call => {
    try { new Function(`return (${call}\n)`); return call } catch (e) { return `(() => { throw new Error(${JSON.stringify(`The console runs one expression, such as calculate("1+2"). This line could not be read: ${e.message}`)}) })()` }
  })
  if (!frame) frame = makeFrame()
  const current = frame
  await current.ready
  const id = `run-${++counter}`
  return new Promise(resolve => {
    const timer = setTimeout(() => {
      window.removeEventListener('message', onMessage)
      current.element.remove()
      if (frame === current) frame = null
      resolve({ logs: [], results: null, error: `Your code ran for more than ${LIMIT_MS / 1000} seconds, so it was stopped. Look for a loop whose condition never becomes false (did i = i + 1 go missing?).` })
    }, LIMIT_MS)
    function onMessage(event) {
      if (event.source !== current.element.contentWindow || event.data?.id !== id) return
      clearTimeout(timer)
      window.removeEventListener('message', onMessage)
      resolve(event.data)
    }
    window.addEventListener('message', onMessage)
    current.element.contentWindow.postMessage({ id, program: buildProgram(source, calls) }, '*')
  })
}
