// Opens a packaged desktop app and checks that it works, before it is published:
//   node scripts/check-desktop-app.mjs <path to the app's executable> [version tag]
// It looks through Chromium's debugging port: the page must be the app's own copy, draw something,
// know its version, open a Project Studio lesson and offer what only the exe can do.
import { spawn, execFileSync } from 'node:child_process'

const [exe, tag] = process.argv.slice(2)
const PORT = 9347
const wait = ms => new Promise(r => setTimeout(r, ms))
const app = spawn(exe, [`--remote-debugging-port=${PORT}`], { stdio: 'inherit' })
let gone = null
app.on('error', e => { gone = e.message }); app.on('exit', code => { gone = `it exited with ${code}` })

async function until(what, look, seconds = 90) {
  let last
  for (const end = Date.now() + seconds * 1000; Date.now() < end; await wait(500)) {
    if (gone) throw new Error(`The app stopped: ${gone}`)
    try { const found = await look(); if (found) { console.log('ok ', what); return found } } catch (e) { last = e.message }
  }
  throw new Error(`Not seen: ${what}${last ? ` (${last})` : ''}`)
}

let failed = false
try {
  const page = await until('a window with the app in it', async () =>
    (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find(p => p.type === 'page' && p.url.startsWith('opencalc://app/')))
  const socket = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((ok, no) => { socket.onopen = ok; socket.onerror = () => no(new Error('no connection to the page')) })
  let id = 0; const waiting = new Map()
  socket.onmessage = m => { const d = JSON.parse(m.data); waiting.get(d.id)?.(d); waiting.delete(d.id) }
  const evaluate = expression => new Promise((ok, no) => {
    waiting.set(++id, d => (d.result?.exceptionDetails ? no(new Error(d.result.exceptionDetails.exception?.description ?? 'error in the page')) : ok(d.result?.result?.value)))
    socket.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }))
  })
  await until('the home screen', () => evaluate(`document.getElementById('root').innerText.includes('Home')`))
  const info = await evaluate('window.openCalcDesktop.getRuntimeInfo()')
  if (!info?.isPackaged || (tag && `v${info.version}` !== tag)) throw new Error(`Expected version ${tag}, the app says ${JSON.stringify(info)}`)
  console.log('ok  version', info.version)
  await evaluate(`location.hash = '#/lab/project-studio'`)
  await until('a Project Studio lesson', () => evaluate(`!!document.querySelector('.ps-step-heading')`))
  await until('the parts that need the exe', () => evaluate(`!!(window.openCalcDesktop.terminal && window.openCalcDesktop.runProject)`), 5)
  console.log('The app works.')
} catch (e) { failed = true; console.error('FAILED:', e.message) }
app.removeAllListeners('exit')
if (process.platform === 'win32') { try { execFileSync('taskkill', ['/PID', String(app.pid), '/T', '/F']) } catch { /* already closed */ } } else app.kill()
process.exit(failed ? 1 : 0)
