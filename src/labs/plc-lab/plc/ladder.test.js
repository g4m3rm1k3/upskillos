import { describe, expect, it } from 'vitest';
import { createTags, readValue, runScan } from './ladder.js';
import { parseProgram, writeProgram } from './rungText.js';

/** A controller to poke at: set tags, run scans, read tags. */
function plc(source, declared) {
  const { program, error } = parseProgram(source, declared);
  if (error) throw new Error(error);
  let tags = createTags(declared);
  return {
    set(values) { for (const [name, value] of Object.entries(values)) tags = { ...tags, [name]: { ...tags[name], value } }; return this; },
    scan(times = 1, elapsed = 100) { for (let i = 0; i < times; i += 1) ({ tags } = runScan(program, tags, elapsed)); return this; },
    get: operand => readValue(tags, operand),
  };
}
const BOOL = { type: 'BOOL' }, INT = { type: 'INT' }, DINT = { type: 'DINT' }, TIMER = { type: 'TIMER' }, COUNTER = { type: 'COUNTER' };

describe('a scan', () => {
  it('lets a rung use what a rung above it wrote in the same scan, and the rest one scan later', () => {
    const tags = { IN: BOOL, MID: BOOL, OUT: BOOL };
    const inOrder = plc('XIC(IN)OTE(MID);XIC(MID)OTE(OUT);', tags).set({ IN: true }).scan();
    expect(inOrder.get('OUT')).toBe(1);
    const reversed = plc('XIC(MID)OTE(OUT);XIC(IN)OTE(MID);', tags).set({ IN: true }).scan();
    expect(reversed.get('OUT')).toBe(0);
    expect(reversed.scan().get('OUT')).toBe(1);
  });

  it('leaves the last OTE of a tag in charge', () => {
    const it_ = plc('XIC(A)OTE(OUT);XIC(B)OTE(OUT);', { A: BOOL, B: BOOL, OUT: BOOL }).set({ A: true }).scan();
    expect(it_.get('OUT')).toBe(0);
  });

  it('does not change the tags it was given', () => {
    const tags = createTags({ T1: TIMER });
    runScan([[{ type: 'TON', tag: 'T1' }]], tags, 100);
    expect(tags.T1.EN).toBe(false);
  });
});

describe('contacts and coils', () => {
  it('seals in a motor, and drops it when the stop button opens', () => {
    const motor = plc('[XIC(START),XIC(MOTOR)]XIC(STOP_OK)OTE(MOTOR);', { START: BOOL, STOP_OK: BOOL, MOTOR: BOOL });
    motor.set({ STOP_OK: true, START: true }).scan();
    expect(motor.set({ START: false }).scan().get('MOTOR')).toBe(1);
    expect(motor.set({ STOP_OK: false }).scan().get('MOTOR')).toBe(0);
    expect(motor.set({ STOP_OK: true }).scan().get('MOTOR')).toBe(0);
  });

  it('runs every path of a branch, even after one has passed power', () => {
    const both = plc('XIC(A)[OTE(X),XIC(B)OTE(Y)];', { A: BOOL, B: BOOL, X: BOOL, Y: BOOL }).set({ A: true, B: true }).scan();
    expect([both.get('X'), both.get('Y')]).toEqual([1, 1]);
  });

  it('passes power through ONS for one scan of each press', () => {
    const it_ = plc('XIC(BUTTON)ONS(MEM)ADD(N,1,N);', { BUTTON: BOOL, MEM: BOOL, N: INT }).set({ BUTTON: true }).scan(5);
    expect(it_.get('N')).toBe(1);
    expect(it_.set({ BUTTON: false }).scan().set({ BUTTON: true }).scan(3).get('N')).toBe(2);
  });
});

describe('timers', () => {
  const tags = { IN: BOOL, T1: TIMER };
  const bits = it_ => ['EN', 'TT', 'DN', 'ACC'].map(field => it_.get(`T1.${field}`));

  it('TON is done after the rung has been true for the preset, and clears when it goes false', () => {
    const it_ = plc('XIC(IN)TON(T1,300);', tags).set({ IN: true });
    expect(bits(it_.scan())).toEqual([1, 1, 0, 0]);
    expect(bits(it_.scan(2))).toEqual([1, 1, 0, 200]);
    expect(bits(it_.scan(5))).toEqual([1, 0, 1, 300]);
    expect(bits(it_.set({ IN: false }).scan())).toEqual([0, 0, 0, 0]);
  });

  it('TOF is done while the rung is true, and for the preset after it goes false', () => {
    const it_ = plc('XIC(IN)TOF(T1,300);', tags);
    expect(bits(it_.scan(3))).toEqual([0, 0, 0, 0]);
    expect(bits(it_.set({ IN: true }).scan())).toEqual([1, 0, 1, 0]);
    expect(bits(it_.set({ IN: false }).scan())).toEqual([0, 1, 1, 0]);
    expect(bits(it_.scan(2))).toEqual([0, 1, 1, 200]);
    expect(bits(it_.scan())).toEqual([0, 0, 0, 300]);
  });

  it('RTO keeps its time when the rung goes false, until a RES', () => {
    const it_ = plc('XIC(IN)RTO(T1,500);XIC(CLR)RES(T1);', { ...tags, CLR: BOOL }).set({ IN: true }).scan(3);
    expect(bits(it_.set({ IN: false }).scan(10))).toEqual([0, 0, 0, 200]);
    expect(bits(it_.set({ IN: true }).scan(4))).toEqual([1, 0, 1, 500]);
    expect(bits(it_.set({ IN: false, CLR: true }).scan())).toEqual([0, 0, 0, 0]);
  });
});

