// @vitest-environment happy-dom
// Nothing in the app may be hidden: every page is in a list a learner can search, says what it does, and
// opens. A page or tool added without that fails here.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { PAGES, UNLISTED_ROUTES } from './appPages.js'
import { ENTRIES, KINDS, getEntry } from './everything.js'
import feed from './whatsNewFeed.json'
import { LABS } from '../labs/labRegistryLoader.js'
import { SERIES } from '../labs/project-studio/series.js'
import { GOALS, buildSteps } from '../context/TourContext.jsx'
import { searchEverything } from '../components/explore/searchEverything.js'

const app = readFileSync('src/App.jsx', 'utf8')
// Every <Route path="…" element={…}>, over one line or several.
const routes = [...app.matchAll(/<Route\s+path="([^"]+)"\s+element=\{([\s\S]*?)\}\s*\/>/g)].map(([, path, element]) => ({ path, element }))

function sources(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(f => {
    const path = join(dir, f.name)
    if (f.isDirectory()) return sources(path)
    return /\.[jt]sx$/.test(f.name) && !f.name.includes('.test.') ? [readFileSync(path, 'utf8')] : []
  })
}

describe('finding things', () => {
  it('lists every page of the app, or says why not', () => {
    expect(routes.length).toBeGreaterThan(30)
    const listed = new Set(ENTRIES.map(e => e.pin.path).filter(Boolean).map(p => p.replace(/^\//, '').split('?')[0]))
    const labRoutes = new Set(LABS.flatMap(l => [l.path, ...(l.routes ?? [])]).filter(Boolean).map(p => p.replace(/^\//, '')))
    const opened = new Set(ENTRIES.map(e => e.key))
    const missing = routes
      .filter(r => !r.path.includes(':') && !r.path.includes('*') && !r.element.includes('<Navigate'))
      .map(r => r.path.replace(/^\//, ''))
      .filter(p => !listed.has(p) && !labRoutes.has(p) && !opened.has(p) && !(p in UNLISTED_ROUTES))
    expect(missing, 'add these to src/data/appPages.js').toEqual([])
  })

  it('opens pages that exist', () => {
    const paths = new Set(routes.map(r => r.path.replace(/^\//, '')))
    const labRoutes = new Set(LABS.flatMap(l => [l.path, ...(l.routes ?? [])]).filter(Boolean).map(p => p.replace(/^\//, '')))
    const dead = PAGES.filter(p => p.path && !paths.has(p.path.slice(1)) && !labRoutes.has(p.path.slice(1))).map(p => p.path)
    expect(dead).toEqual([])
  })

  it('says what everything does', () => {
    expect(ENTRIES.filter(e => e.desc.length < 12).map(e => e.id)).toEqual([])
    expect(new Set(ENTRIES.map(e => e.kind))).toEqual(new Set(KINDS.map(k => k.id)))
    expect(new Set(ENTRIES.map(e => e.id)).size).toBe(ENTRIES.length)
  })

  it('puts the best match first', () => {
    expect(searchEverything('html reference')[0].id).toBe('reference:style-a-page')
    expect(searchEverything('health')[0].id).toBe('page:health')
  })

  it.each([
    ['calendar', 'page:calendar'], ['health', 'page:health'], ['calender', 'page:calendar'], ['html', 'reference:style-a-page'],
    ['matrix', 'tool:matrix-reducer'], ['python', 'course:python'], ['download', 'page:desktop-app'],
  ])('finds %s', (query, id) => {
    expect(searchEverything(query).slice(0, 12).map(e => e.id)).toContain(id)
  })
})

describe('What’s new', () => {
  it('knows everything in the generated feed', () => {
    const hidden = new Set(LABS.filter(l => l.hidden).map(l => `lab:${l.key}`))
    const unknown = [...feed.items, ...feed.lessons].map(i => i.id).filter(id => !getEntry(id) && !hidden.has(id))
    expect(unknown).toEqual([])
  })

  it('opens Project Studio at each project’s own first chapter', () => {
    for (const s of SERIES) expect(getEntry(`series:${s.key}`).pin.path).toContain(`?track=${s.chapters[0]?.[0] ?? s.prefix}`)
  })
})

describe('the welcome', () => {
  it('points at things that are in the app', () => {
    const all = sources('src/components').join('\n')
    for (const step of [...buildSteps(true), ...buildSteps(false)]) {
      if (step.target) expect(all, step.id).toMatch(new RegExp(`(data-)?tour="${step.target.match(/"(.+)"/)[1]}"`))
    }
    for (const steps of [buildSteps(true), buildSteps(false)]) expect(steps.filter(s => s.isLast)).toEqual([steps.at(-1)])
  })

  it('sends each goal to a page or a tab that exists', () => {
    const tabs = KINDS.map(k => k.id)
    for (const g of GOALS) {
      if (g.path) expect(g.path === '/paths' || LABS.some(l => `/lab/${l.key}` === g.path), g.id).toBe(true)
      else expect(tabs).toContain(g.detail.tab)
    }
  })
})
