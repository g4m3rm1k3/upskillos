// The builder without a lesson open: go on with a draft, start a lesson, or pick one to edit.

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getAllCourses, getChapters, isLessonIdTaken, lessonFilePath, newLessonFile } from '../../courses/courseLoader.js'
import { Button, IconButton, INPUT, Labelled } from './forms/controls.jsx'
import LessonSearch from './LessonSearch.jsx'
import { listDrafts, readDraft, removeDraft, writeDraft } from './state/drafts.js'

const COURSES = getAllCourses().filter(({ key }) => getChapters(key).length > 0)

function slugOf(title) {
  return title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9\s-]/g, '').trim().replace(/[\s-]+/g, '-')
}

/** An id no lesson has. Progress is saved under it, so it never changes afterwards. */
function newLessonId(chapterId, slug) {
  const id = `${chapterId}-${slug}`
  let free = id
  for (let n = 2; isLessonIdTaken(free); n += 1) free = `${id}-${n}`
  return free
}

function NewLesson({ onOpen }) {
  const [courseId, setCourseId] = useState(COURSES[0].key)
  const [chapterId, setChapterId] = useState(getChapters(COURSES[0].key)[0].number)
  const [title, setTitle] = useState('')
  const slug = slugOf(title)
  const isTaken = Boolean(lessonFilePath(chapterId, slug) || readDraft(chapterId, slug))

  const chooseCourse = event => {
    setCourseId(event.target.value)
    setChapterId(getChapters(event.target.value)[0].number)
  }
  const start = event => {
    event.preventDefault()
    const { order } = newLessonFile(chapterId, slug)
    const lesson = { id: newLessonId(chapterId, slug), slug, chapter: chapterId, order, title: title.trim() }
    writeDraft(chapterId, slug, { title: lesson.title, isNew: true, draft: { before: {}, after: lesson } })
    onOpen({ chapterId, slug })
  }

  return (
    <form onSubmit={start} className="space-y-3">
      <Labelled label="Title">
        <input value={title} onChange={event => setTitle(event.target.value)} className={INPUT} />
      </Labelled>
      <Labelled label="Course">
        <select value={courseId} onChange={chooseCourse} className={INPUT}>
          {COURSES.map(({ key, label }) => <option key={key} value={key}>{label}</option>)}
        </select>
      </Labelled>
      <Labelled label="Chapter">
        <select value={chapterId} onChange={event => setChapterId(event.target.value)} className={INPUT}>
          {getChapters(courseId).map(chapter => <option key={chapter.number} value={chapter.number}>{chapter.title}</option>)}
        </select>
      </Labelled>
      {isTaken && <p className="text-sm text-app-error">This chapter already has a lesson with that title.</p>}
      <Button type="submit" look="main" disabled={!slug || isTaken}>Start writing</Button>
    </form>
  )
}

function Drafts({ onOpen }) {
  const [drafts, setDrafts] = useState(listDrafts)
  if (drafts.length === 0) return null
  const discard = ({ chapterId, lessonSlug }) => {
    removeDraft(chapterId, lessonSlug)
    setDrafts(listDrafts())
  }
  return (
    <Panel title="Go on with">
      <ul className="space-y-1">
        {drafts.map(draft => (
          <li key={`${draft.chapterId}/${draft.lessonSlug}`} className="flex items-center gap-2">
            <button type="button" onClick={() => onOpen({ chapterId: draft.chapterId, slug: draft.lessonSlug })} className="flex-1 rounded-lg px-3 py-2 text-left text-sm text-app-text hover:bg-app-sunk">
              {draft.title} <span className="text-app-muted">({draft.isNew ? 'new lesson' : 'unsaved edits'} in {draft.chapterId})</span>
            </button>
            <IconButton label={`Discard the draft of ${draft.title}`} danger onClick={() => { if (window.confirm(`Discard your draft of “${draft.title}”? This can’t be undone.`)) discard(draft) }}>✕</IconButton>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

function Panel({ title, children }) {
  return (
    <section className="space-y-3 rounded-xl border border-app-line bg-app-panel p-5">
      <h2 className="text-lg font-semibold text-app-text">{title}</h2>
      {children}
    </section>
  )
}

export default function BuilderHome() {
  const navigate = useNavigate()
  const open = ({ chapterId, slug }) => navigate(`/lesson-builder/${chapterId}/${slug}`)
  return (
    <div className="flex-1 overflow-y-auto bg-app-bg">
      <div className="mx-auto max-w-4xl space-y-5 p-6">
        <header>
          <h1 className="text-2xl font-bold text-app-text">Lesson Builder</h1>
          <p className="mt-1 text-app-muted">Write a lesson, or improve one, with the finished page beside you. Your edits stay in this browser until you save or send them.</p>
        </header>
        <Drafts onOpen={open} />
        <div className="grid items-start gap-5 md:grid-cols-2">
          <Panel title="Write a new lesson"><NewLesson onOpen={open} /></Panel>
          <Panel title="Improve a lesson"><LessonSearch onSelect={open} /></Panel>
        </div>
      </div>
    </div>
  )
}
