import { seriesFrom, withChallenges } from '../../components/lesson/player/lessonSeries.ts'
import challenges from './challenges/index.js'

// The three starter lessons come first and have ids s1 to s3.
export const series = withChallenges([
  ...seriesFrom(import.meta.glob('./react-s*.js', { eager: true, import: 'lesson' }), /react-s0(\d)/).map(entry => ({ ...entry, id: `s${entry.id}` })),
  ...seriesFrom(import.meta.glob('./react-[0-9]*.js', { eager: true, import: 'lesson' }), /react-(\d+)/),
], challenges)
