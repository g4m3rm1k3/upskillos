#!/usr/bin/env node
// Measures Project Studio lessons against the bar (src/labs/project-studio/lessonBar.js).
//   node scripts/check-lesson-bar.mjs swe-                      every Software Engineering lesson
//   node scripts/check-lesson-bar.mjs spreadsheet-build/00      one sprint
//   ... --summary   totals only        ... --json   everything measured
// A name is the start of <track folder>/<lesson file>. Ends with status 1 if any lesson named falls short.
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseLesson } from '../src/labs/project-studio/parseTrack.js';
import { BAR, measureLessons } from '../src/labs/project-studio/lessonBar.js';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '../src/labs/project-studio/tracks');
const names = process.argv.slice(2).filter((a) => !a.startsWith('--')).map((a) => a.replaceAll('\\', '/'));
const has = (flag) => process.argv.includes(flag);
if (!names.length) { console.error('Name what to measure, for example: node scripts/check-lesson-bar.mjs swe-s01-ignition/01-01'); process.exit(2); }

const series = (track) => (track.startsWith('swe-') ? 'swe' : track);
const wanted = new Set(names.map((n) => series(n.split('/')[0])));
const lessons = [];
for (const track of readdirSync(base, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
  // The whole series is read, because what a step adds depends on the lessons before it.
  if (![...wanted].some((w) => series(track).startsWith(w))) continue;
  for (const file of readdirSync(resolve(base, track)).filter((f) => f.endsWith('.md')).sort((a, b) => a.localeCompare(b))) {
    const id = `${track}/${file.slice(0, -3)}`;
    lessons.push({ ...parseLesson(readFileSync(resolve(base, track, file), 'utf8'), id), track });
  }
}
const results = measureLessons(lessons, { projectOf: (l) => l.meta.project ?? series(l.track) }).filter((r) => names.some((n) => r.id.startsWith(n)));
if (!results.length) { console.error(`No lesson starts with ${names.join(' or ')}`); process.exit(2); }

if (has('--json')) console.log(JSON.stringify(results, null, 2));
else {
  if (!has('--summary')) {
    for (const r of results) {
      console.log(`${r.passes ? 'PASS' : 'FAIL'} ${r.id}  ${r.words} words, longest stretch ${r.longestGap}, ${r.traces} traces, ${r.figures} figures, ${r.questions} questions, ${r.breaks} break-it`);
      for (const p of r.problems) console.log(`       ${p}`);
    }
    console.log('');
  }
  const n = (test) => results.filter(test).length;
  const says = (part) => n((r) => r.problems.some((p) => p.includes(part)));
  console.log(`${n((r) => r.passes)} of ${results.length} lessons meet the bar`);
  console.log(`  ${says('of reading over')} have a stretch of reading over ${BAR.gap} words`);
  console.log(`  ${says('interactive pieces')} have too few interactive pieces`);
  console.log(`  ${n((r) => r.questions < BAR.questions)} have fewer than ${BAR.questions} questions`);
  console.log(`  ${says('no "Break it"')} have no break-it or find-the-fault exercise`);
  console.log(`  ${n((r) => r.problems.some((p) => / adds \d+ lines to /.test(p)))} have a step that adds more than ${BAR.newLines} lines`);
  console.log(`  ${says('no "Your turn"')} have no "Your turn"; ${says('the last task')} have one without stepped hints or with its answer showing`);
}
process.exitCode = results.every((r) => r.passes) ? 0 : 1;
