import { describe, expect, it } from 'vitest';
import { parseLesson } from './parseTrack.js';
import { BAR, measureLesson, measureLessons } from './lessonBar.js';
import { TRACKS, TRACK_KEYS } from './trackLoader.js';
import { projectKeyFor, studioSeries } from './series.js';

// Lessons that have met the bar. They stay closed (docs/plans/project-studio-courses-plan.md):
// add a lesson here when it is done, and never lower the bar to let one through.
const DONE = [
  'swe-s01-ignition/01-01-01',
  'swe-s01-ignition/01-01-02',
  'swe-s01-ignition/01-01-03',
  'swe-s01-ignition/01-01-04',
  'swe-s01-ignition/01-02-01',
  'swe-s01-ignition/01-02-02',
  'swe-s01-ignition/01-02-03',
  'swe-s01-ignition/01-02-04',
  'swe-s01-ignition/01-03-01',
  'swe-s01-ignition/01-03-02',
  'swe-s01-ignition/01-03-03',
  'swe-s01-ignition/01-04-01',
  'swe-s01-ignition/01-04-02',
  'swe-s01-ignition/01-04-03',
  'swe-s01-ignition/01-04-04',
  'swe-s01-ignition/01-04-05',
  'swe-s01-ignition/01-05-01',
  'swe-s01-ignition/01-05-02',
  'swe-s01-ignition/01-05-03',
  'swe-s01-ignition/01-05-04',
  'swe-s01-ignition/01-06-01',
  'swe-s01-ignition/01-06-02',
  'swe-s01-ignition/01-06-03',
  'swe-s01-ignition/01-06-04',
  'swe-s01-ignition/01-06-05',
  'swe-s01-ignition/01-06-06',
  'swe-s01-ignition/01-07-01',
  'swe-s01-ignition/01-07-02',
  'swe-s01-ignition/01-07-03',
  'swe-s01-ignition/01-08-01', 'swe-s01-ignition/01-08-02', 'swe-s01-ignition/01-08-03', 'swe-s01-ignition/01-08-04',
  'swe-s01-ignition/01-09-01', 'swe-s01-ignition/01-09-02', 'swe-s01-ignition/01-09-03', 'swe-s01-ignition/01-09-04',
  'swe-s01-ignition/01-10-01', 'swe-s01-ignition/01-10-02', 'swe-s01-ignition/01-10-03',
  'swe-s01-ignition/01-11-01', 'swe-s01-ignition/01-11-02', 'swe-s01-ignition/01-11-03',
  'swe-s01-ignition/01-12-01', 'swe-s01-ignition/01-12-02', 'swe-s01-ignition/01-12-03',
  'swe-s02-deciding/02-01-01', 'swe-s02-deciding/02-01-02',
  'swe-s02-deciding/02-02-01', 'swe-s02-deciding/02-02-02', 'swe-s02-deciding/02-02-03',
  'swe-s02-deciding/02-03-01', 'swe-s02-deciding/02-03-02',
  'swe-s02-deciding/02-04-01', 'swe-s02-deciding/02-04-02', 'swe-s02-deciding/02-04-03',
  'swe-s02-deciding/02-05-01', 'swe-s02-deciding/02-05-02',
  'swe-s02-deciding/02-06-01', 'swe-s02-deciding/02-06-02',
  'swe-s02-deciding/02-07-01', 'swe-s02-deciding/02-07-02',
  'swe-s02-deciding/02-08-01', 'swe-s02-deciding/02-08-02',
  'swe-s02-deciding/02-09-01',
  'swe-s02-deciding/02-10-01',
  'swe-s02-deciding/02-11-01', 'swe-s02-deciding/02-11-02',
  'swe-s03-structure/03-01-01', 'swe-s03-structure/03-01-02',
  'swe-s03-structure/03-02-01', 'swe-s03-structure/03-02-02', 'swe-s03-structure/03-02-03',
  'swe-s03-structure/03-03-01',
  'swe-s03-structure/03-03-02',
  'swe-s03-structure/03-04-01',
  'swe-s03-structure/03-04-02',
  'swe-s03-structure/03-04-03',
  'swe-s03-structure/03-04-04',
  'swe-s03-structure/03-05-01',
  'swe-s03-structure/03-05-02',
  'swe-s03-structure/03-06-01',
  'swe-s03-structure/03-06-02',
  'swe-s03-structure/03-07-01',
  'swe-s03-structure/03-07-02',
  'swe-s03-structure/03-08-01',
  'swe-s03-structure/03-08-02',
  'swe-s03-structure/03-09-01',
  'swe-s03-structure/03-10-01',
  'swe-s03-structure/03-10-02',
  'swe-s03-structure/03-11-01',
  'swe-s03-structure/03-11-02',
  'swe-s03-structure/03-12-01',
  'swe-s03-structure/03-12-02',
  'swe-s03-structure/03-13-01',
  'swe-s03-structure/03-13-02',
  'swe-s03-structure/03-14-01',
  'swe-s03-structure/03-14-02',
  'spreadsheet-build/00-01',
  'spreadsheet-build/00-02',
  'spreadsheet-build/00-03',
  'spreadsheet-build/00-04',
  'spreadsheet-build/01-01', 'spreadsheet-build/01-02', 'spreadsheet-build/01-03', 'spreadsheet-build/01-04', 'spreadsheet-build/01-05',
  'spreadsheet-build/01-06', 'spreadsheet-build/01-07', 'spreadsheet-build/01-08', 'spreadsheet-build/01-09',
  'spreadsheet-build/02-01-', 'spreadsheet-build/02-01a', 'spreadsheet-build/02-01b', 'spreadsheet-build/02-01c', 'spreadsheet-build/02-01d', 'spreadsheet-build/02-01e', 'spreadsheet-build/02-01f', 'spreadsheet-build/02-01g',
  'spreadsheet-build/02-02', 'spreadsheet-build/02-03', 'spreadsheet-build/02-04', 'spreadsheet-build/02-05', 'spreadsheet-build/02-06',
  'spreadsheet-build/03-01', 'spreadsheet-build/03-02', 'spreadsheet-build/03-03', 'spreadsheet-build/03-04', 'spreadsheet-build/03-05', 'spreadsheet-build/03-06', 'spreadsheet-build/03-07',
  'spreadsheet-build/04-01', 'spreadsheet-build/04-02', 'spreadsheet-build/04-03', 'spreadsheet-build/04-04', 'spreadsheet-build/04-05', 'spreadsheet-build/04-06',
  'spreadsheet-build/05-01', 'spreadsheet-build/05-02', 'spreadsheet-build/05-03', 'spreadsheet-build/05-04', 'spreadsheet-build/05-05',
  'spreadsheet-build/06-01', 'spreadsheet-build/06-02', 'spreadsheet-build/06-03', 'spreadsheet-build/06-04', 'spreadsheet-build/06-05', 'spreadsheet-build/06-06', 'spreadsheet-build/06-07', 'spreadsheet-build/06-08',
  'spreadsheet-build/07-01', 'spreadsheet-build/07-02', 'spreadsheet-build/07-03', 'spreadsheet-build/07-04', 'spreadsheet-build/07-05', 'spreadsheet-build/07-06', 'spreadsheet-build/07-07', 'spreadsheet-build/07-08',
  'spreadsheet-build/08-01', 'spreadsheet-build/08-02', 'spreadsheet-build/08-03', 'spreadsheet-build/08-04', 'spreadsheet-build/08-05', 'spreadsheet-build/08-06', 'spreadsheet-build/08-07', 'spreadsheet-build/08-08',
  'spreadsheet-build/09-01', 'spreadsheet-build/09-02', 'spreadsheet-build/09-03', 'spreadsheet-build/09-04', 'spreadsheet-build/09-05', 'spreadsheet-build/09-06', 'spreadsheet-build/09-07', 'spreadsheet-build/09-08',
  'spreadsheet-build/10-01', 'spreadsheet-build/10-02', 'spreadsheet-build/10-03', 'spreadsheet-build/10-04', 'spreadsheet-build/10-05', 'spreadsheet-build/10-06', 'spreadsheet-build/10-07', 'spreadsheet-build/10-08',
  'spreadsheet-build/11-01', 'spreadsheet-build/11-02', 'spreadsheet-build/11-03', 'spreadsheet-build/11-04', 'spreadsheet-build/11-05', 'spreadsheet-build/11-06', 'spreadsheet-build/11-07', 'spreadsheet-build/11-08',
];

