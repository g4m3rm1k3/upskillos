// Finds a lesson's title and address from its id, without loading the lesson.
import LESSON_IDS from '../data/lessonIds.json'
import LESSON_TITLES from '../data/lessonTitles.json'

export interface LessonRef {
  title: string
  /** In-app route, for react-router's <Link>. */
  href: string
}

// Lesson id -> its "<course>-<chapter>/<slug>" keys. A few ids are shared by two courses.
const keysById = new Map<string, string[]>()
for (const [key, id] of Object.entries(LESSON_IDS as Record<string, string>)) {
  keysById.set(id, [...(keysById.get(id) ?? []), key])
}

const courseOf = (key: string) => key.replace(/-\d+\/.*$/, '')

/**
 * The lesson with this id, or null. When two courses share the id, the one in
 * `courseId` is meant; without that hint the id is ambiguous and nothing is returned.
 */
export function findLessonById(id: string, courseId?: string): LessonRef | null {
  const keys = keysById.get(id) ?? []
  const key = keys.length === 1 ? keys[0] : keys.find(k => courseOf(k) === courseId)
  if (!key) return null
  return { title: (LESSON_TITLES as Record<string, string>)[key] ?? id, href: `/chapter/${key}` }
}
