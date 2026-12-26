import { describe, expect, it } from 'vitest';
import { courseName, lessonGroups, lessonName, lessonNumber } from './lessonPlace.js';
import { highlightLines } from './highlightLines.js';
import { TRACKS } from './trackLoader.js';

describe('how a lesson is named', () => {
  it('numbers a lesson from its file name, or by its place when the name has no parts', () => {
    const at = (id) => lessonNumber({ id }, []);
    expect(at('01-01-04-three-models')).toBe('1.1.4');
    expect(at('01-10-02-reading-failures')).toBe('1.10.2');
    expect(at('00-01-folder-and-terminal')).toBe('0.1');
    expect(at('02-01a-pages-with-meaning')).toBe('2.1a');
    const lessons = [{ id: '01-hello' }, { id: '02-names' }];
    expect(lessonNumber(lessons[1], lessons)).toBe('2');
  });
  it('shows a number written in the title once', () => {
    expect(lessonName({ title: '0.1 — Your Project Folder' })).toBe('Your Project Folder');
    expect(lessonName({ title: '3 ways to loop' })).toBe('3 ways to loop');
    expect(courseName('Forge — Learn it')).toEqual({ name: 'Forge', about: 'Learn it' });
  });
  it('names every module of the two priority courses, and keeps every lesson', () => {
    for (const key of ['swe-s01-ignition', 'swe-s02-deciding', 'swe-s03-structure', 'spreadsheet-build']) {
      const groups = lessonGroups(key, TRACKS[key]);
      expect(groups.flatMap((g) => g.lessons)).toEqual(TRACKS[key]);
      expect(groups.filter((g) => !g.label?.includes(' · ')).map((g) => g.key)).toEqual([]);
    }
    expect(lessonGroups('x', [{ id: '01-a' }, { id: '02-b' }])).toHaveLength(1);
  });
});

it('colours code one line at a time, and closes every tag on its own line', () => {
  const lines = highlightLines('"""one\ntwo"""\nimport sys', 'kit/count.py');
  expect(lines).toHaveLength(3);
  expect(lines[1]).toMatch(/^<span class="token[^>]*>two/);
  for (const line of lines) expect(line.match(/<span/g).length).toBe(line.match(/<\/span>/g).length);
  expect(highlightLines('x', 'notes.txt')).toBeNull();
});
