// lessonBar.js
// The bar for a Project Studio lesson, as far as a script can measure it. The whole bar, with the
// parts that are proven by running and read by a person, is in
// docs/plans/project-studio-courses-plan.md. Used by scripts/check-lesson-bar.mjs and
// lessonBar.test.js.
//
//   measureLessons(lessons, { projectOf }) → one result per lesson, in the order given
//
// Give it a series' lessons in course order: how many lines a step adds is counted against the
// file as the lessons before it left it. Lines in the answer to a "Your turn" count as written: the
// learner added them, or their own version of them, in the task.
//
// Front matter `about: decision` marks a lesson about a choice rather than a mechanism: one
// interactive piece is enough. A "break it" exercise is recognised by its words, in a step's or
// card's title or in bold: "Break it" or "Find the fault".
import { diffLines } from './lineDiff.js';

export const BAR = { gap: 350, pieces: 2, piecesDecision: 1, questions: 4, newLines: 25, rungs: 2 };

const COMMAND = /^(?:PS [^>]*> ?|\$ )?(?:\.venv[\\/]|\.\/|\.\\|(?:python3?|py|pip|cd|mkdir|ls|dir|cat|echo|printf|type|pwd|git|gh|npm|npx|node|curl|grep|sort|head|tail|wc|touch|rm|mv|cp|code|where(?:\.exe)?|which|winget|dotnet|Get-|Set-|New-|Remove-|Test-|Out-|Select-|\$env:|export )\b)/i;
const SHELL_LANG = new Set(['powershell', 'pwsh', 'console', 'bash', 'sh', 'zsh', 'shell', 'cmd']);
const BREAK = /\b(?:break it|find the fault)\b/i;

const countWords = (text) => (text.match(/[\p{L}\p{N}][^\s]*/gu) ?? []).length;