describe('counters', () => {
  it('count up and down on one tag, once for each press, below zero too', () => {
    const it_ = plc('XIC(UP)CTU(C1,2);XIC(DOWN)CTD(C1,2);', { UP: BOOL, DOWN: BOOL, C1: COUNTER });
    const press = name => it_.set({ [name]: true }).scan(4).set({ [name]: false }).scan();
    press('UP');
    expect([press('UP').get('C1.ACC'), it_.get('C1.DN')]).toEqual([2, 1]);
    expect([press('DOWN').get('C1.ACC'), it_.get('C1.DN')]).toEqual([1, 0]);
    press('DOWN');
    expect(press('DOWN').get('C1.ACC')).toBe(-1);
  });
});

describe('numbers', () => {
  it('chain through the rungs in one scan, and lose the fraction', () => {
    const it_ = plc('MUL(RAW,100,BIG);DIV(BIG,32767,PSI);', { RAW: INT, BIG: DINT, PSI: INT }).set({ RAW: 16000 }).scan();
    expect(it_.get('PSI')).toBe(48);
  });

  it('wrap round when a result does not fit the tag', () => {
    expect(plc('ADD(A,1,A);', { A: INT }).set({ A: 32767 }).scan().get('A')).toBe(-32768);
  });

  it('leave the destination alone on a division by zero', () => {
    expect(plc('DIV(10,ZERO,A);', { A: INT, ZERO: INT }).set({ A: 7 }).scan().get('A')).toBe(7);
  });
});

describe('rungs written as text', () => {
  const tags = { START: BOOL, MOTOR: BOOL, T1: TIMER, C1: COUNTER, LEVEL: INT };
  const errorIn = source => parseProgram(source, tags).error;

  it('reads branches, spaces, comments, small letters and the extra timer operand', () => {
    const { program } = parseProgram('// run\n[xic(START) ,XIC(MOTOR)XIO(T1.DN) ]\n  OTE( MOTOR );\nTON(T1,3000,0);', tags);
    expect(writeProgram(program)).toBe('[XIC(START) ,XIC(MOTOR)XIO(T1.DN) ]OTE(MOTOR);\nTON(T1,3000);');
  });

  it.each([
    ['XIC(START)OTE(MOTOR)', 'Rung 1 has no semicolon'],
    ['XIC(START)OTE(MOTOR);XIC(START);', 'Rung 2 must end in an output'],
    ['XIC(Start)OTE(MOTOR);', 'Did you mean START?'],
    ['XIC(PUMP)OTE(MOTOR);', 'The tags are START, MOTOR'],
    ['[XIC(START)]OTE(MOTOR);', 'at least two paths'],
    ['[XIC(START),XIC(MOTOR)OTE(MOTOR);', 'needs a ]'],
    ['XIC(START),OTE(MOTOR);', 'Commas only go between'],
    ['XIC START OTE(MOTOR);', 'needs brackets'],
    ['ABC(START)OTE(MOTOR);', 'not an instruction'],
    ['XIC(LEVEL)OTE(MOTOR);', 'is a number'],
    ['XIC(T1)OTE(MOTOR);', 'such as T1.DN'],
    ['XIC(T1.CU)OTE(MOTOR);', 'its fields are EN'],
    ['TON(C1,100);', 'works on a TIMER tag'],
    ['RES(MOTOR);', 'TIMER or COUNTER tag'],
    ['GRT(LEVEL)OTE(MOTOR);', 'takes 2 operands: GRT(A,B)'],
    ['MOV(LEVEL,5);', 'needs a tag here'],
    ['MOV(LEVEL,MOTOR);', 'INT or DINT'],
    ['', 'no rungs yet'],
  ])('explains what is wrong with %s', (source, message) => {
    expect(errorIn(source)).toContain(message);
  });
});
