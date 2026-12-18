import { useMemo } from 'react'
import { loadLesson } from '../../courses/courseLoader.js'
import { loadCourseVideos } from '../../courses/videoCatalog.js'
import { lessonVideoSections, parseLessonKey, type Video } from './lessonVideos'
import { useLoaded } from './useLoaded'

// The course index has only titles, so a lesson's tags come from the lesson file itself.
// On a lesson page that file is already loaded.
async function loadTags(lessonKey: string): Promise<string[]> {
  const { course, chapter, slug } = parseLessonKey(lessonKey)!
  const lesson = await loadLesson(`${course}-${chapter}`, slug)
  return Array.isArray(lesson?.tags) ? lesson.tags : []
}

/** The videos that go with a lesson, in groups. Without a lesson there are none. */
export function useLessonVideos(lessonKey: string | null, ownVideos: Video[]) {
  const course = parseLessonKey(lessonKey)?.course ?? null
  const courseVideos = useLoaded<Video[]>(loadCourseVideos, course)
  const tags = useLoaded(loadTags, course && lessonKey)
  const sections = useMemo(
    () => lessonVideoSections({ lessonKey, ownVideos, courseVideos: courseVideos.value ?? [], tags: tags.value }),
    [lessonKey, ownVideos, courseVideos.value, tags.value],
  )
  return { sections, tags: tags.value ?? [], status: courseVideos.status }
}
