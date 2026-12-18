// @vitest-environment happy-dom
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { listDrafts, writeDraft } from './state/drafts.js'
import { afterSaving, lessonSource } from './saving/saveLesson'
import { useLessonBuilder } from './useLessonBuilder.js'

const SOURCE = `export default {
  id: 'limits-1',
  title: 'Limits', // the first lesson
  hook: { question: 'How close is close?' },
}
`
const LESSON = { id: 'limits-1', title: 'Limits', hook: { question: 'How close is close?' } }

vi.mock('../../courses/courseLoader.js', () => ({ loadLesson: async (_, slug) => (slug === 'limits' ? LESSON : null) }))
vi.mock('../../courses/lessonSource.js', () => ({ loadLessonSource: async (_, slug) => (slug === 'limits' ? SOURCE : null) }))

const setTitle = value => ({ type: 'SET_META', key: 'title', value })

async function open(slug = 'limits') {
  const { result, unmount } = renderHook(() => useLessonBuilder('calculus-1', slug))
  await waitFor(() => expect(result.current.state ?? result.current.error).toBeTruthy())
  return { builder: () => result.current, edit: edit => act(() => result.current.dispatch(edit)), unmount }
}

beforeEach(() => localStorage.clear())

it('undoes what was typed in one field as one step', async () => {
  const { builder, edit } = await open()
  edit(setTitle('L'))
  edit(setTitle('Li'))
  edit({ type: 'ADD_SECTION', sectionType: 'quiz' })
  expect(builder().state.sections).toHaveLength(1)

  act(() => builder().undo())
  expect(builder().state.sections).toHaveLength(0)
  expect(builder().state.meta.title).toBe('Li')
  act(() => builder().undo())
  expect(builder().state.meta.title).toBe('Limits')
  expect(builder().canUndo).toBe(false)
})

it('keeps unsaved edits as a draft, and forgets the draft once they are saved', async () => {
  const first = await open()
  first.edit(setTitle('Getting close'))
  first.unmount()
  expect(listDrafts()).toEqual([{ chapterId: 'calculus-1', lessonSlug: 'limits', title: 'Getting close', isNew: false }])

  const second = await open()
  expect(second.builder().state.meta.title).toBe('Getting close')
  const saved = lessonSource(second.builder().state)
  expect(saved).toBe(SOURCE.replace("'Limits'", "'Getting close'"))

  act(() => second.builder().reopen(afterSaving(second.builder().state)))
  expect(lessonSource(second.builder().state)).toBe(saved)
  second.unmount()
  expect(listDrafts()).toEqual([])
})

it('opens a new lesson from its draft, and says when there is no such lesson', async () => {
  const after = { id: 'new-1', title: 'New', slug: 'new' }
  writeDraft('calculus-1', 'new', { title: 'New', isNew: true, draft: { before: {}, after } })
  const { builder } = await open('new')
  expect(builder().state.meta.title).toBe('New')
  expect(lessonSource(builder().state)).toContain("id: 'new-1'")

  expect((await open('missing')).builder().error).toBe('There is no such lesson.')
})
