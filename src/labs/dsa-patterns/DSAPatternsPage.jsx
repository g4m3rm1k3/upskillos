import LessonSeriesPage from '../../components/lesson/player/LessonSeriesPage.jsx'
import { seriesFrom } from '../../components/lesson/player/lessonSeries.ts'

export const series = seriesFrom(import.meta.glob('./lessons/*.js', { eager: true, import: 'lesson' }), /lesson-(.+)\.js$/)

export default function DSAPatternsPage() {
  return <LessonSeriesPage base="/learn/dsa-patterns" series={series} />
}
