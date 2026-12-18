import { expect, it } from 'vitest'
import { youTubeId } from '../components/video-player/youTube'
import { getCourseMeta } from './courseLoader.js'
import { loadLessonSource } from './lessonSource.js'
import { COURSES_WITH_VIDEOS, loadAllVideos, loadCourseVideos } from './videoCatalog.js'

it('lists only real courses, and every video has a title and a YouTube address', async () => {
  expect(COURSES_WITH_VIDEOS.filter(id => !getCourseMeta(id))).toEqual([])
  const videos = await loadAllVideos()
  expect(videos.length).toBeGreaterThan(1000)
  expect(videos.filter(v => !v.id || !v.title || v.title.includes('\\') || !youTubeId(v.url))).toEqual([])
})

it('gives an empty list for a course without videos', async () => {
  expect(await loadCourseVideos('no-such-course')).toEqual([])
})

it('loads a lesson’s file as text', async () => {
  expect(await loadLessonSource('calculus-2', 'limit-laws')).toContain('export default')
  expect(await loadLessonSource('calculus-2', 'no-such-lesson')).toBe('')
})
