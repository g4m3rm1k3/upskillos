// The lessons a learner opened and hasn't finished, most recent first: what "Continue where you left
// off" offers on the home and profile pages. LessonPage stamps lastVisitedAt when a lesson opens.
import { getAllCourses, getChapters } from '../courses/courseLoader.js'
import { buildProgressKey } from '../context/progressMigration.ts'

const COURSES = getAllCourses().map(course => ({
  course,
  lessons: getChapters(course.key).flatMap(ch => ch.lessons.map(l => ({ ...l, chapterId: ch.number }))),
}))

export function continueLessons(progress, getLessonProgress, limit = 6) {
  const items = []
  for (const { course, lessons } of COURSES) {
    for (const lesson of lessons) {
      const key = buildProgressKey(course.key, lesson)
      const lastVisitedAt = progress?.[key]?.lastVisitedAt
      if (!lastVisitedAt) continue
      const lp = getLessonProgress(key)
      if (lp.status === 'complete') continue
      items.push({
        key, courseLabel: course.label, courseColor: course.color, path: `/chapter/${lesson.chapterId}/${lesson.slug}`,
        title: lesson.title, lastVisitedAt, percent: lp.percent,
        // Where in it: the quiz score when there is one ("quiz 1 of 4 right").
        position: lp.total > 0 ? `quiz ${lp.correct} of ${lp.total} right` : lp.percent > 0 ? `${lp.percent}% complete` : 'started',
      })
    }
  }
  return items.sort((a, b) => b.lastVisitedAt - a.lastVisitedAt).slice(0, limit)
}
