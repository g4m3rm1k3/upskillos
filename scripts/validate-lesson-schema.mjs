#!/usr/bin/env node
// Checks that the Lesson Builder can open a lesson file, show what is in it, and save it
// without an edit leaving the file exactly as it was. Also finds questions that nobody can
// answer, because the answer is not one of the options, and quizzes the page never shows.
//
//   node scripts/validate-lesson-schema.mjs                  # every lesson
//   node scripts/validate-lesson-schema.mjs <file> [file...] # these lessons; CI passes a pull request's

import { globSync, readFileSync } from 'node:fs'
import { register } from 'node:module'
import { relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { resolveAnswer } from '../src/components/lesson/quizGrading.ts'
import { lessonSource } from '../src/components/lesson-builder/saving/saveLesson.ts'
import { lessonToState } from '../src/components/lesson-builder/state/lessonState.ts'

register('./lib/asset-import-hooks.mjs', import.meta.url)

const ROOT = resolve(import.meta.dirname, '..')

/** The questions with options anywhere in a lesson. */
function questionsIn(value) {
  if (!value || typeof value !== 'object') return []
  const isQuestion = Array.isArray(value.options) && value.options.every((option) => typeof option === 'string')
    && (value.text ?? value.question) && (value.answer ?? value.correct) !== undefined
  return isQuestion ? [value] : Object.values(value).flatMap(questionsIn)
}

function questionProblem(lesson) {
  for (const question of questionsIn(lesson)) {
    const name = `"${(question.text ?? question.question).slice(0, 70)}"`
    if (!question.options.includes(resolveAnswer(question))) return `The answer to ${name} is not one of its options.`
    if (new Set(question.options).size < question.options.length) return `${name} has the same option twice.`
  }
  return null
}

/** Where a quiz has slipped into another part of the lesson, such as a notebook cell. The page reads only `lesson.quiz`. */
function lostQuiz(value, path = '') {
  if (!value || typeof value !== 'object') return null
  for (const [key, part] of Object.entries(value)) {
    const here = path ? `${path}.${key}` : key
    if (key === 'quiz' && path && Array.isArray(part)) return here
    const deeper = lostQuiz(part, here)
    if (deeper) return deeper
  }
  return null
}

/** What is wrong with a lesson file, or null. */
async function problemWith(file) {
  let lesson
  try {
    lesson = (await import(pathToFileURL(file).href)).default
  } catch (error) {
    return `It can't be imported: ${error.message}`
  }
  if (!lesson || typeof lesson !== 'object') return 'It has no default export that is a lesson.'

  try {
    const source = readFileSync(file, 'utf8')
    const state = lessonToState(lesson, '', '', source)
    if (state.sections.length === 0 && !state.hook.question) return 'It has no opening question and no section the lesson page can show.'
    if (lessonSource(state) !== source) return 'Saving it from the Lesson Builder without an edit would change it.'
    const lost = lostQuiz(lesson)
    if (lost) return `The quiz at ${lost} never reaches the page: put it at the top level of the lesson.`
    return questionProblem(lesson)
  } catch (error) {
    return `The Lesson Builder can't open it: ${error.message}`
  }
}

const named = process.argv.slice(2)
const files = named.length ? named.map(file => resolve(ROOT, file)) : globSync('src/courses/*/[0-9]*/[0-9]*.js', { cwd: ROOT }).map(file => resolve(ROOT, file))

let failures = 0
for (const file of files) {
  const problem = await problemWith(file)
  if (problem) failures += 1
  console.log(problem ? `✗ ${relative(ROOT, file)}\n    ${problem}` : `✓ ${relative(ROOT, file)}`)
}
console.log(`\n${files.length} lesson file(s) checked, ${failures} with problems.`)
process.exitCode = failures ? 1 : 0
