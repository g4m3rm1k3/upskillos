// The logic behind swe.jsx, without any drawing.

// ── Bytes ────────────────────────────────────────────────────────────────
// Each character with the bytes that store it, or null bytes when the encoding has no room for it.
export function encode(text, encoding) {
  return [...text].map(char => {
    if (encoding === 'latin-1') return { char, bytes: char.codePointAt(0) < 256 ? [char.codePointAt(0)] : null };
    return { char, bytes: [...new TextEncoder().encode(char)] };
  });
}

export const hex = byte => `0x${byte.toString(16).padStart(2, '0')}`;
export const showChar = char => ({ '\n': '⏎', '\t': '⇥', ' ': '␣' }[char] ?? (/[\u0080-\u009f\u0000-\u001f\u00ad\u200b\ufeff]/.test(char) ? '·' : char));

// How a reader works through the bytes, one decision at a time:
// { from, count, shows, say } for what it read, or { from, count, bad: true, say } where it must stop.
export function readSteps(bytes, reader) {
  const steps = [];
  if (reader === 'number') {
    for (let i = 0; i < bytes.length; i += 2) {
      if (i + 1 >= bytes.length) { steps.push({ from: i, count: 1, bad: true, say: `${bytes[i]} is alone, and this reader needs two bytes for each number.` }); break; }
      const value = bytes[i] * 256 + bytes[i + 1];
      steps.push({ from: i, count: 2, shows: String(value), say: `${bytes[i]} × 256 + ${bytes[i + 1]} = ${value}.` });
    }
    return steps;
  }
  if (reader === 'latin-1') {
    return bytes.map((byte, i) => ({ from: i, count: 1, shows: String.fromCharCode(byte), say: `Latin-1 gives every byte one character: ${byte} is ${showChar(String.fromCharCode(byte))}. It can't fail.` }));
  }
  for (let i = 0; i < bytes.length;) {
    const lead = bytes[i];
    if (lead < 128) {
      const char = String.fromCharCode(lead);
      steps.push({ from: i, count: 1, shows: char, say: `${lead} is below 128, so it is a whole character: ${showChar(char)}.` });
      i += 1; continue;
    }
    const size = lead >= 0xc2 && lead <= 0xdf ? 2 : lead >= 0xe0 && lead <= 0xef ? 3 : lead >= 0xf0 && lead <= 0xf4 ? 4 : 0;
    if (!size) {
      steps.push({ from: i, count: 1, bad: true, say: `${lead} can't start a character in UTF-8. These bytes are not UTF-8 text.` });
      break;
    }
    const rest = bytes.slice(i + 1, i + size);
    // The second byte has a narrower range after a few leads (no overlong forms, surrogates or values past the end).
    const low = { 0xe0: 0xa0, 0xf0: 0x90 }[lead] ?? 128, high = { 0xed: 0x9f, 0xf4: 0x8f }[lead] ?? 191;
    const wrong = rest.findIndex((byte, k) => (k === 0 ? byte < low || byte > high : byte < 128 || byte > 191));
    if (wrong !== -1) {
      steps.push({ from: i, count: wrong + 2, bad: true, say: `${lead} starts a character of ${size} bytes, so ${rest[wrong]} should continue it. Only ${wrong === 0 ? low : 128} to ${wrong === 0 ? high : 191} can. These bytes are not UTF-8 text.` });
      break;
    }
    if (rest.length < size - 1) {
      steps.push({ from: i, count: rest.length + 1, bad: true, say: `${lead} starts a character of ${size} bytes, but the data ends first.` });
      break;
    }
    const char = new TextDecoder('utf-8', { ignoreBOM: true }).decode(new Uint8Array([lead, ...rest]));
    steps.push({ from: i, count: size, shows: char, say: `${lead} starts a character of ${size} bytes. ${rest.join(' and ')} continue${rest.length === 1 ? 's' : ''} it. Together they are ${char}.` });
    i += size;
  }
  return steps;
}

// ── Switches, places and packing ─────────────────────────────────────────
// Which powers of two add up to a number: 104 → [64, 32, 8].
export const powersIn = value => [...value.toString(2)].map((bit, i, all) => (bit === '1' ? 2 ** (all.length - 1 - i) : 0)).filter(Boolean);

// The digits of a number in a base, biggest place first, always `places` of them.
export function digitsIn(value, base, places) {
  return Array.from({ length: places }, (_, i) => Math.floor(value / base ** (places - 1 - i)) % base);
}

// How UTF-8 packs one character: its number, how many bytes it needs, and each byte as the marker
// bits UTF-8 fixes followed by the bits that carry the number.
export function packUtf8(char) {
  const code = char.codePointAt(0);
  const size = code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  const lead = ['0', '110', '1110', '11110'][size - 1];
  const room = 8 - lead.length + 6 * (size - 1);
  const bits = code.toString(2).padStart(room, '0');
  const bytes = Array.from({ length: size }, (_, i) => {
    const marker = i === 0 ? lead : '10';
    const from = i === 0 ? 0 : 8 - lead.length + 6 * (i - 1);
    const carried = bits.slice(from, from + 8 - marker.length);
    return { marker, carried, value: parseInt(marker + carried, 2) };
  });
  return { code, size, room, needed: code.toString(2).length, bytes };
}

