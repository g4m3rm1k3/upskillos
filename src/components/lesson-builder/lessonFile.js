// Where a lesson's file is, and getting an edited lesson into it.

import { lessonFilePath, newLessonFile } from '../../courses/courseLoader.js'
import { readProjectFile, submitContribution } from '../../utils/githubContribution.js'

const API = '/api/dev-fs'

/** The lesson's path from the top of the repository. */
export function repositoryPath({ chapterId, lessonSlug }) {
  const path = lessonFilePath(chapterId, lessonSlug) ?? newLessonFile(chapterId, lessonSlug).path
  return path.replace(/^\./, 'src/courses')
}

export async function writeToProject(path, source) {
  const response = await fetch(`${API}/write`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filePath: path, content: source }),
  })
  const result = await response.json()
  if (!result.ok) throw new Error(result.error || 'The file could not be written.')
}

const unixLines = text => text.replace(/\r\n/g, '\n')

/** Opens a pull request with the lesson, and returns its address. */
export async function proposeLesson({ path, source, originalSource, title, token }) {
  const current = await readProjectFile(path)
  if (current !== null && unixLines(current) !== unixLines(originalSource ?? '')) {
    throw new Error('Somebody has changed this lesson since the version you opened. Your edits are kept as a draft: reload the app to get the new version, and they will be added to it.')
  }
  const pullRequest = await submitContribution({
    token,
    files: [{ path, content: unixLines(source) }],
    title: `${originalSource ? 'Edit' : 'Add'} lesson: ${title}`,
    body: [
      `${originalSource ? 'Edits to' : 'A new lesson,'} "${title}", sent from the Lesson Builder.`,
      '',
      "The contributor agreed to license this contribution under GPL-3.0-or-later, this project's license.",
    ].join('\n'),
  })
  return pullRequest.html_url
}
