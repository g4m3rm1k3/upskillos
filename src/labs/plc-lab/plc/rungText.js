/**
 * Reads ladder rungs written as text. This is the form Logix software shows when you double-click a
 * rung number, and the one its export files use:
 *
 *   [XIC(START_PB) ,XIC(MOTOR) ]XIC(STOP_OK)OTE(MOTOR);
 *
 * Square brackets are a branch, commas inside them separate the parallel paths, and a semicolon ends
 * the rung. Lines starting with // are comments.
 */

import { FIELDS, OUTPUTS } from './ladder.js';

const BIT = ['tag'], TWO = ['tagA', 'tagB'], MATH = ['tagA', 'tagB', 'dst'], PRESET = ['tag', 'preset'];
const OPERANDS = {
  XIC: BIT, XIO: BIT, ONS: BIT, OTE: BIT, OTL: BIT, OTU: BIT, RES: BIT,
  TON: PRESET, TOF: PRESET, RTO: PRESET, CTU: PRESET, CTD: PRESET,
  EQU: TWO, NEQ: TWO, GRT: TWO, GEQ: TWO, LES: TWO, LEQ: TWO,
  ADD: MATH, SUB: MATH, MUL: MATH, DIV: MATH, MOV: ['src', 'dst'],
};
const EXAMPLE = { tag: 'TAG', preset: '1000', tagA: 'A', tagB: 'B', dst: 'RESULT', src: 'A' };
const WANTED_TYPE = { TON: 'TIMER', TOF: 'TIMER', RTO: 'TIMER', CTU: 'COUNTER', CTD: 'COUNTER' };

class RungError extends Error {}

const listOf = names => names.join(', ');
const isNumber = text => /^-?\d+(\.\d+)?$/.test(text);

/** Checks one operand against the declared tags, and returns it as a number or a tag name. */
function checkOperand(type, role, text, tags) {
  if (isNumber(text)) {
    if (role === 'tag' || role === 'dst') throw new RungError(`${type} needs a tag here, not the number ${text}.`);
    return Number(text);
  }
  const [name, field] = text.split('.');
  const declared = tags[name];
  if (!declared) {
    const sameLetters = Object.keys(tags).find(tag => tag.toLowerCase() === name.toLowerCase());
    throw new RungError(`There is no tag called ${name || '(nothing)'}. ${sameLetters ? `Did you mean ${sameLetters}?` : `The tags are ${listOf(Object.keys(tags))}.`}`);
  }
  const fields = FIELDS[declared.type];
  if (field !== undefined && !fields?.includes(field)) {
    throw new RungError(fields ? `${name} is a ${declared.type}: its fields are ${listOf(fields)}.` : `${name} is a ${declared.type}, so it has no .${field}.`);
  }
  const wholeStructure = role === 'tag' && (type in WANTED_TYPE || type === 'RES');
  if (wholeStructure && (field || !fields || (WANTED_TYPE[type] ?? declared.type) !== declared.type)) {
    throw new RungError(`${type} works on a ${WANTED_TYPE[type] ?? 'TIMER or COUNTER'} tag, and ${text} is not one.`);
  }
  if (!wholeStructure && fields && !field) throw new RungError(`${name} is a whole ${declared.type}. Say which part you want, such as ${name}.DN.`);
  if (role === 'tag' && !wholeStructure) {
    const isBit = field ? !['ACC', 'PRE'].includes(field) : declared.type === 'BOOL';
    if (!isBit) throw new RungError(`${type} works on a bit, and ${text} is a number. Compare it with GRT, LES or EQU instead.`);
  }
  if (role === 'dst' && !['INT', 'DINT'].includes(declared.type)) throw new RungError(`${type} puts its result in an INT or DINT tag, and ${text} is not one.`);
  return text;
}

