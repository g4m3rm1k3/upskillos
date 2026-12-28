// @vitest-environment happy-dom
import React from 'react'; // eslint-disable-line no-unused-vars -- the test build uses the classic JSX transform
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import PLCLadderPractice from './plc/PLCLadderPractice.jsx';
import PLCLadderSim from './plc/PLCLadderSim.jsx';
import PLCScanCycleViz from './plc/PLCScanCycleViz.jsx';
import { PRACTICES } from './practices.js';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { cleanup(); localStorage.clear(); vi.useRealTimers(); });

const wait = ms => act(() => { vi.advanceTimersByTime(ms); });
const press = name => fireEvent.click(screen.getByRole('button', { name }));
const panel = name => screen.getByRole('region', { name }).textContent;

describe('the simulator', () => {
  const params = { program: [[{ type: 'XIC', tag: 'IN' }, { type: 'TON', tag: 'T1', preset: 300 }], [{ type: 'XIC', tag: 'T1.DN' }, { type: 'OTE', tag: 'OUT' }]],
    tags: { IN: {}, OUT: {}, T1: { type: 'TIMER' } }, inputs: ['IN'], outputs: [{ tag: 'OUT', label: 'Lamp' }] };

  it('scans by itself, and a switch reaches the lamp', () => {
    render(<PLCLadderSim params={params} />);
    press('IN = 0');
    wait(200);
    expect(panel('Outputs')).toContain('OUT = 0');
    wait(400);
    expect(panel('Outputs')).toContain('OUT = 1');
    expect(panel('Other tags')).toContain('.ACC 300');
  });

  it('runs one scan at a time when paused', () => {
    render(<PLCLadderSim params={params} />);
    press('Pause');
    wait(1000);
    expect(screen.getByText('Paused, scan 0')).toBeTruthy();
    press('Run one scan');
    expect(screen.getByText('Paused, scan 1')).toBeTruthy();
  });
});

describe('a practice', () => {
  const write = text => fireEvent.change(screen.getByLabelText('Rungs'), { target: { value: text } });
  const checks = () => within(screen.getByRole('list', { name: 'Checks' }));

  it('says what went wrong, and shows when it is solved', () => {
    render(<PLCLadderPractice params={{ practice: 'seal-in' }} />);
    press('Check');
    expect(checks().getAllByText(/MOTOR should be 1, and it is 0/).length).toBeTruthy();
    expect(screen.queryByText('✓ Solved')).toBeNull();
    write(PRACTICES['seal-in'].solution);
    press('Check');
    expect(screen.getByText('✓ Solved')).toBeTruthy();
  });

  it('explains a rung it cannot read, and keeps the old program running', () => {
    render(<PLCLadderPractice params={{ practice: 'seal-in' }} />);
    write('XIC(START)OTE(MOTOR);');
    press('Load and run');
    expect(screen.getByRole('alert').textContent).toContain('There is no tag called START');
    expect(screen.getByRole('list', { name: 'Ladder program' })).toBeTruthy();
  });
});

it('the practice keeps your rungs, and showing the answer earns no ✓', () => {
  const rungs = () => screen.getByRole('textbox', { name: 'Rungs' });
  const open = () => render(<PLCLadderPractice params={{ practice: 'seal-in' }} />);
  open();
  fireEvent.change(rungs(), { target: { value: 'XIC(MOTOR)OTE(MOTOR);' } });
  press('Show a solution');
  expect(rungs().value).toBe(PRACTICES['seal-in'].solution);
  press('Check');
  expect(screen.queryByText('✓ Solved')).toBeNull();
  press('Back to my program');
  expect(rungs().value).toBe('XIC(MOTOR)OTE(MOTOR);');
  cleanup();
  open();
  expect(rungs().value).toBe('XIC(MOTOR)OTE(MOTOR);');
  fireEvent.change(rungs(), { target: { value: PRACTICES['seal-in'].solution } });
  press('Check');
  cleanup();
  open();
  expect(screen.getByText('✓ Solved')).toBeTruthy();
});

it('the scan cycle keeps the input table still until the next input scan', () => {
  render(<PLCScanCycleViz />);
  press('Pause');
  press('Next phase');
  expect(panel('Output table')).toContain('MOTOR_FWD 1');
  expect(panel('Output terminals')).toContain('MOTOR_FWD 0');
  press('PHOTO_EYE 1');
  expect(panel('Input table')).toContain('PHOTO_EYE 1');
  press('Next phase');
  expect(panel('Output terminals')).toContain('MOTOR_FWD 1');
  for (let i = 0; i < 4; i += 1) press('Next phase');
  expect(panel('Input table')).toContain('PHOTO_EYE 0');
  expect(panel('Output terminals')).toContain('MOTOR_FWD 0');
});
