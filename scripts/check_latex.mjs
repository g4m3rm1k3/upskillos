#!/usr/bin/env node
// Validates every bit of LaTeX in a lesson actually renders, so a contributor
// (or the in-app Lesson Builder) finds out about a typo'd \frac or an
// unbalanced brace immediately, instead of a broken-looking lesson shipping.
// The actual walk/check logic lives in checkLessonLatex.js, shared with the
// Lesson Builder's own pre-submit check — this file is just the CLI/file
// discovery wrapper around it.
//
// Usage:
//   node scripts/check_latex.mjs                 # every lesson
//   node scripts/check_latex.mjs <courseId>       # only that course (e.g. "physics")
//   node scripts/check_latex.mjs --files <file> [file...]  # specific files (PR diff)

import { register } from 'module'
import { relative } from 'path'
import { pathToFileURL } from 'url'
import { checkLessonLatex } from '../src/components/math/checkLessonLatex.js'
import { lessonFilesFromArgs, repoRoot } from './lib/lesson-files.mjs'

// Lessons that import diagrams (`import url from '../diagrams/x.svg?url'`) failed to
// import in plain Node ("Unknown file extension .svg"), so their LaTeX was never checked.
register('./lib/asset-import-hooks.mjs', import.meta.url)

async function main() {
  const args = process.argv.slice(2)
  const files = lessonFilesFromArgs(args)

  let failed = false
  for (const file of files) {
    const label = relative(repoRoot, file)
    let mod
    try {
      mod = await import(pathToFileURL(file).href)
    } catch (error) {
      failed = true
      console.error(`✗ ${label}\n    failed to import: ${error.message}`)
      continue
    }

    const lesson = mod.default
    if (!lesson || typeof lesson !== 'object') continue

    const errors = checkLessonLatex(lesson, label)
    if (errors.length > 0) {
      failed = true
      console.error(`✗ ${label}`)
      for (const err of errors) console.error(`    ${err.path}: ${err.message}`)
    } else {
      console.log(`✓ ${label}`)
    }
  }

  console.log(`\n${files.length} lesson file(s) checked.`)
  process.exit(failed ? 1 : 0)
}

main()
