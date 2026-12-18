// @vitest-environment node
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { expect, it } from 'vitest'
import { builderReducer } from '../state/builderReducer'
import { lessonToState, newItem } from '../state/lessonState'
import { IMPORTED, evaluateLesson, importedModules } from './evaluateLesson'
import { editedLesson, lessonSource } from './saveLesson'

const COURSES = path.resolve('src/courses')
const FILES = Object.keys(import.meta.glob('/src/courses/*/[0-9]*/[0-9]*.js')).map(file => path.resolve(`.${file}`))

function itemEdits({ _id: sectionId, type, blocks, children }) {
  const edits = {}
  for (const [list, items] of Object.entries({ blocks, children })) {
    if (!items) continue
    const place = { sectionId, list, itemId: items[0]?._id }
    edits[`add to ${type} ${list}`] = { type: 'ADD_ITEM', ...place, item: { ...newItem('viz'), vizId: 'New', props: { a: [1] } } }
    if (items.length) edits[`remove from ${type} ${list}`] = { type: 'REMOVE_ITEM', ...place }
    if (items.length > 1) edits[`move in ${type} ${list}`] = { type: 'MOVE_ITEM', ...place, by: 1 }
  }
  return edits
}

function listEdits({ _id: id, type, items, cells }) {
  const edits = {}
  for (const [list, values] of Object.entries({ items, cells })) {
    if (!values?.length) continue
    const [first, ...rest] = values
    const update = next => ({ type: 'UPDATE_SECTION', id, updates: { [list]: next } })
    edits[`edit ${type} ${list}`] = update([{ ...first, title: 'Changed' }, ...rest])
    edits[`reorder ${type} ${list}`] = update([...rest, first, { id: 'added' }])
  }
  return edits
}

/** One of each kind of edit the builder can make to this lesson. */
function editsFor({ sections }) {
  const edits = {
    title: { type: 'SET_META', key: 'title', value: "A new 'title'" },
    hook: { type: 'SET_HOOK', key: 'question', value: 'Why\nnow?' },
  }
  for (const section of sections) {
    const { _id: id, type, prose } = section
    edits[`remove ${type}`] = { type: 'REMOVE_SECTION', id }
    if (prose?.length) {
      const rewritten = [...prose.slice(0, -1), 'Rewritten: $\\frac{1}{2}$ `code` ${x}']
      edits[`edit ${type} prose`] = { type: 'UPDATE_SECTION', id, updates: { prose: rewritten } }
      if (type !== 'math') edits[`convert ${type}`] = { type: 'CONVERT_TO_BLOCKS', sectionId: id }
    }
    Object.assign(edits, itemEdits(section), listEdits(section))
  }
  return edits
}

/** As JSON, with functions as text and diagrams as the import that stands for them. */
function comparable(lesson) {
  return JSON.stringify(lesson, (_, value) => {
    if (typeof value === 'function') return String(value).replace(/\s+/g, ' ')
    if (!value || typeof value !== 'object' || Array.isArray(value)) return value
    if (Object.keys(value).join() === 'importPath') return `${IMPORTED}${value.importPath}?url`
    return Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)))
  })
}

async function loadModules(file, source) {
  const load = async name => [name, await import(/* @vite-ignore */ pathToFileURL(path.resolve(path.dirname(file), name)).href)]
  return Object.fromEntries(await Promise.all(importedModules(source).map(load)))
}

it('every lesson is saved correctly after every kind of edit', async () => {
  const problems = []
  let checked = 0
  for (const file of FILES) {
    const name = path.relative(COURSES, file)
    const source = readFileSync(file, 'utf8')
    const modules = await loadModules(file, source)
    const state = lessonToState(evaluateLesson(source, modules), 'demo-1', 'demo', source)
    if (lessonSource(state) !== source) problems.push(`${name}: changed without an edit`)
    for (const [edit, action] of Object.entries(editsFor(state))) {
      checked += 1
      try {
        const edited = builderReducer(state, action)
        const saved = comparable(evaluateLesson(lessonSource(edited), modules))
        if (saved !== comparable(editedLesson(edited))) problems.push(`${name}, ${edit}: the file says something else`)
      } catch (error) {
        problems.push(`${name}, ${edit}: ${error.message.slice(0, 200)}`)
      }
    }
  }
  expect(problems.slice(0, 40), `${problems.length} problems in ${checked} edits`).toEqual([])
  expect(checked).toBeGreaterThan(10_000)
}, 600_000)