// ── Conditions ───────────────────────────────────────────────────────────
// Evaluates a Python condition made of names, True, False, and, or, not, ==, != and brackets, with
// Python's order: brackets, then == and !=, then not, then and, then or. Throws in plain words.
export function evalCondition(text, values) {
  const tokens = text.match(/==|!=|[()]|[A-Za-z_]\w*|\S/g) ?? [];
  let at = 0;
  const take = token => tokens[at] === token && (at += 1, true);
  const atom = () => {
    const token = tokens[at++];
    if (token === undefined) throw new Error('Something is missing at the end.');
    if (token === '(') { const value = or(); if (!take(')')) throw new Error('A bracket is not closed.'); return value; }
    if (token === 'True' || token === 'False') return token === 'True';
    if (Object.hasOwn(values, token)) return values[token];
    throw new Error(/^\w/.test(token) && !['and', 'or', 'not'].includes(token) ? `There is no ${token} here. Use ${Object.keys(values).join(', ')}.` : `${token} can't stand there.`);
  };
  const compare = () => {
    let value = atom();
    while (tokens[at] === '==' || tokens[at] === '!=') { const same = tokens[at++] === '=='; const right = atom(); value = (value === right) === same; }
    return value;
  };
  const not = () => (take('not') ? !not() : compare());
  const and = () => { let value = not(); while (take('and')) { const right = not(); value = value && right; } return value; };
  const or = () => { let value = and(); while (take('or')) { const right = and(); value = value || right; } return value; };
  const value = or();
  if (at < tokens.length) throw new Error(`${tokens[at]} can't stand there.`);
  return value;
}

// Every row of a truth table, all False first, the last name changing fastest.
export function truthRows(names, columns) {
  return Array.from({ length: 2 ** names.length }, (_, r) => {
    const values = names.map((_, i) => Math.floor(r / 2 ** (names.length - 1 - i)) % 2 === 1);
    return { values, results: columns.map(c => evalCondition(c, Object.fromEntries(names.map((n, i) => [n, values[i]])))) };
  });
}

// `every` or `some` over a list of answers: the result, and how many it had to look at.
export function quantify(rule, answers) {
  const stop = answers.indexOf(rule === 'some');
  return { result: stop === -1 ? rule === 'every' : rule === 'some', looked: stop === -1 ? answers.length : stop + 1 };
}

// ── Fixed widths ─────────────────────────────────────────────────────────
// A pattern of `bits` bits, given as an unsigned number, read as two's complement.
export const asSigned = (value, bits) => (value >= 2 ** (bits - 1) ? value - 2 ** bits : value);

// Bytes as one unsigned number, `order` saying whether the first is worth the most ('big') or the least.
export const fromBytes = (bytes, order) => (order === 'little' ? [...bytes].reverse() : bytes).reduce((n, b) => n * 256 + b, 0);

export const bitOp = (a, op, b) => ({ '&': a & b, '|': a | b, '^': a ^ b })[op];

// ── State machine ────────────────────────────────────────────────────────
// `rules`: [state, kind of input, next state, how many to count]. `kinds`: { name: 'characters' };
// anything not listed is "anything else".
export const WORDS = {
  states: ['between words', 'in a word'],
  kinds: { whitespace: ' \t\n\r' },
  rules: [
    ['between words', 'whitespace', 'between words', 0],
    ['between words', 'anything else', 'in a word', 1],
    ['in a word', 'whitespace', 'between words', 0],
    ['in a word', 'anything else', 'in a word', 0],
  ],
};

export const kindOf = (machine, char) => Object.keys(machine.kinds).find(kind => machine.kinds[kind].includes(char)) ?? 'anything else';

// One entry for the start, then one for each character taken. `forget` starts every piece from the
// first state, as a program that keeps nothing between pieces does.
export function runMachine(machine, input, size, forget = false) {
  let state = machine.states[0], count = 0;
  const steps = [{ at: -1, state, count, rule: null, reset: false }];
  [...input].forEach((char, at) => {
    const reset = forget && at > 0 && at % size === 0 && state !== machine.states[0];
    if (reset) state = machine.states[0];
    const rule = machine.rules.findIndex(([from, kind]) => from === state && kind === kindOf(machine, char));
    if (rule === -1) throw new Error(`No rule for "${kindOf(machine, char)}" in state "${state}"`);
    const before = state;
    [, , state] = machine.rules[rule];
    count += machine.rules[rule][3];
    steps.push({ at, before, state, count, rule, reset });
  });
  return steps;
}
