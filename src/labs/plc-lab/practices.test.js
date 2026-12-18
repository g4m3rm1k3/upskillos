import { describe, expect, it } from 'vitest';
import { runCheck } from './plc/checkProgram.js';
import { parseProgram } from './plc/rungText.js';
import { PRACTICES } from './practices.js';

const passes = (source, { tags, checks }) => {
  const { program, error } = parseProgram(source, tags);
  if (error) throw new Error(`${error}\n${source}`);
  return checks.map(check => runCheck(program, tags, check).passed);
};

describe.each(Object.entries(PRACTICES))('ladder practice %s', (_id, practice) => {
  it('passes every check with its solution', () => {
    expect(passes(practice.solution, practice)).toEqual(practice.checks.map(() => true));
  });

  it('is not solved by the rungs it starts with, or by the usual mistakes', () => {
    const { program } = parseProgram(practice.start, practice.tags);
    if (program) expect(passes(practice.start, practice)).toContain(false);
    for (const source of practice.wrong) expect(passes(source, practice), source).toContain(false);
  });

  it('shows tags that exist, and has a hint for every check', () => {
    for (const name of [...practice.inputs, ...practice.outputs]) expect(practice.tags).toHaveProperty(name);
    for (const { hint } of practice.checks) expect(hint.length).toBeGreaterThan(40);
  });
});

it('gives each practice to one lesson of the PLC course', () => {
  const lessons = Object.values(import.meta.glob('../../courses/programmable-logic-controllers/*/*.js', { eager: true }));
  const used = lessons.flatMap(({ default: lesson }) => lesson.intuition.visualizations)
    .filter(({ id }) => id === 'PLCLadderPractice').map(({ initialProps }) => initialProps.practice);
  expect(used.sort()).toEqual(Object.keys(PRACTICES).sort());
});

it('says which step went wrong, and what it saw', () => {
  const { tags, checks, start } = PRACTICES['seal-in'];
  const { story } = runCheck(parseProgram(start, tags).program, tags, checks[0]);
  expect(story.at(-1)).toEqual({ did: 'START_PB = 0, then 500 ms', wrong: ['MOTOR should be 1, and it is 0'] });
});
