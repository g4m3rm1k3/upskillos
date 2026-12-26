import LessonSeriesPage from '../../components/lesson/player/LessonSeriesPage.jsx'
import { series } from './series.js'

export default function CSSMasteryPage() {
  return <LessonSeriesPage base="/web-learn/css-mastery" series={series} />
}
