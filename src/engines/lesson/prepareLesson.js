// Gives every lesson the same shape before it is drawn. It adds no text of its own: what a
// learner reads comes from the lesson file.

const list = (value) => Array.isArray(value) ? value : []

const section = (value) => ({ ...value, prose: list(value?.prose), callouts: list(value?.callouts) })

// The video window shows a lesson's videos (lessonVideos.ts), so the page leaves them out.
const VIDEO_IDS = new Set(['VideoEmbed', 'VideoCarousel'])

function withoutVideos(value) {
  if (Array.isArray(value)) {
    return value.filter((item) => !VIDEO_IDS.has(item?.id) && !VIDEO_IDS.has(item?.props?.id)).map(withoutVideos)
  }
  if (value === null || typeof value !== 'object') return value
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, withoutVideos(item)]))
}

export function prepareLesson(lesson) {
  if (!lesson) return lesson
  return withoutVideos({
    ...lesson,
    // About 110 lessons write their hook as plain text.
    hook: typeof lesson.hook === 'string' ? { realWorldContext: lesson.hook } : { ...lesson.hook },
    intuition: section(lesson.intuition),
    math: section(lesson.math),
    rigor: section(lesson.rigor),
    examples: list(lesson.examples).map((example) => ({ ...example, visualizations: list(example.visualizations) })),
  })
}