// Text → [{ words }, { act: 'command' }, { block: [kind, index] }, …] in reading order.
function pieces(text) {
  const out = [];
  const part = /```([^\n]*)\n([\s\S]*?)```|~~~[^\n]*\n[\s\S]*?~~~|^@@(predict|hints|figure|block)-(\d+)@@$|\b[Rr]un\b[^.`\n]{0,60}`([^`\n]+)`/gm;
  let at = 0;
  for (const m of String(text ?? '').matchAll(part)) {
    out.push({ words: countWords(text.slice(at, m.index)) });
    at = m.index + m[0].length;
    if (m[3]) out.push({ block: [m[3], Number(m[4])] });
    else if (m[5]) {
      out.push({ words: countWords(m[0]) });
      if (COMMAND.test(m[5].trim())) out.push({ act: 'command' });
    } else if (m[2] != null) {
      const lang = m[1].trim().split(/\s+/)[0].toLowerCase();
      if (SHELL_LANG.has(lang) || (!lang && COMMAND.test(m[2].trim()))) out.push({ act: 'command' });
    }
  }
  out.push({ words: countWords(String(text ?? '').slice(at)) });
  return out;
}

// New lines a step asks for: added lines that have something on them. A line that only moved is not
// new: neither one that moved in or out, so indentation is ignored, nor one that left one place in
// the file and turned up in another.
function newLines(before, after, known = new Set()) {
  const flat = (text) => String(text ?? '').split('\n').map((line) => line.trim()).join('\n');
  const ops = diffLines(flat(before), flat(after)).filter((op) => op.line.trim());
  const left = new Map();
  for (const op of ops) if (op.type === 'remove') left.set(op.line, (left.get(op.line) ?? 0) + 1);
  return ops.filter((op) => {
    if (op.type !== 'add' || known.has(op.line.trim())) return false;
    if (!left.get(op.line)) return true;
    left.set(op.line, left.get(op.line) - 1);
    return false;
  }).length;
}

// The file as the course last showed it. A file never shown under this path may have been moved here
// from another folder of the same project: then what it held before still isn't new.
function shownBefore(files, file) {
  if (files.has(file)) return files.get(file);
  // grid.js renamed to grid.ts, when a JavaScript project becomes TypeScript.
  const asJs = String(file).replace(/\.ts(x?)$/, '.js$1');
  if (asJs !== file && files.has(asJs)) return files.get(asJs);
  // From the top of the project into a folder, when it gets a src.
  const name = String(file).split('/').at(-1);
  if (name !== file && /^src\//.test(file) && files.has(name)) return files.get(name);
  const ends = (path) => [path.split('/')[0], path.split('/').at(-1)].join('/');
  return [...files].findLast(([path]) => typeof path === 'string' && ends(path) === ends(file))?.[1];
}

const KNOWN = Symbol('lines from task answers');
function answerLines(step) {
  const code = step.hints.flat().filter((rung) => rung.key === 'answer').flatMap((rung) => [...rung.text.matchAll(/~~~[^\n]*\n([\s\S]*?)~~~/g)].map((m) => m[1]));
  return code.join('\n').split('\n').map((line) => line.trim()).filter(Boolean);
}

export function measureLesson(lesson, files = new Map()) {
  const found = { words: 0, traces: 0, figures: 0, questions: 0, breaks: 0 };
  const gaps = []; // { words, step }: reading between one thing to do and the next
  const big = [];  // { lines, step, file }
  let gap = 0;
  let where = 'the introduction';
  const act = () => { gaps.push({ words: gap, step: where }); gap = 0; };
  const read = (n) => { gap += n; found.words += n; };

  const walk = (text, step) => {
    for (const p of pieces(text)) {
      if (p.words != null) read(p.words);
      else if (p.act) act();
      else {
        const [kind, i] = p.block;
        if (kind === 'predict') { found.questions += 1; act(); }
        else if (kind === 'figure') { found.figures += 1; act(); }
        else if (kind === 'block') {
          const b = step.blocks[i];
          if (b.type === 'card') {
            if (BREAK.test(b.title)) found.breaks += 1;
            walk(b.text, step);
          } else {
            if (b.type === 'trace') found.traces += 1;
            else found.questions += b.questions?.length ?? 1;
            act();
          }
        }
        // hints are opened only when wanted: neither reading nor doing
      }
    }
    found.breaks += (String(text ?? '').replace(/```[\s\S]*?```/g, '').match(/\*\*[^*\n]+\*\*/g) ?? []).filter((bold) => BREAK.test(bold)).length;
  };

  walk(lesson.intro, { blocks: [] });
  for (const step of lesson.steps) {
    where = step.title;
    if (BREAK.test(step.title)) found.breaks += 1;
    walk(step.prose, step);
    const task = /^Your turn\b/i.test(step.title);
    const added = step.edit
      ? (step.edit.mode === 'append' ? newLines('', step.edit.code) : newLines(shownBefore(files, step.file), step.edit.code, files.get(KNOWN)))
      : step.target != null ? newLines(shownBefore(files, step.file), step.target, files.get(KNOWN)) : 0;
    if (step.file) {
      if (added > BAR.newLines && !step.provided && !task) big.push({ lines: added, step: step.title, file: step.file });
      files.set(step.file, step.edit?.mode === 'append' ? `${shownBefore(files, step.file) ?? ''}${step.edit.code}` : step.edit?.code ?? step.target);
      act();
    }
    walk(step.explain, step);
    if (task) files.set(KNOWN, new Set([...(files.get(KNOWN) ?? []), ...answerLines(step)]));
    if (step.checks.length) act();
  }
  gaps.push({ words: gap, step: where });

  const longest = gaps.reduce((a, b) => (b.words > a.words ? b : a));
  const tasks = lesson.steps.filter((s) => /^Your turn\b/i.test(s.title));
  const last = tasks.at(-1);
  const interactive = found.traces + found.figures;
  const needPieces = lesson.meta.about === 'decision' ? BAR.piecesDecision : BAR.pieces;

  const problems = [];
  const long = gaps.filter((g) => g.words > BAR.gap);
  if (long.length) problems.push(`${long.length} stretch${long.length > 1 ? 'es' : ''} of reading over ${BAR.gap} words (longest ${longest.words}, in "${longest.step}")`);
  if (interactive < needPieces) problems.push(`${interactive} of ${needPieces} interactive pieces (trace or figure)`);
  if (found.questions < BAR.questions) problems.push(`${found.questions} of ${BAR.questions} questions`);
  if (!found.breaks) problems.push('no "Break it" or "Find the fault" exercise');
  for (const b of big) problems.push(`"${b.step}" adds ${b.lines} lines to ${b.file}`);
  lesson.steps.forEach((step, i) => {
    if (step.title === lesson.steps[i + 1]?.title) problems.push(`two steps in a row are called "${step.title}"`);
  });
  if (!last) problems.push('no "Your turn" task');
  else {
    if (last.target != null && !last.provided) problems.push('the last task shows its answer');
    if (!last.hints.some((rungs) => rungs.length >= BAR.rungs)) problems.push('the last task has no hints that open one at a time');
  }
  return { id: lesson.id, title: lesson.title, ...found, interactive, longestGap: longest.words, problems, passes: problems.length === 0 };
}

export function measureLessons(lessons, { projectOf = () => '' } = {}) {
  const projects = new Map();
  return lessons.map((lesson) => {
    const key = projectOf(lesson);
    if (!projects.has(key)) projects.set(key, new Map());
    return measureLesson(lesson, projects.get(key));
  });
}
