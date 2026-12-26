import { seriesFrom, withChallenges } from '../../components/lesson/player/lessonSeries.ts'
import challenges from './challenges/index.js'

export const series = withChallenges(
  seriesFrom(import.meta.glob('./lessons/css-*.js', { eager: true, import: 'lesson' }), /css-(\d+)/),
  challenges,
)
