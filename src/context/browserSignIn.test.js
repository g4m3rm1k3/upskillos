// The desktop app's sign-in: a page in the learner's own browser hands the credential to the app.
import http from 'node:http'
import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'

const { signInWithBrowser } = createRequire(import.meta.url)('../../desktop/app/browser-sign-in.cjs')
const request = { provider: 'google', config: { apiKey: '</script>' }, sdkVersion: '12.14.0' }

/** One request, as the browser would send it (or with another Host name). */
const ask = (url, { method = 'GET', body, host } = {}) => new Promise((resolve, reject) => {
  const { port, pathname, host: own } = new URL(url)
  const req = http.request({ hostname: '127.0.0.1', port, path: pathname, method, headers: { host: host ?? own } }, res => {
    let text = ''
    res.on('data', d => { text += d }).on('end', () => resolve({ status: res.statusCode, text }))
  })
  req.on('error', reject).end(body)
})
const start = (options = request) => {
  let opened
  const url = new Promise(resolve => { opened = resolve })
  return { result: signInWithBrowser(options, async u => opened(u)), url }
}

describe('sign-in through the browser', () => {
  it('opens a page at localhost and gives the app what the page sends', async () => {
    const { result, url } = start()
    expect(await url).toMatch(/^http:\/\/localhost:\d+\/[0-9a-f]{48}$/)
    const page = await ask(await url)
    expect(page.status).toBe(200)
    expect(page.text).toContain('Continue with Google')
    expect(page.text).toContain('\\u003c/script>') // settings can't end the script early
    expect((await ask(await url, { method: 'POST', body: '{"idToken":"id","accessToken":"access"}' })).status).toBe(204)
    expect(await result).toEqual({ ok: true, idToken: 'id', accessToken: 'access' })
    await expect(ask(await url)).rejects.toThrow() // closed afterwards
  })

  it('answers nobody who lacks the address, and waits on after a bad answer', async () => {
    const { result, url } = start()
    const address = await url
    expect((await ask(new URL('/', address).href)).status).toBe(404)
    expect((await ask(address, { host: 'evil.example' })).status).toBe(404)
    expect((await ask(address, { method: 'POST', body: 'nonsense' })).status).toBe(400)
    await ask(address, { method: 'POST', body: '{"accessToken":"a"}' })
    expect((await result).ok).toBe(true)
  })

  it('ends a waiting sign-in when another starts, and says when the browser did not open', async () => {
    const first = start()
    await first.url
    const second = signInWithBrowser(request, async () => { throw new Error('no browser') })
    expect(await first.result).toMatchObject({ ok: false, canceled: true })
    expect(await second).toMatchObject({ ok: false, reason: expect.stringContaining('no browser') })
  })

  it('refuses an unknown provider or version', async () => {
    expect((await signInWithBrowser({ ...request, provider: 'constructor' }, () => {})).ok).toBe(false)
    expect((await signInWithBrowser({ ...request, sdkVersion: '1/../x' }, () => {})).ok).toBe(false)
  })
})
