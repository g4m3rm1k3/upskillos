#!/usr/bin/env node
// Opens one page of the app in several themes and saves a picture of each, so you can
// see whether a lab, tool or game follows the learner's theme (docs/contributing/theming.md).
// Uses a temporary dev server, which is always closed.
//
// Usage: node scripts/screenshot-themes.mjs <route> [theme ...]
//   node scripts/screenshot-themes.mjs /lab/ml-foundations
//   node scripts/screenshot-themes.mjs /lab/ml-foundations dracula paper
// Theme names are the keys in src/utils/studioThemes.js. Default: light and dark.
import { mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { getLatestWhatsNewId } from '../src/data/whatsNew.js'
import { STUDIO_THEMES } from '../src/utils/studioThemes.js'

const [route, ...names] = process.argv.slice(2)
const themes = names.length ? names : ['light', 'default']
const unknown = themes.filter(name => name !== 'light' && !STUDIO_THEMES[name])
// Git Bash rewrites an argument such as /lab/x into a Windows path; lab/x also works.
if (!route || /^[A-Z]:/i.test(route) || unknown.length) {
  console.error(unknown.length
    ? `Unknown theme: ${unknown.join(', ')}. Choose from: light, ${Object.keys(STUDIO_THEMES).join(', ')}`
    : 'Usage: node scripts/screenshot-themes.mjs <route, such as lab/ml-foundations> [theme ...]')
  process.exit(1)
}

const path = route.replace(/^[#/]+/, '')
const folder = join(tmpdir(), 'upskillos-themes')
mkdirSync(folder, { recursive: true })

const server = await createServer({ server: { host: '127.0.0.1', port: 5199, strictPort: true }, logLevel: 'error' })
let browser
try {
  await server.listen()
  browser = await chromium.launch()
  for (const theme of themes) {
    const isLight = theme === 'light' || Boolean(STUDIO_THEMES[theme]?.forceLight)
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    await context.addInitScript(([studioTheme, mode, newsId]) => {
      localStorage.setItem('studio_theme', studioTheme)
      localStorage.setItem('oc-theme', mode)
      // A returning visitor: no welcome tour, no "What's new" dialog over the page
      localStorage.setItem('oc-tour-seen', '1')
      localStorage.setItem('oc-whatsnew-last-seen', newsId)
    }, [theme, isLight ? 'light' : 'dark', getLatestWhatsNewId()])
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(`http://127.0.0.1:5199/#/${path}`, { waitUntil: 'commit' })
    // The first page a cold dev server sends can take minutes to prepare.
    await page.waitForLoadState('networkidle', { timeout: 300_000 })
    const file = join(folder, `${path.replace(/[^a-z0-9]+/gi, '-')}-${theme}.png`)
    await page.screenshot({ path: file })
    console.log(`${theme}: ${file}${errors.length ? `\n  page errors: ${errors.join(' | ')}` : ''}`)
    await context.close()
  }
} finally {
  await browser?.close()
  await server.close()
}
