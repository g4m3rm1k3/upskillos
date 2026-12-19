// Gives every lesson the same shape before it is drawn. It adds no text of its own: what a
// learner reads comes from the lesson file.

const list = (value) => Array.isArray(value) ? value : []

const section = (value) => ({ ...value, prose: list(value?.prose), callouts: list(value?.callouts) })

export function prepareLesson(lesson) {
  if (!lesson) return lesson
  return {
    ...lesson,
    // About 110 lessons write their hook as plain text.
    hook: typeof lesson.hook === 'string' ? { realWorldContext: lesson.hook } : { ...lesson.hook },
    intuition: section(lesson.intuition),
    math: section(lesson.math),
    rigor: section(lesson.rigor),
    examples: list(lesson.examples).map((example) => ({ ...example, visualizations: list(example.visualizations) })),
  }
}
