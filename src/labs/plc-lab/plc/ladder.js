/**
 * The ladder-logic engine: runs a program one scan at a time, the way an Allen-Bradley Logix controller
 * does. It has no React in it, so a lesson's check can run the same program the screen runs.
 *
 * A program is an array of rungs; a rung is an array of instructions, read left to right:
 *   { type: 'XIC', tag: 'START_PB', label?: 'Start' }        contacts XIC, XIO; ONS (one scan on a rising edge)
 *   { type: 'OTE', tag: 'MOTOR' }                            coils OTE, OTL, OTU; RES (timer or counter)
 *   { type: 'TON', tag: 'T1', preset: 3000 }                 timers TON, TOF, RTO (ms); counters CTU, CTD
 *   { type: 'GRT', tagA: 'LEVEL', tagB: 80 }                 EQU, NEQ, GRT, GEQ, LES, LEQ
 *   { type: 'ADD', tagA: 'A', tagB: 1, dst: 'A' }            ADD, SUB, MUL, DIV; { type: 'MOV', src, dst }
 *   { type: 'BRANCH', branches: [[...], [...]] }             parallel paths, each a list of instructions
 *
 * Tags are declared as { NAME: { type: 'BOOL'|'INT'|'DINT'|'TIMER'|'COUNTER', value?, PRE? } }.
 */

const TIMER_FIELDS = ['EN', 'TT', 'DN', 'ACC', 'PRE'];
const COUNTER_FIELDS = ['CU', 'CD', 'DN', 'ACC', 'PRE'];
export const FIELDS = { TIMER: TIMER_FIELDS, COUNTER: COUNTER_FIELDS };

export const COMPARE = {
  EQU: (a, b) => a === b,
  NEQ: (a, b) => a !== b,
  GRT: (a, b) => a > b,
  GEQ: (a, b) => a >= b,
  LES: (a, b) => a < b,
  LEQ: (a, b) => a <= b,
};

const ARITHMETIC = {
  ADD: (a, b) => a + b,
  SUB: (a, b) => a - b,
  MUL: (a, b) => a * b,
  DIV: (a, b) => a / b,
};

/** Instructions that do something, as opposed to asking a question of a tag. */
export const OUTPUTS = new Set(['OTE', 'OTL', 'OTU', 'RES', 'TON', 'TOF', 'RTO', 'CTU', 'CTD', 'MOV', ...Object.keys(ARITHMETIC)]);

/** The tags at power-up. */
export function createTags(declared = {}) {
  return Object.fromEntries(Object.entries(declared).map(([name, { type = 'BOOL', value, PRE, preset }]) => {
    if (type === 'TIMER') return [name, { type, EN: false, TT: false, DN: false, ACC: 0, PRE: PRE ?? preset ?? 1000 }];
    if (type === 'COUNTER') return [name, { type, CU: false, CD: false, DN: false, ACC: 0, PRE: PRE ?? preset ?? 10 }];
    return [name, { type, value: value ?? (type === 'BOOL' ? false : 0) }];
  }));
}

/** The number an operand stands for: a number itself, a tag (`LEVEL`), or a timer's or counter's field (`T1.DN`). */
export function readValue(tags, operand) {
  if (operand !== '' && Number.isFinite(Number(operand))) return Number(operand);
  const [name, field] = String(operand).split('.');
  return Number((field ? tags[name]?.[field] : tags[name]?.value) ?? 0);
}

/** An integer tag keeps only its own number of bits, so a result that is too big comes out wrong. */
const fitInto = (type, value) => (type === 'INT' ? (Math.trunc(value) << 16) >> 16 : Math.trunc(value) | 0);

function setBit(tags, name, value) {
  tags[name] = { type: 'BOOL', ...tags[name], value };
}

function setNumber(tags, name, value) {
  const tag = tags[name] ?? { type: 'DINT' };
  tags[name] = { ...tag, value: fitInto(tag.type, value) };
}

/** The tags with one of them changed from outside: a switch, or a sensor's number. */
export function withValue(tags, name, value) {
  const tag = tags[name];
  return { ...tags, [name]: { ...tag, value: tag.type === 'BOOL' ? Boolean(value) : fitInto(tag.type, value) } };
}