const words = (n) => Array(n).fill('word').join(' ');
const F = '```';
const predict = `${F}predict\nquestion: How many?\nanswer: 2\nexplain: Two.\n${F}\n`;
const trace = `${F}trace python Loop\nx = 1\nprint(x)\n${F}\n`;
const hints = `${F}hints\nnudge: Look.\nshape: Like this.\n${F}\n`;
const code = (n, from = 0) => Array.from({ length: n }, (_, i) => `line_${from + i} = ${i}`).join('\n');
const lesson = (body, front = '') => parseLesson(`---\ntitle: T\n${front}---\n${body}`, 'x/1');
const good = `Intro.\n## One\n${trace}${trace}${predict}${predict}${predict}${predict}\n**Break it.** Change it.\n## Your turn: more\nDo it.\n${hints}`;

describe('lesson bar', () => {
  // A block's opening fence must start its line; after a sentence it can show as raw text.
  it('has no question, trace or check glued to the end of a sentence', () => {
    const files = import.meta.glob('./tracks/{swe-s*,spreadsheet-*}/*.md', { query: '?raw', import: 'default', eager: true });
    expect(Object.keys(files).length).toBeGreaterThan(50);
    const glued = Object.entries(files).flatMap(([name, text]) => (text.match(/^.*\S.*```(?:predict|trace|figure|check|hints|quiz|order|match)\b.*$/gm) ?? []).map((line) => `${name}: ${line.slice(-60)}`));
    expect(glued).toEqual([]);
  });

  it('passes a lesson that has everything', () => {
    expect(measureLesson(lesson(good)).problems).toEqual([]);
  });

  it('says what each lesson lacks', () => {
    const bare = measureLesson(lesson('Intro.\n## One\nText.')).problems.join('\n');
    expect(bare).toContain('0 of 2 interactive pieces');
    expect(bare).toContain('0 of 4 questions');
    expect(bare).toContain('no "Break it"');
    expect(bare).toContain('no "Your turn"');
  });

  it('notices a title that was pasted twice, which leaves an empty step', () => {
    expect(measureLesson(lesson(good.replace('## One\n', '## One\n\n## One\n'))).problems).toEqual(['two steps in a row are called "One"']);
  });

  it('measures reading between things to do, across steps and inside cards', () => {
    const half = words(BAR.gap / 2 + 10);
    const gap = (body) => measureLesson(lesson(body)).longestGap;
    expect(gap(`${half}\n## One\n${half}`)).toBe(BAR.gap + 20);
    expect(gap(`## One\n${half}\n${predict}\n${half}`)).toBe(BAR.gap / 2 + 10);
    expect(gap(`## One\n${F}why\n${half}\n${F}\n${half}`)).toBe(BAR.gap + 20);
  });

  it('counts commands to run as doing, and output as neither reading nor doing', () => {
    const gap = (middle) => measureLesson(lesson(`## One\n${words(100)}\n\n${middle}\n\n${words(100)}`)).longestGap;
    expect(gap(`${F}\n.venv/bin/python count.py\n${F}`)).toBe(100);
    expect(gap(`${F}powershell\nanything\n${F}`)).toBe(100);
    expect(gap('Run `node hello.js` now')).toBe(103);
    expect(gap(`${F}text\npython was here\n${F}`)).toBe(200);
    expect(gap(`${F}\nbytes: 7\n${F}`)).toBe(200);
  });

  it('counts a quiz by its questions, and one piece as enough for a lesson about a decision', () => {
    const quiz = `${F}quiz\n? A?\n- one\n  > no\n* two\n  > yes\n\n? B?\n- three\n  > not\n* four\n  > right\n${F}\n`;
    expect(measureLesson(lesson(`## One\n${quiz}`)).questions).toBe(2);
    const one = good.replace(trace, '');
    expect(measureLesson(lesson(one)).passes).toBe(false);
    expect(measureLesson(lesson(one, 'about: decision\n')).passes).toBe(true);
  });

  it('counts only lines that are new to the file, across lessons in the same project', () => {
    const step = (n, body) => `## Step ${n}\n${F}python file=a.py\n${body}\n${F}\n`;
    const a = lesson(step(1, code(20)) + step(2, code(40)));
    const b = lesson(step(1, code(60)));
    const big = (r) => r.problems.filter((p) => p.includes(' adds '));
    expect(measureLessons([a, b]).flatMap(big)).toEqual([]);
    expect(big(measureLessons([a, b], { projectOf: (l) => (l === a ? 'a' : 'b') })[1])).toEqual(['"Step 1" adds 60 lines to a.py']);
    // moved into a function: the same lines, further in
    const moved = lesson(step(1, `def main():\n${code(60).replace(/^/gm, '    ')}`));
    expect(big(measureLessons([a, b, moved])[2])).toEqual([]);
    // moved to another place in the file: the last 30 lines first
    const turned = lesson(step(1, code(60).split('\n').map((_, i, all) => all[(i + 30) % 60]).join('\n')));
    expect(big(measureLessons([a, b, turned])[2])).toEqual([]);
    // the file itself moved into another folder of its project, and not a file of that name elsewhere
    const at = (file, n) => lesson(step(1, code(n)).replace('file=a.py', `file=${file}`));
    expect(big(measureLessons([at('ledger/a.py', 60), at('ledger/storage/a.py', 60)])[1])).toEqual([]);
    expect(big(measureLessons([at('kit/a.py', 60), at('ledger/storage/a.py', 60)])[1])).toEqual(['"Step 1" adds 60 lines to ledger/storage/a.py']);
    // a JavaScript file that becomes TypeScript, and a file that moves from the top into src
    expect(big(measureLessons([at('grid.js', 60), at('grid.ts', 60)])[1])).toEqual([]);
    expect(big(measureLessons([at('grid.ts', 60), at('src/grid.ts', 60)])[1])).toEqual([]);
    expect(big(measureLessons([at('grid.ts', 60), at('src/table.ts', 60)])[1])).toEqual(['"Step 1" adds 60 lines to src/table.ts']);
    // written by the learner in the task before
    const task = lesson(`## Your turn: x\nDo it.\n${F}hints\nnudge: Look.\nanswer: So:\n~~~python\n${code(40)}\n~~~\n${F}\n`);
    expect(big(measureLessons([task, lesson(step(1, code(60)))])[1])).toEqual([]);
  });

  it('wants the last task to hide its answer and to have hints that open one at a time', () => {
    const task = (body) => measureLesson(lesson(`## Your turn: x\n${body}`)).problems.filter((p) => p.includes('last task'));
    expect(task(hints)).toEqual([]);
    expect(task(`${F}hints\nanswer: All of it.\n${F}\n`)).toHaveLength(1);
    expect(task(`${hints}\n${F}python file=a.py\nx = 1\n${F}`)).toEqual(['the last task shows its answer']);
  });

  it('holds for every lesson that is done', () => {
    const all = studioSeries(TRACKS, TRACK_KEYS, (key) => key);
    const lessons = TRACK_KEYS.filter((key) => DONE.some((id) => id.split('/')[0].split('-')[0] === key.split('-')[0]))
      .sort().flatMap((key) => TRACKS[key]);
    const results = measureLessons(lessons, { projectOf: (l) => projectKeyFor(all, l.id.split('/')[0], l) });
    for (const id of DONE) {
      const found = results.filter((r) => r.id.startsWith(id));
      expect(found, id).toHaveLength(1);
      expect(found[0].problems, found[0].id).toEqual([]);
    }
  });
});
