import LessonSeriesPage from '../../components/lesson/player/LessonSeriesPage.jsx'
import { seriesFrom } from '../../components/lesson/player/lessonSeries.ts'

export const series = seriesFrom(import.meta.glob('./lessons/css-*.js', { eager: true, import: 'lesson' }), /css-(\d+)/)

export default function CSSMasteryPage() {
  return <LessonSeriesPage base="/web-learn/css-mastery" series={series} />
}
