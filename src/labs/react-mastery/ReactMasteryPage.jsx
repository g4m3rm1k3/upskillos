import LessonSeriesPage from '../../components/lesson/player/LessonSeriesPage.jsx'
import { series } from './series.js'

export default function ReactMasteryPage() {
  return <LessonSeriesPage base="/web-learn/react-mastery" series={series} />
}
