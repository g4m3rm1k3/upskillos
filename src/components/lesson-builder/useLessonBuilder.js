// The lesson being edited: its state, undo, and the draft kept in this browser until it is saved.

import { useCallback, useEffect, useReducer, useRef } from 'react'
import { loadLesson } from '../../courses/courseLoader.js'
import { loadLessonSource } from '../../courses/lessonSource.js'
import { builderReducer } from './state/builderReducer'
import { readDraft, writeDraft } from './state/drafts.js'
import { draftOf, lessonToState, newLessonToState } from './state/lessonState'

const UNDO_STEPS = 100
const TYPING_PAUSE_MS = 1000
const DRAFT_DELAY_MS = 500

/** The part of an action that says what it edits, so typing in one place is undone as one step. */
function target({ type, id, key, itemId, updates }) {
  return [type, id, key, itemId, Object.keys(updates ?? {}).join()].join('|')
}

const START = { state: null, error: null, past: [], lastEdit: null }

function historyReducer(history, action) {
  switch (action.type) {
    case 'OPEN': return { ...START, state: action.state }
    case 'FAIL': return { ...START, error: action.error }
    case 'UNDO': {
      const { past } = history
      return past.length ? { ...history, state: past[past.length - 1], past: past.slice(0, -1), lastEdit: null } : history
    }
    default: {
      const state = builderReducer(history.state, action.edit)
      if (state === history.state) return history
      const edit = { target: target(action.edit), time: action.time }
      const isTyping = /^(SET|UPDATE)_/.test(action.edit.type)
        && history.lastEdit?.target === edit.target && edit.time - history.lastEdit.time < TYPING_PAUSE_MS
      const past = isTyping ? history.past : [...history.past, history.state].slice(-UNDO_STEPS)
      return { ...history, state, past, lastEdit: edit }
    }
  }
}

async function openLesson(chapterId, lessonSlug) {
  const entry = readDraft(chapterId, lessonSlug)
  const [lesson, source] = await Promise.all([loadLesson(chapterId, lessonSlug), loadLessonSource(chapterId, lessonSlug)])
  if (lesson) return lessonToState(lesson, chapterId, lessonSlug, source, entry?.draft)
  if (entry?.isNew) return newLessonToState(entry.draft.after, chapterId, lessonSlug)
  throw new Error('There is no such lesson.')
}

function saveDraft(state) {
  writeDraft(state.chapterId, state.lessonSlug, { title: state.meta.title, isNew: !state.original, draft: draftOf(state) })
}

/** Keeps the draft up to date: shortly after each edit, and on leaving the page. */
function useDraft(state) {
  const latest = useRef(state)

  useEffect(() => {
    latest.current = state
    if (!state) return undefined
    const timer = setTimeout(() => saveDraft(state), DRAFT_DELAY_MS)
    return () => clearTimeout(timer)
  }, [state])

  useEffect(() => {
    const save = () => { if (latest.current) saveDraft(latest.current) }
    window.addEventListener('pagehide', save)
    return () => {
      window.removeEventListener('pagehide', save)
      save()
    }
  }, [])
}

/** Opens a lesson, or a new one that is still only a draft, with any unsaved edits to it. */
export function useLessonBuilder(chapterId, lessonSlug) {
  const [history, send] = useReducer(historyReducer, START)
  const { state, error, past } = history

  useEffect(() => {
    let current = true
    openLesson(chapterId, lessonSlug).then(
      opened => { if (current) send({ type: 'OPEN', state: opened }) },
      problem => { if (current) send({ type: 'FAIL', error: problem.message }) },
    )
    return () => { current = false }
  }, [chapterId, lessonSlug])

  useDraft(state)

  const reopen = useCallback(saved => send({ type: 'OPEN', state: saved }), [])
  const dispatch = useCallback(edit => send({ type: 'EDIT', edit, time: Date.now() }), [])
  const undo = useCallback(() => send({ type: 'UNDO' }), [])
  return { state, error, reopen, dispatch, undo, canUndo: past.length > 0 }
}
