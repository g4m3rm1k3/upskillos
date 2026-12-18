import { createTags, readValue, runScan, withValue } from './ladder.js';

const SCAN_MS = 10;
const DEFAULT_MS = 100;

const describeTime = ms => (ms >= 1000 ? `${ms / 1000} s` : `${ms} ms`);

/** What a step did, in words: "START_PB = 1, then 100 ms". */
function describe({ set, ms = DEFAULT_MS, scans, pulse, times = 1 }) {
  if (pulse) return `${pulse} on and off${times > 1 ? `, ${times} times` : ''}`;
  const time = scans ? `${scans} scan${scans > 1 ? 's' : ''}` : describeTime(ms);
  const changes = Object.entries(set ?? {}).map(([name, value]) => `${name} = ${value}`).join(', ');
  return changes ? `${changes}, then ${time}` : `Wait ${time}`;
}

/**
 * Runs a program through one check, from power-up. A step is either
 *   { set: { TAG: value }, ms | scans, expect }      set inputs, let the PLC run, look at the tags
 *   { pulse: 'TAG', times, expect }                  turn an input on and off again, some number of times
 * Returns the steps as they went, up to the first one that was not as expected.
 */
export function runCheck(program, declared, { steps }) {
  let tags = createTags(declared);
  const set = (name, value) => { tags = withValue(tags, name, value); };
  const run = scans => { for (let i = 0; i < scans; i += 1) ({ tags } = runScan(program, tags, SCAN_MS)); };

  const story = [];
  for (const step of steps) {
    if (step.pulse) {
      for (let i = 0; i < (step.times ?? 1); i += 1) {
        set(step.pulse, 1); run(5);
        set(step.pulse, 0); run(5);
      }
    } else {
      for (const [name, value] of Object.entries(step.set ?? {})) set(name, value);
      run(step.scans ?? (step.ms ?? DEFAULT_MS) / SCAN_MS);
    }
    const wrong = Object.entries(step.expect)
      .map(([name, value]) => ({ name, value, got: readValue(tags, name) }))
      .filter(({ value, got }) => got !== value)
      .map(({ name, value, got }) => `${name} should be ${value}, and it is ${got}`);
    story.push({ did: describe(step), wrong });
    if (wrong.length) return { passed: false, story };
  }
  return { passed: true, story };
}
