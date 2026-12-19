import { useMemo } from 'react'
import { loadLesson } from '../../courses/courseLoader.js'
import { loadCourseVideos } from '../../courses/videoCatalog.js'
import { lessonVideoSections, parseLessonKey, type LessonInfo, type Video } from './lessonVideos'
import { useLoaded } from './useLoaded'

const list = (value: unknown) => Array.isArray(value) ? value : []

// The course index has only titles, so a lesson's tags and videos come from the lesson file itself.
// On a lesson page that file is already loaded.
async function loadInfo(lessonKey: string): Promise<LessonInfo> {
  const { course, chapter, slug } = parseLessonKey(lessonKey)!
  const lesson = await loadLesson(`${course}-${chapter}`, slug)
  return { tags: list(lesson?.tags), videos: list(lesson?.videos) }
}

/** The videos that go with a lesson, in groups. Without a lesson there are none. */
export function useLessonVideos(lessonKey: string | null, ownVideos: Video[]) {
  const course = parseLessonKey(lessonKey)?.course ?? null
  const courseVideos = useLoaded<Video[]>(loadCourseVideos, course)
  const lesson = useLoaded(loadInfo, course && lessonKey)
  const sections = useMemo(
    () => lessonVideoSections({ lessonKey, ownVideos, courseVideos: courseVideos.value ?? [], lesson: lesson.value }),
    [lessonKey, ownVideos, courseVideos.value, lesson.value],
  )
  return { sections, tags: lesson.value?.tags ?? [], status: courseVideos.status }
}
