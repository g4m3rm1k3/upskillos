import LessonSeriesPage from '../../components/lesson/player/LessonSeriesPage.jsx'
import { seriesFrom } from '../../components/lesson/player/lessonSeries.ts'

// The three starter lessons come first and have ids s1 to s3.
export const series = [
  ...seriesFrom(import.meta.glob('./react-s*.js', { eager: true, import: 'lesson' }), /react-s0(\d)/).map(entry => ({ ...entry, id: `s${entry.id}` })),
  ...seriesFrom(import.meta.glob('./react-[0-9]*.js', { eager: true, import: 'lesson' }), /react-(\d+)/),
]

export default function ReactMasteryPage() {
  return <LessonSeriesPage base="/web-learn/react-mastery" series={series} />
}
