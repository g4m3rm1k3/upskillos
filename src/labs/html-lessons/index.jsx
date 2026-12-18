import { useState } from 'react'
import HtmlLabLesson from '../html-lab/HtmlLab/HtmlLabLesson'
import LessonCatalog from '../html-lab/HtmlLab/lessons/LessonCatalog'
import { LESSONS } from '../html-lab/HtmlLab/lessons/catalog'
import { lessonProgressKey } from '../html-lab/HtmlLab/lessons/lessonHelpers'
import { useProgress } from '../../hooks/useProgress.js'

export default function HtmlLabLessonsEntry({ onBack }) {
  const [activeLessonId, setActiveLessonId] = useState(null)
  const { markVisited } = useProgress()

  const selectLesson = (lessonId) => {
    markVisited(lessonProgressKey(lessonId))
    setActiveLessonId(lessonId)
  }

  const activeLesson = LESSONS.find((l) => l.id === activeLessonId) ?? null

  return (
    <div style={{ width: '100%', height: '100vh', overflow: 'hidden' }}>
      {activeLesson ? (
        <HtmlLabLesson lesson={activeLesson} onBack={() => setActiveLessonId(null)} />
      ) : (
        <LessonCatalog lessons={LESSONS} onSelect={selectLesson} onBack={onBack} />
      )}
    </div>
  )
}
