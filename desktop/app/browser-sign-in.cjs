// Google and GitHub sign-in for the desktop app.
//
// Firebase opens a sign-in window only for web addresses on its list, and the app's own pages are at
// opencalc://app, which can't be on it (Google also refuses sign-in inside an app's window). So the app
// opens a small page in the learner's own browser, at http://localhost, which is on the list. The page
// signs in there and hands the provider's credential back to this process, and the app's page uses it.
const http = require('node:http')
const crypto = require('node:crypto')

const PROVIDERS = {
  google: { name: 'Google', className: 'GoogleAuthProvider' },
  github: { name: 'GitHub', className: 'GithubAuthProvider' },
}
const MINUTES = 10
const MAX_BODY = 50_000

let current = null // only one sign-in at a time: starting another ends the one before

const inScript = value => JSON.stringify(value).replace(/</g, '\\u003c')

function pageFor({ provider, scopes, config, sdkVersion }) {
  const { name, className } = PROVIDERS[provider]
  const sdk = `https://www.gstatic.com/firebasejs/${sdkVersion}`
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Sign in to UpSkillOS</title>
<meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light dark">
<style>body{font:16px/1.6 system-ui,sans-serif;display:grid;place-items:center;min-height:90vh;margin:0;text-align:center}
main{max-width:26rem;padding:1.5rem}button{font:inherit;font-weight:600;padding:.7rem 1.4rem;border-radius:.6rem;border:0;background:#0369a1;color:#fff;cursor:pointer}
button:disabled{opacity:.6}</style></head><body><main><h1>UpSkillOS</h1>
<p id="say" role="status">Sign in here, then go back to the app.</p><button id="go">Continue with ${name}</button></main>
<script type="module">
const say = document.getElementById('say'), go = document.getElementById('go')
const send = body => fetch(location.pathname, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
go.disabled = true
try {
  const { initializeApp } = await import('${sdk}/firebase-app.js')
  const { initializeAuth, inMemoryPersistence, browserPopupRedirectResolver, signInWithPopup, ${className} } = await import('${sdk}/firebase-auth.js')
  // In memory: this page keeps nobody signed in after it is closed.
  const auth = initializeAuth(initializeApp(${inScript(config)}), { persistence: inMemoryPersistence, popupRedirectResolver: browserPopupRedirectResolver })
  go.disabled = false
  go.onclick = async () => {
    go.disabled = true
    try {
      const provider = new ${className}()
      for (const scope of ${inScript(scopes)}) provider.addScope(scope)
      const credential = ${className}.credentialFromResult(await signInWithPopup(auth, provider))
      const reply = await send({ idToken: credential.idToken ?? null, accessToken: credential.accessToken ?? null })
      if (!reply.ok) throw new Error('The app is no longer waiting. Start again from the app.')
      go.remove(); say.textContent = 'Done. You can close this tab and go back to UpSkillOS.'
    } catch (e) { say.textContent = 'Not signed in: ' + e.message; go.disabled = false }
  }
} catch (e) { say.textContent = 'The sign-in page could not load. Check the internet connection and reload this page.' }
</script></body></html>`
}

/**
 * Opens the sign-in page with `open(url)` and waits for its answer:
 * { ok: true, idToken, accessToken } or { ok: false, reason, canceled? }.
 */
async function signInWithBrowser({ provider, scopes = [], config, sdkVersion } = {}, open) {
  if (!Object.hasOwn(PROVIDERS, provider)) return { ok: false, reason: 'Unknown sign-in provider' }
  if (!/^\d+\.\d+\.\d+$/.test(sdkVersion)) return { ok: false, reason: 'Unknown Firebase version' }
  current?.({ ok: false, canceled: true, reason: 'Another sign-in was started.' })

  return new Promise(resolve => {
    // Nobody but the page opened here knows this address, so nobody else can answer.
    const secret = `/${crypto.randomBytes(24).toString('hex')}`
    let host = null
    let timer = null
    const finish = result => {
      if (current !== finish) return
      current = null
      clearTimeout(timer)
      server.close()
      resolve(result)
    }
    const server = http.createServer((req, res) => {
      const reply = (status, body = '', headers = {}) => {
        res.writeHead(status, { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', Connection: 'close', ...headers })
        res.end(body)
      }
      if (req.headers.host !== host || req.url !== secret) return reply(404)
      if (req.method === 'GET') return reply(200, pageFor({ provider, scopes, config, sdkVersion }), { 'Content-Type': 'text/html; charset=utf-8' })
      if (req.method !== 'POST') return reply(405)
      let body = ''
      req.on('data', chunk => { body += chunk; if (body.length > MAX_BODY) req.destroy() })
      req.on('end', () => {
        let answer = null
        try { answer = JSON.parse(body) } catch { /* answered below */ }
        if (!answer?.idToken && !answer?.accessToken) return reply(400)
        res.on('close', () => finish({ ok: true, idToken: answer.idToken ?? null, accessToken: answer.accessToken ?? null }))
        reply(204)
      })
    })
    current = finish
    server.on('error', e => finish({ ok: false, reason: `Sign-in could not start: ${e.message}` }))
    timer = setTimeout(() => finish({ ok: false, reason: 'Sign-in took too long. Try again.' }), MINUTES * 60_000)
    // Only this computer can reach it.
    server.listen(0, '127.0.0.1', () => {
      host = `localhost:${server.address().port}`
      Promise.resolve(open(`http://${host}${secret}`)).catch(e => finish({ ok: false, reason: `The browser did not open: ${e.message}` }))
    })
  })
}

module.exports = { signInWithBrowser }
