import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { getChapters, getCourseMeta } from '../../courses/courseLoader.js'
import { COURSES_WITH_VIDEOS } from '../../courses/videoCatalog.js'

const COURSES = COURSES_WITH_VIDEOS.map(getCourseMeta).sort((a, b) => a.label.localeCompare(b.label))

/** Course, then chapter, then lesson. `onChooseLesson` gets the lesson's "<chapter>/<slug>". */
export default function CourseBrowser({ onChooseLesson }) {
  const [course, setCourse] = useState(null)
  const [chapter, setChapter] = useState(null)

  const openCourse = next => { setCourse(next); setChapter(null) }
  let rows
  if (chapter) rows = chapter.lessons.map(lesson => ({ key: lesson.slug, label: lesson.title, open: () => onChooseLesson(`${chapter.number}/${lesson.slug}`) }))
  else if (course) rows = getChapters(course.id).map(ch => ({ key: ch.number, label: ch.title, open: () => setChapter(ch) }))
  else rows = COURSES.map(c => ({ key: c.id, label: `${c.icon} ${c.label}`, open: () => openCourse(c) }))

  return (
    <>
      <nav aria-label="Where you are" className="mb-1 flex flex-wrap items-center gap-1 px-1 text-xs text-app-muted">
        <button type="button" onClick={() => openCourse(null)} className="hover:text-app-accent">Courses</button>
        {course && <><ChevronRight size={12} /><button type="button" onClick={() => setChapter(null)} className="hover:text-app-accent">{course.label}</button></>}
        {chapter && <><ChevronRight size={12} /><span>{chapter.title}</span></>}
      </nav>
      <ul>
        {rows.map(({ key, label, open }) => (
          <li key={key}>
            <button type="button" onClick={open} className="flex w-full items-center justify-between rounded-lg p-2 text-left text-xs hover:bg-app-sunk">
              {label} <ChevronRight size={14} className="flex-shrink-0 text-app-muted" />
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
