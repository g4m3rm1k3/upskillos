import { expect, it } from 'vitest';
import { parseLesson } from './parseTrack.js';

it('takes the quotes off a title that needs them for its colon', () => {
  expect(parseLesson('---\ntitle: "Reading a Diff: Before It Lands"\n---\n\nHi.\n', 'x').title).toBe('Reading a Diff: Before It Lands');
  expect(parseLesson('---\ntitle: Say "no" early\n---\n\nHi.\n', 'x').title).toBe('Say "no" early');
});
