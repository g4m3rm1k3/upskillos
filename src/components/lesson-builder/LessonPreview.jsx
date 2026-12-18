// The right column: the lesson as learners will see it, drawn by the lesson page's own components.

import { Component, useEffect, useMemo, useState } from 'react'
import { ProgressContext } from '../../context/ProgressContext.jsx'
import LessonContent from '../lesson/LessonContent.jsx'
import { isFields, isImportedFile } from './saving/edits'
import { editedLesson } from './saving/saveLesson'

const REDRAW_DELAY_MS = 400

// Answering a quiz in the preview must not count as progress in the lesson.
const ignore = () => {}
const NO_PROGRESS = {
  setQuizScore: ignore, markCheckpoint: ignore, setQuizStates: ignore, ensureQuizTotal: ignore, getQuizStates: () => ({}),
  progress: {}, markSelfCheck: ignore,
}

/** Half-typed content can break a visualization. The next edit draws the lesson again. */
class PreviewBoundary extends Component {
  state = { error: null, lesson: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  static getDerivedStateFromProps({ lesson }, state) {
    return lesson === state.lesson ? null : { error: null, lesson }
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    return <p role="alert" className="text-sm text-app-error">This can’t be shown yet: {error.message}</p>
  }
}

function useDelayed(value) {
  const [delayed, setDelayed] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDelayed(value), REDRAW_DELAY_MS)
    return () => clearTimeout(timer)
  }, [value])
  return delayed
}

/** The lesson with an address for each picture chosen in the builder. Only a local copy has the file. */
function withPictures(value, courseId) {
  if (isImportedFile(value)) return `/src/courses/${courseId}/diagrams/${value.importPath.split('/').pop()}`
  if (Array.isArray(value)) return value.map(item => withPictures(item, courseId))
  if (!isFields(value)) return value
  return Object.fromEntries(Object.entries(value).map(([key, field]) => [key, withPictures(field, courseId)]))
}

export default function LessonPreview({ state }) {
  const delayed = useDelayed(state)
  const lesson = useMemo(() => withPictures(editedLesson(delayed), delayed.chapterId.replace(/-\d+$/, '')), [delayed])
  return (
    <ProgressContext.Provider value={NO_PROGRESS}>
      <div className="p-6">
        <h1 className="text-3xl font-bold text-app-text">{lesson.title || 'Untitled lesson'}</h1>
        {lesson.subtitle && <p className="mb-8 mt-2 text-app-muted">{lesson.subtitle}</p>}
        <PreviewBoundary lesson={lesson}>
          <LessonContent lesson={lesson} progressKey="" />
        </PreviewBoundary>
      </div>
    </ProgressContext.Provider>
  )
}
