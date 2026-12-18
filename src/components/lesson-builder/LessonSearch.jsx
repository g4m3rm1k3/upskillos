// Finds a lesson in any course by its title, course or address.

import { useMemo, useState } from 'react'
import { getAllChapters, getAllCourses } from '../../courses/courseLoader.js'
import { INPUT } from './forms/controls.jsx'

const MOST_SHOWN = 30

function everyLesson() {
  const courseNames = Object.fromEntries(getAllCourses().map(({ key, label }) => [key, label]))
  return getAllChapters().flatMap(({ number, title, course, lessons }) =>
    lessons.map(lesson => ({ chapterId: number, chapterTitle: title, course: courseNames[course] ?? course, ...lesson })))
}

export default function LessonSearch({ selected, onSelect }) {
  const [query, setQuery] = useState('')
  const lessons = useMemo(everyLesson, [])
  const wanted = query.trim().toLowerCase()
  const found = lessons.filter(({ title, course, slug }) => [title, course, slug].some(text => text.toLowerCase().includes(wanted))).slice(0, MOST_SHOWN)

  return (
    <div className="space-y-2">
      <input type="search" aria-label="Find a lesson" placeholder="Find a lesson…" value={query} onChange={event => setQuery(event.target.value)} className={INPUT} />
      <ul className="max-h-72 divide-y divide-app-line overflow-y-auto rounded-lg border border-app-line">
        {found.map(lesson => {
          const isSelected = selected?.chapterId === lesson.chapterId && selected.slug === lesson.slug
          return (
            <li key={`${lesson.chapterId}/${lesson.slug}`}>
              <button type="button" aria-pressed={isSelected} onClick={() => onSelect(lesson)} className={`w-full px-3 py-2 text-left text-sm ${isSelected ? 'bg-app-accent-soft' : 'hover:bg-app-sunk'}`}>
                <span className="block text-app-text">{lesson.title}</span>
                <span className="block text-xs text-app-muted">{lesson.course} / {lesson.chapterTitle}</span>
              </button>
            </li>
          )
        })}
        {found.length === 0 && <li className="px-3 py-2 text-sm text-app-muted">No lesson matches “{query}”.</li>}
      </ul>
    </div>
  )
}