function parseRung(text, tags) {
  let at = 0;
  const skipSpace = () => { while (/\s/.test(text[at] ?? '')) at += 1; };

  function parseInstruction() {
    const [, word] = /^([A-Za-z_]*)/.exec(text.slice(at));
    const type = word.toUpperCase();
    if (!word) throw new RungError(`I expected an instruction such as XIC(TAG) at "${text.slice(at, at + 12)}".`);
    if (!(type in OPERANDS)) throw new RungError(`${word} is not an instruction this PLC has. It knows ${listOf(Object.keys(OPERANDS))}.`);
    at += word.length;
    skipSpace();
    const close = text.indexOf(')', at);
    const roles = OPERANDS[type];
    const shape = `${type}(${roles.map(role => EXAMPLE[role]).join(',')})`;
    if (text[at] !== '(' || close < 0) throw new RungError(`${type} needs brackets around its operands: ${shape}.`);
    const operands = text.slice(at + 1, close).split(',').map(operand => operand.trim());
    // Logix also writes a timer's starting .ACC, as in TON(T1,3000,0).
    if (roles === PRESET && operands.length === 3) operands.pop();
    if (operands.length !== roles.length) throw new RungError(`${type} takes ${roles.length === 1 ? 'one operand' : `${roles.length} operands`}: ${shape}.`);
    at = close + 1;
    return { type, ...Object.fromEntries(roles.map((role, i) => [role, checkOperand(type, role, operands[i], tags)])) };
  }

  function parseSeries(insideBranch) {
    const series = [];
    for (skipSpace(); at < text.length; skipSpace()) {
      if (text[at] === '[') {
        at += 1;
        const branches = [parseSeries(true)];
        while (text[at] === ',') { at += 1; branches.push(parseSeries(true)); }
        if (text[at] !== ']') throw new RungError('A branch that starts with [ needs a ] to close it.');
        if (branches.length < 2) throw new RungError('A branch needs at least two paths, with a comma between them: [XIC(A),XIC(B)].');
        at += 1;
        series.push({ type: 'BRANCH', branches });
      } else if (insideBranch && (text[at] === ',' || text[at] === ']')) break;
      else if (text[at] === ']') throw new RungError('There is a ] with no [ before it.');
      else if (text[at] === ',') throw new RungError('Commas only go between the paths of a branch. Instructions in series need nothing between them.');
      else series.push(parseInstruction());
    }
    return series;
  }

  return parseSeries(false);
}

const endsInOutput = rung => {
  const last = rung.at(-1);
  return last?.type === 'BRANCH' ? last.branches.every(endsInOutput) : OUTPUTS.has(last?.type);
};

/** Returns `{ program }`, or `{ error }` with a sentence that names the rung and says what to change. */
export function parseProgram(source, tags) {
  const code = source.split('\n').filter(line => !line.trim().startsWith('//')).join('\n');
  const rungs = code.split(';');
  const unfinished = rungs.pop().trim();
  if (unfinished) return { error: `Rung ${rungs.length + 1} has no semicolon at the end.` };
  const program = [];
  for (const text of rungs) {
    const where = `Rung ${program.length + 1}`;
    try {
      const rung = parseRung(text, tags);
      if (!rung.length) return { error: `${where} is empty.` };
      if (!endsInOutput(rung)) return { error: `${where} must end in an output instruction, such as OTE(${Object.keys(tags)[0] ?? 'LAMP'}): a rung has to do something.` };
      program.push(rung);
    } catch (error) {
      if (!(error instanceof RungError)) throw error;
      return { error: `${where}: ${error.message}` };
    }
  }
  return program.length ? { program } : { error: 'There are no rungs yet.' };
}

const writeInstruction = instruction => (instruction.type === 'BRANCH'
  ? `[${instruction.branches.map(writeRung).join(' ,')} ]`
  : `${instruction.type}(${OPERANDS[instruction.type].map(role => instruction[role] ?? { src: instruction.tagA, dst: instruction.tag, preset: '?' }[role]).join(',')})`);
const writeRung = rung => rung.map(writeInstruction).join('');

/** The text form of a program, one rung to a line. */
export const writeProgram = program => program.map(rung => `${writeRung(rung)};`).join('\n');