function runTimer(tags, { type, tag: name, preset }, power, elapsed) {
  const timer = { type: 'TIMER', EN: false, TT: false, DN: false, ACC: 0, ...tags[name] };
  timer.PRE = preset ?? timer.PRE ?? 1000;
  const count = () => { timer.ACC = Math.min(timer.PRE, timer.ACC + elapsed); };

  if (type === 'TOF') {
    // .DN comes on with the rung and goes off .PRE milliseconds after the rung does.
    if (power) Object.assign(timer, { DN: true, TT: false, ACC: 0 });
    else if (timer.DN) {
      if (!timer.EN) count();
      timer.DN = timer.TT = timer.ACC < timer.PRE;
    }
  } else if (power) {
    // The first true scan starts the clock, so time only builds up from the second one.
    if (timer.EN) count();
    timer.DN = timer.ACC >= timer.PRE;
    timer.TT = !timer.DN;
  } else {
    timer.TT = false;
    if (type === 'TON') Object.assign(timer, { ACC: 0, DN: false });
  }
  timer.EN = power;
  tags[name] = timer;
}

function runCounter(tags, { type, tag: name, preset }, power) {
  const counter = { type: 'COUNTER', CU: false, CD: false, DN: false, ACC: 0, ...tags[name] };
  counter.PRE = preset ?? counter.PRE ?? 10;
  // .CU and .CD remember the rung from the last scan, so a rung that stays true counts once.
  const last = type === 'CTU' ? 'CU' : 'CD';
  if (power && !counter[last]) counter.ACC += type === 'CTU' ? 1 : -1;
  counter[last] = power;
  counter.DN = counter.ACC >= counter.PRE;
  tags[name] = counter;
}

function reset(tags, name) {
  const tag = tags[name];
  if (tag?.type === 'TIMER') tags[name] = { ...tag, ACC: 0, DN: false, TT: false };
  if (tag?.type === 'COUNTER') tags[name] = { ...tag, ACC: 0, DN: false };
}

/** Runs one instruction and returns whether power comes out of its right-hand side. */
function runInstruction(tags, instruction, power, elapsed) {
  const { type, tag, tagA, tagB } = instruction;
  if (type in COMPARE) return power && COMPARE[type](readValue(tags, tagA), readValue(tags, tagB));
  if (type in ARITHMETIC) {
    const divisor = readValue(tags, tagB);
    // A division by zero is a math fault: the destination is left as it was.
    if (power && !(type === 'DIV' && divisor === 0)) setNumber(tags, instruction.dst ?? tag, ARITHMETIC[type](readValue(tags, tagA), divisor));
    return power;
  }
  switch (type) {
    case 'XIC': return power && readValue(tags, tag) !== 0;
    case 'XIO': return power && readValue(tags, tag) === 0;
    case 'ONS': {
      const before = readValue(tags, tag) !== 0;
      setBit(tags, tag, power);
      return power && !before;
    }
    case 'OTE': setBit(tags, tag, power); break;
    case 'OTL': if (power) setBit(tags, tag, true); break;
    case 'OTU': if (power) setBit(tags, tag, false); break;
    case 'RES': if (power) reset(tags, tag); break;
    case 'MOV': if (power) setNumber(tags, instruction.dst ?? tag, readValue(tags, instruction.src ?? tagA)); break;
    case 'TON': case 'TOF': case 'RTO': runTimer(tags, instruction, power, elapsed); break;
    case 'CTU': case 'CTD': runCounter(tags, instruction, power); break;
    default: throw new Error(`Unknown ladder instruction: ${type}`);
  }
  return power;
}

/**
 * Runs a list of instructions in series. Every one runs even without power, because a coil or timer
 * has work to do when its rung is false. `flow` says where the power went, for drawing.
 */
function runSeries(tags, instructions, power, elapsed) {
  const flow = [];
  let on = power;
  for (const instruction of instructions) {
    const step = { in: on };
    if (instruction.type === 'BRANCH') {
      const paths = instruction.branches.map(branch => runSeries(tags, branch, on, elapsed));
      step.branches = paths.map(path => path.flow);
      step.out = paths.some(path => path.out);
    } else step.out = runInstruction(tags, instruction, on, elapsed);
    flow.push(step);
    on = step.out;
  }
  return { flow, out: on };
}

/**
 * One program scan: every rung, top to bottom. A value written by one rung is there for the rungs
 * below it in the same scan, and for the rungs above it in the next.
 * Returns the new tags and, for each rung, where the power went. `tags` is left as it was.
 */
export function runScan(program, tags, elapsed) {
  const next = { ...tags };
  const flow = program.map(rung => runSeries(next, rung, true, elapsed).flow);
  return { tags: next, flow };
}

/** The power flow of a program that has not run a scan yet. */
export const noFlow = program => program.map(rung => rung.map(({ branches }) => ({
  in: false, out: false, ...(branches && { branches: noFlow(branches) }),
})));
