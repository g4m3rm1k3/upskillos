import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useLabSolved } from '../../../hooks/useLabProgress.js'
import LessonPlayer from './LessonPlayer.jsx'
import { challengeKeys } from './playerLogic.ts'

/**
 * The page of a narrated series: the lesson in the URL, with the rest of the series in its menu.
 * @param {{ base: string, series: import('./lessonSeries.ts').SeriesEntry[] }} props `base` is the route without the lesson
 */
export default function LessonSeriesPage({ base, series }) {
  const { lessonId } = useParams()
  const navigate = useNavigate()
  const { isSolved } = useLabSolved(series[0].lesson.series.id)
  const isDone = lesson => challengeKeys(lesson).length > 0 && challengeKeys(lesson).every(isSolved)
  if (!lessonId) return <Navigate to={`${base}/${series[0].id}`} replace />

  const index = series.findIndex(entry => entry.id === lessonId)
  if (index === -1) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 bg-app-bg text-app-muted">
        <p>This series has no lesson “{lessonId}”.</p>
        <Link to={`${base}/${series[0].id}`} className="text-app-accent underline">Start from the first lesson</Link>
      </div>
    )
  }

  const { lesson } = series[index]
  const next = series[index + 1]
  return (
    <LessonPlayer
      key={lesson.id}
      lesson={lesson}
      onBack={() => navigate('/labs')}
      onNext={next ? () => navigate(`${base}/${next.id}`) : null}
      nextTitle={next?.lesson.title}
      seriesLessons={series.map(({ id, lesson: other }) => ({ id, title: other.title, done: isDone(other), path: `${base}/${id}`, active: id === lessonId }))}
      onJumpToLesson={navigate}
    />
  )
}
