import { lazy } from 'react'

export default {
  label: "Lesson Builder",
  emoji: "🔨",
  color: "amber",
  kind: "builder",
  desc: "Write a lesson or improve one, with the finished page beside you, and send it to the project.",
  path: "/lesson-builder",
  tags: ["Tools", "Content", "Creator"],
  cover: {
    grad: "from-amber-700 via-orange-800 to-red-950",
    mark: "🔨",
    sub: "Write · Preview · Send"
  },
  order: 35,
  routes: ['/lesson-builder', '/lesson-builder/:chapterId/:lessonSlug'],
  component: lazy(() => import('../../pages/LessonBuilderPage.jsx')),
}
