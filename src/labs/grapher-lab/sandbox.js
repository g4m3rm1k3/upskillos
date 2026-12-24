// Learner code runs in a Web Worker created inside a hidden iframe with sandbox="allow-scripts" and
// no allow-same-origin. The frame gives an opaque origin: the code cannot touch the lab, its storage
// or the app. The worker gives a separate thread: Chrome runs a sandboxed srcdoc frame on the page's
// own thread, so an endless loop there would freeze the lab before any time limit could fire.
// If a run takes too long, the frame (and its worker) is removed and a fresh one made.
//
// Drawing: the worker draws on an OffscreenCanvas at twice the size (crisp on any screen) and sends
// the picture back as an ImageBitmap. The learner's code sees a { width, height } canvas at 1×.
import { PICTURE, buildProgram } from './runner-core.js'
import { prepare } from './modules.js'

const LIMIT_MS = 3000

const WORKER_JS = `
const show = v => typeof v === 'string' ? v : (() => { try { return JSON.stringify(v) ?? String(v) } catch { return String(v) } })()
onmessage = event => {
  const { id, program, picture, colors, width, height } = event.data
  const logs = []
  console.log = (...args) => { if (logs.length < 200) logs.push(args.map(show).join(' ')) }
  console.error = console.warn = console.info = console.log
  let out = null, error = null, bitmap = null, surface = null, ctx = null
  if (picture) {
    surface = new OffscreenCanvas(width * 2, height * 2)
    ctx = surface.getContext('2d')
    ctx.scale(2, 2)
    ctx.fillStyle = colors.bg
    ctx.fillRect(0, 0, width, height)
    ctx.font = '12px system-ui, sans-serif'
  }
  try { out = new Function('ctx', 'canvas', 'colors', program)(ctx, { width, height }, colors) }
  catch (e) { error = (e && e.name && e.name !== 'Error' ? e.name + ': ' : '') + (e && e.message ? e.message : String(e)) }
  if (surface) bitmap = surface.transferToImageBitmap()
  const message = { id, logs, results: out ? out.results : null, pictureError: out ? out.pictureError : null, frames: out ? out.frames : null, error, bitmap }
  try { postMessage(message, bitmap ? [bitmap] : []) }
  catch (e) { postMessage({ id, logs, results: null, error: 'A result could not be sent back: ' + e.message }) }
}`

const FRAME_HTML = `<!DOCTYPE html><html><body><script>
const worker = new Worker(URL.createObjectURL(new Blob([${JSON.stringify(WORKER_JS)}], { type: 'text/javascript' })))
worker.onmessage = event => parent.postMessage(event.data, '*', event.data.bitmap ? [event.data.bitmap] : [])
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
 * Run the project and some calls. Resolves to { logs, results, error, pictureError, bitmap }.
 * `error` is set when the project itself failed or ran too long. With `picture`, the step's picture
 * code runs first on a real canvas (themed by `colors`), and `bitmap` holds the result.
 */
export async function runInSandbox(project, calls, { picture = '', colors = null } = {}) {
  // The files are checked and joined first (modules.js), so a typo or a missing import is reported
  // with the file it is in, apart from a typo in a console line.
  const { source, error } = prepare(project)
  if (error) return { logs: [], results: null, error }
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
    current.element.contentWindow.postMessage({ id, program: buildProgram(source, calls, picture), picture: Boolean(picture), colors, ...PICTURE }, '*')
  })
}
