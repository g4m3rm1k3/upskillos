#!/usr/bin/env node
// Lists small pieces of work for a new contributor, read from the content as it is now.
//
//   npm run starter-tasks

import { globSync, readFileSync } from 'node:fs'
import { register } from 'node:module'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { selfChecks } from '../src/components/lesson/selfChecks.ts'

register('./lib/asset-import-hooks.mjs', import.meta.url)

const ROOT = resolve(import.meta.dirname, '..')
const SHOWN = 5

function hasQuestion(lesson) {
  return [lesson.quiz, lesson.assessment?.questions, lesson.challenges, selfChecks(lesson)].some(list => list?.length > 0)
}

/** The lesson's address in the Lesson Builder: calculus/3-derivatives/010-chain-rule.js → calculus-3/chain-rule */
function builderAddress(file) {
  const [course, chapter, name] = file.replaceAll('\\', '/').split('/').slice(-3)
  return `#/lesson-builder/${course}-${parseInt(chapter, 10)}/${name.replace(/^\d+-|\.js$/g, '')}`
}

async function lessonsWithoutQuestions() {
  const found = []
  for (const file of globSync('src/courses/*/[0-9]*/[0-9]*.js', { cwd: ROOT }).sort()) {
    const lesson = (await import(pathToFileURL(resolve(ROOT, file)).href)).default
    if (!hasQuestion(lesson)) found.push(`${lesson.title}  ${builderAddress(file)}`)
  }
  return found
}

/** Labs, tools and games that still have colours of their own: the list the theme test keeps. */
function unthemedApps() {
  const test = readFileSync(resolve(ROOT, 'src/styles/themeUse.test.js'), 'utf8')
  const list = test.slice(test.indexOf('const NOT_YET'), test.indexOf('describe.each'))
  return [...list.matchAll(/'([\w-]+)'/g)].map(match => match[1])
}

function print(title, help, items) {
  console.log(`\n${title} (${items.length})\n${help}`)
  for (const item of items.slice(0, SHOWN)) console.log(`  - ${item}`)
  if (items.length > SHOWN) console.log(`  … and ${items.length - SHOWN} more`)
}

print('Add a question', 'These lessons never ask the learner anything. No code needed: add a Quiz in the Lesson Builder.', await lessonsWithoutQuestions())
print('Use the app’s theme', 'These apps have their own colours. Steps: docs/contributing/theming.md', unthemedApps())
