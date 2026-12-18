// A lesson file as text, for the builders. They need what running the file loses: an image block's
// `src` is the name of an import in the file, and only a web address once the file has run.

import { lessonFilePath } from './courseLoader.js'

const LESSON_SOURCES = import.meta.glob('./*/[0-9]*/[0-9]*.js', { query: '?raw', import: 'default' })

export async function loadLessonSource(chapterId, slug) {
  return (await LESSON_SOURCES[lessonFilePath(chapterId, slug)]?.()) ?? ''
}
