// One list of everything a learner can open: apps and pages, tools, references, courses, project
// series, labs and games. It is put together from their registries, so nothing is typed twice and a
// new one shows up by itself. Explore, the Start menu and What's new read it.
//
// Load it lazily (as those three are): it pulls in every registry.
import { COURSES } from '../courses/index.js'
import { GAMES } from '../games/registry.js'
import { LABS } from '../labs/labRegistryLoader.js'
import { SERIES } from '../labs/project-studio/series.js'
import { TOOLS } from '../tools/toolLoader.js'
import { PAGES } from './appPages.js'
import { REFERENCE_ITEMS } from './referenceRegistry.js'

/** The kinds in the order they are shown. What is hardest to stumble on comes first. */
export const KINDS = [
  { id: 'page', label: 'Apps and pages', one: 'App' },
  { id: 'tool', label: 'Tools', one: 'Tool', hint: 'They open over the page you are on.' },
  { id: 'reference', label: 'References', one: 'Reference', hint: 'Look something up, close it, and you are back where you were.' },
  { id: 'course', label: 'Courses', one: 'Course' },
  { id: 'series', label: 'Projects', one: 'Project series', hint: 'Build one real program, step by step, in Project Studio.' },
  { id: 'lab', label: 'Labs', one: 'Lab' },
  { id: 'game', label: 'Games', one: 'Game' },
]

const labKeys = new Set(LABS.map(l => l.key))
const nav = (id, item, event, detail) => ({ id, label: item.label, emoji: item.emoji ?? '🔧', type: 'nav', event, detail, color: item.color })

// `pin` is what usePinLauncher opens, and what a favourite saves.
export const ENTRIES = [
  ...PAGES.map(p => ({ id: `page:${p.id}`, kind: 'page', ...pick(p), pin: { id: p.id, label: p.label, emoji: p.emoji, type: 'nav', path: p.path, event: p.event, detail: p.detail, color: p.color } })),
  ...TOOLS.map(t => ({ id: `tool:${t.key}`, kind: 'tool', ...pick(t), Icon: t.icon, glyph: t.glyph, pin: nav(`tool-${t.key}`, t, 'oc-open-tool', { tool: t.eventTool }) })),
  // Universal Calc is a lab as well: listed once, as the lab.
  ...REFERENCE_ITEMS.filter(r => !labKeys.has(r.key)).map(r => ({ id: `reference:${r.key}`, kind: 'reference', ...pick(r), pin: nav(r.key, r, 'oc-open-reference', { key: r.key }) })),
  ...COURSES.map(c => ({ id: `course:${c.key}`, kind: 'course', ...pick(c), emoji: c.icon, desc: c.description ?? '', tags: [c.domain], pin: { id: c.key, label: c.label, emoji: c.icon, type: 'course', path: c.path, color: c.color } })),
  ...SERIES.map(s => seriesEntry(s)),
  ...LABS.filter(l => !l.hidden).map(l => ({ id: `lab:${l.key}`, kind: 'lab', ...pick(l), tags: [...l.tags, l.subject], pin: { id: l.key, label: l.label, emoji: l.emoji, type: 'lab', path: l.path, labKey: l.key, event: l.event, color: l.color } })),
  ...GAMES.map(g => ({ id: `game:${g.key}`, kind: 'game', ...pick(g), pin: { id: g.key, label: g.label, emoji: g.emoji, type: 'game', path: g.path, gameKey: g.key, event: g.event, color: g.color } })),
]

function pick({ key, id, label, desc, emoji, color, tags }) {
  return { key: key ?? id, label, desc: desc ?? '', emoji, color, tags: tags ?? [] }
}

// The whole name, because a course may be called "C++" as well; and what it covers, from its own chapters.
function seriesEntry(s) {
  const label = s.label.replace(' — ', ': ')
  const chapter = i => s.chapters.at(i)?.[1].replace(/^[\w.]+ · /, '')
  const desc = s.chapters.length > 1 ? `${s.chapters.length} chapters, from “${chapter(0)}” to “${chapter(-1)}”.` : `Starts with “${chapter(0)}”.`
  return {
    id: `series:${s.key}`, kind: 'series', key: s.key, label, desc, emoji: '🧱', color: 'indigo', tags: ['project', 'build'],
    pin: { id: `series-${s.key}`, label, emoji: '🧱', type: 'nav', path: `/lab/project-studio?track=${s.chapters[0]?.[0] ?? s.prefix}`, color: 'indigo' },
  }
}

const byId = new Map(ENTRIES.map(e => [e.id, e]))
export const getEntry = id => byId.get(id) ?? null
