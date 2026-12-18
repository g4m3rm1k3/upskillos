// Which files are lessons, for every script that checks or lists them.
//
// The rule is the app's own (src/courses/courseLoader.js): a lesson is
// src/courses/<course>/<N>-<chapter>/<NNN>-<slug>.js. Tests, visualizations and helpers that
// sit elsewhere in a course are not lessons.
import { existsSync, readdirSync, statSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const coursesDir = resolve(repoRoot, 'src/courses')

const CHAPTER = /^\d+-.+$/
const LESSON = /^\d+-.+(?<!\.test)\.js$/

/** Whether a path (absolute, or from the repository root) is in a lesson's place. */
export function isLessonPath(path) {
  const parts = relative(coursesDir, resolve(repoRoot, path)).split(/[\\/]/)
  return parts.length === 3 && parts[0] !== '..' && CHAPTER.test(parts[1]) && LESSON.test(parts[2])
}

const foldersIn = (dir) =>
  readdirSync(dir).map((name) => resolve(dir, name)).filter((path) => statSync(path).isDirectory())

/** Every lesson file, or only one course's. */
export function findLessonFiles(courseId) {
  return foldersIn(coursesDir)
    .filter((courseDir) => !courseId || courseDir === resolve(coursesDir, courseId))
    .flatMap(foldersIn)
    .flatMap((chapterDir) => readdirSync(chapterDir).map((name) => resolve(chapterDir, name)))
    .filter(isLessonPath)
}

/**
 * The lessons a checker's command line asks for: `--files <file>...`, `<courseId>`, or nothing
 * for all of them. Continuous integration passes every changed file under src/courses, so files
 * that are not lessons, or that the change deleted, are named and left out.
 */
export function lessonFilesFromArgs(args) {
  if (args[0] !== '--files') return findLessonFiles(args[0])
  return args.slice(1).filter((path) => {
    const isLesson = isLessonPath(path) && existsSync(resolve(repoRoot, path))
    if (!isLesson) console.log(`- ${path}: not a lesson file, skipped`)
    return isLesson
  }).map((path) => resolve(repoRoot, path))
}
