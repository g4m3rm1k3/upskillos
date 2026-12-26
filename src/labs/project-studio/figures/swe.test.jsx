// @vitest-environment happy-dom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { WORDS, asSigned, digitsIn, encode, evalCondition, fromBytes, packUtf8, powersIn, quantify, readSteps, runMachine, truthRows } from './sweModel.js';
import { pathsTo, runNames } from './objectsModel.js';
import { runCommand, searchPath, walkPath } from './shellModel.js';
import { BitOps, ByteOrder, Bytes, NamesObjects, NumberWheel, PackUtf8, PieceFits, PlaceValue, StateMachine, Switches, TruthTable } from './swe.jsx';
import { EnvironmentCopies, Folders, PathSearch } from './shell.jsx';
import { ancestors, reachable, runAll } from './gitModel.js';
import { Graph } from './git.jsx';

const bytesOf = (text, encoding) => encode(text, encoding).flatMap(c => c.bytes);
// Compared with real Git, command by command, when it was written: the shape after each command, and
// what is refused.
describe('the practice Git', () => {
  const end = (...lines) => runAll(lines).at(-1);
  const fork = ['git commit', 'git switch -c idea', 'git commit', 'git commit', 'git switch main', 'git commit'];
  it('moves a name for a fast-forward, and makes a commit with two parents for a merge', () => {
    const ff = end('git commit', 'git switch -c idea', 'git commit', 'git switch main', 'git merge idea').state;
    expect([ff.commits.length, ff.branches]).toEqual([2, { main: 'B', idea: 'B' }]);
    expect(end(...fork, 'git merge --ff-only idea').error).toContain('Not possible');
    expect(end(...fork, 'git merge idea').state.commits.at(-1).parents).toEqual(['D', 'C']);
  });
  it('copies commits for a rebase, and leaves the old ones without a name', () => {
    const { state } = end(...fork, 'git switch idea', 'git rebase main');
    expect(state.commits.slice(4).map(c => [c.id, c.parents[0]])).toEqual([['B′', 'D'], ['C′', 'B′']]);
    expect([...reachable(state)].sort()).toEqual(['A', 'B′', 'C′', 'D']);
    expect(ancestors(state, state.branches.idea).has('D')).toBe(true);
  });
  it('undoes by moving back or by adding, and refuses a push that drops commits', () => {
    const pushed = ['git commit', 'git commit', 'git push'];
    expect(end(...pushed, 'git revert HEAD', 'git push').state.remote).toEqual({ 'origin/main': 'C' });
    expect(end(...pushed, 'git reset HEAD~1', 'git commit', 'git push').error).toContain('Refused. origin/main names B');
    expect(end('git commit', 'git commit', 'git reset HEAD~1').say).toContain('No name leads to B now');
    expect(end('git commit', 'git switch -c idea', 'git commit', 'git switch main', 'git branch -d idea').error).toContain('Git refuses');
  });
});

describe('bytes', () => {
  it('stores the same word as different bytes, and reads them back', () => {
    expect(bytesOf('hé', 'utf-8')).toEqual([104, 195, 169]);
    expect(bytesOf('hé', 'latin-1')).toEqual([104, 233]);
    expect(encode('—', 'latin-1')[0].bytes).toBe(null);
    expect(readSteps([104, 195, 169], 'utf-8').map(s => s.shows)).toEqual(['h', 'é']);
    expect(readSteps([104, 195, 169], 'latin-1').map(s => s.shows).join('')).toBe('hÃ©');
    expect(readSteps([104, 105], 'number')[0].shows).toBe('26729');
  });
  it('packs every character into the bytes the real encoder gives', () => {
    for (let code = 0; code <= 0x10ffff; code += code < 0x3000 ? 1 : 97) {
      if (code >= 0xd800 && code <= 0xdfff) continue;
      const char = String.fromCodePoint(code);
      expect(packUtf8(char).bytes.map(b => b.value)).toEqual([...new TextEncoder().encode(char)]);
    }
  });
  it('reads conditions with the order Python uses', () => {
    const at = (text, a, b) => evalCondition(text, { a, b });
    expect(at('not a or b', true, true)).toBe(true);
    expect(at('not (a or b)', true, true)).toBe(false);
    expect(at('a or b and False', true, false)).toBe(true);
    expect(at('not a == b', true, false)).toBe(true);
    expect(() => at('a and', true, true)).toThrow('missing');
    expect(() => at('(a', true, true)).toThrow('bracket');
    expect(() => at('a b', true, true)).toThrow("can't stand there");
    expect(truthRows(['a', 'b'], ['a != b']).map(r => r.results[0])).toEqual([false, true, true, false]);
  });
  it('reads bytes in both orders, signed and not, up to four bytes', () => {
    expect(fromBytes([0xff, 0xff, 0xff, 0x7f], 'little')).toBe(2 ** 31 - 1);
    expect(asSigned(fromBytes([0, 0, 0, 0x80], 'little'), 32)).toBe(-(2 ** 31));
    expect([127, 128, 255].map(n => asSigned(n, 8))).toEqual([127, -128, -1]);
  });
  it('says how much of a list every and some look at', () => {
    expect(quantify('every', [true, false, true])).toEqual({ result: false, looked: 2 });
    expect(quantify('some', [false, false])).toEqual({ result: false, looked: 2 });
    expect(quantify('every', [])).toEqual({ result: true, looked: 0 });
  });
  it('splits a number into powers of two, and into places', () => {
    expect(powersIn(104)).toEqual([64, 32, 8]);
    expect(powersIn(0)).toEqual([]);
    expect(digitsIn(26729, 256, 2)).toEqual([104, 105]);
    expect(digitsIn(42, 10, 2)).toEqual([4, 2]);
  });
  it('agrees with the real UTF-8 decoder about every pair of bytes and a sample of triples', () => {
    const strict = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
    const real = bytes => { try { return strict.decode(new Uint8Array(bytes)); } catch { return null; } };
    const ours = bytes => { const steps = readSteps(bytes, 'utf-8'); return steps.some(s => s.bad) ? null : steps.map(s => s.shows).join(''); };
    const wrong = [];
    for (let a = 0; a < 256; a++) for (let b = 0; b < 256; b++) if (real([a, b]) !== ours([a, b])) wrong.push([a, b]);
    for (let a = 224; a < 248; a++) for (let b = 112; b < 208; b += 3) for (const c of [65, 127, 128, 191, 192]) {
      if (real([a, b, c]) !== ours([a, b, c])) wrong.push([a, b, c]);
      if (real([a, b, c, 128]) !== ours([a, b, c, 128])) wrong.push([a, b, c, 128]);
    }
    expect(wrong).toEqual([]);
  });
});

describe('state machine', () => {
  it('counts the same at every piece size, unless it forgets', () => {
    for (const text of ['', 'hello', '  two   spaces  ', 'a - b']) {
      const words = text.split(/\s+/).filter(Boolean).length;
      for (let size = 1; size < 8; size++) expect(runMachine(WORDS, text, size).at(-1).count).toBe(words);
    }
    expect(runMachine(WORDS, 'hello', 2, true).at(-1).count).toBe(3);
    expect(runMachine(WORDS, 'hello', 1, true).at(-1).count).toBe(5);
  });
});

describe('practice shell', () => {
  const start = { tree: { docs: { app: { a: { b: {} }, 'x.py': '' } } }, cwd: ['docs', 'app'] };
  it('follows a path one name at a time', () => {
    expect(walkPath(start.tree, start.cwd, '..\\app\\a/b').place).toEqual(['docs', 'app', 'a', 'b']);
    expect(walkPath(start.tree, start.cwd, '..\\app\\a').steps.map(s => s.place.at(-1))).toEqual(['app', 'docs', 'app', 'a']);
    expect(walkPath(start.tree, start.cwd, 'a/zz/b')).toMatchObject({ failed: 'zz' });
    expect(walkPath(start.tree, start.cwd, 'x.py')).toMatchObject({ failed: 'x.py', isFile: true });
    expect(walkPath(start.tree, start.cwd, 'C:\\docs').place).toEqual(['docs']);
  });
  it('makes, enters, lists and removes folders without changing the tree it was given', () => {
    const before = JSON.stringify(start);
    const made = runCommand(start, 'mkdir p\\q\\r');
    expect(made.tree.docs.app.p).toEqual({ q: { r: {} } });
    expect(runCommand(made, 'cd p/q/r').cwd).toEqual(['docs', 'app', 'p', 'q', 'r']);
    expect(runCommand(start, 'mkdir a').out).toMatch(/already exists/);
    expect(runCommand(start, 'mkdir p/q', 'mac').out).toMatch(/No such file/);
    expect(runCommand(start, 'mkdir -p p/q', 'mac').tree.docs.app.p).toEqual({ q: {} });
    expect(runCommand(start, 'ls').out).toBe('a\\\nx.py');
    expect(runCommand(start, 'Remove-Item a').out).toMatch(/has children/);
    expect(runCommand(start, 'Remove-Item a -Recurse').tree.docs.app).toEqual({ 'x.py': '' });
    expect(runCommand(start, 'Remove-Item ../app -Recurse').out).toMatch(/Move out/);
    expect(runCommand(start, 'pyhton').out).toMatch(/'pyhton' is not recognized/);
    expect(JSON.stringify(start)).toBe(before);
  });
  it('searches PATH in order and stops at the first match', () => {
    const folders = [{ path: 'a', has: ['git'] }, { path: 'b', has: ['node'], off: true }, { path: 'c', has: ['python'] }, { path: 'd', has: ['python'] }];
    expect(searchPath(folders, 'Python')).toEqual([{ index: 0, found: false }, { index: 2, found: true }]);
    expect(searchPath(folders, 'node').some(e => e.found)).toBe(false);
  });
});

describe('names and objects', () => {
  const last = (...lines) => runNames(lines).at(-1);
  const shows = (picture, name) => {
    const at = id => { const o = picture.objects.find(x => x.id === id); return o.kind === 'value' ? o.value : o.kind === 'list' ? o.slots.map(s => (s.to ? at(s.to) : s.value)) : Object.fromEntries(o.slots.map(s => [s.key, s.to ? at(s.to) : s.value])); };
    return at(picture.names.find(n => n.name === name).to);
  };
  const same = (picture, a, b) => { const to = n => picture.names.find(x => x.name === n).to; return to(a) === to(b); };
  it('changes an object for every name, and a name for itself only', () => {
    const p = last('a = [1, 2]', 'b = a', 'b.append(3)', 'c = [1, 2, 3]');
    expect([shows(p, 'a'), same(p, 'a', 'b'), same(p, 'a', 'c')]).toEqual([[1, 2, 3], true, false]);
    expect(shows(last('a = [1]', 'b = a', 'b = [7]'), 'a')).toEqual([1]);
  });
  it('tells += on a list from + on a list and += on a number, as Python does', () => {
    expect(shows(last('a = [1, 2]', 'b = a', 'a += [3]'), 'b')).toEqual([1, 2, 3]);
    expect(shows(last('a = [1, 2]', 'b = a', 'a = a + [3]'), 'b')).toEqual([1, 2]);
    const n = last('n = 5', 'm = n', 'n += 1');
    expect([shows(n, 'n'), shows(n, 'm')]).toEqual([6, 5]);
  });
  it('copies one level, or all of them', () => {
    const shallow = last('g = [[0, 0], [0, 0]]', 's = list(g)', 'd = copy.deepcopy(g)', 's.append([9])', 's[0][0] = 1', 'd[1][1] = 2');
    expect([shows(shallow, 'g'), shows(shallow, 's'), shows(shallow, 'd')]).toEqual([[[1, 0], [0, 0]], [[1, 0], [0, 0], [9]], [[0, 0], [0, 2]]]);
    const undo = last('let state = { board: [0, 0], piece: [4] };', 'const saved = { ...state };', 'state.board[0] = 1;', 'state.piece = [9];');
    expect([shows(undo, 'saved'), shows(undo, 'state')]).toEqual([{ board: [1, 0], piece: [4] }, { board: [1, 0], piece: [9] }]);
    const arrows = last('row = [0]', 'g = [row, row]', 'd = copy.deepcopy(g)', 'd[0][0] = 5');
    expect([shows(arrows, 'g'), shows(arrows, 'd')]).toEqual([[[0], [0]], [[5], [5]]]);
    expect(shows(last('b = [1]', 'c = b.slice()', 'd = b[:]', 'c.push(2)', 'd[0] = 5'), 'b')).toEqual([1]);
  });
  it('repeats a reference with *, and lists every way to reach the object', () => {
    const p = last('board = [[0] * 2] * 3', 'board[2][0] = 1');
    expect(shows(p, 'board')).toEqual([[1, 0], [1, 0], [1, 0]]);
    expect(p.say).toBe('One object changed. It is seen through board[0], board[1] and board[2].');
    expect(pathsTo(p, p.objects.find(o => o.changed).id)).toHaveLength(3);
  });
  it('shows an object that no name reaches any more once, then forgets it', () => {
    const steps = runNames(['a = [1]', 'a = [2]', 'b = 3']);
    expect(steps.map(s => s.objects.filter(o => o.lost).length)).toEqual([0, 1, 0]);
  });
  it('stops with a reason at a line it cannot read', () => {
    expect(last('a = [1]', 'b = c').error).toBe('Nothing is named c.');
    expect(last('a = [1]', 'a[4].x = 2').error).toMatch('There is no 4');
    expect(last('a = 1 / 2').error).toMatch('can\'t read');
  });
});

describe('the figures', () => {
  let host, root;
  const show = async element => act(async () => root.render(element));
  const click = async text => act(async () => [...host.querySelectorAll('button')].find(b => b.textContent.startsWith(text)).click());
  const type = async (input, value) => act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  beforeEach(() => { globalThis.IS_REACT_ACT_ENVIRONMENT = true; host = document.body.appendChild(document.createElement('div')); root = createRoot(host); });
  afterEach(async () => { await act(async () => root.unmount()); host.remove(); delete globalThis.IS_REACT_ACT_ENVIRONMENT; });

  it('Bytes stops where the reader’s rule fails', async () => {
    await show(<Bytes text="hé" written="latin-1" read="utf-8" />);
    await click('Read them all');
    expect(host.textContent).toContain('the data ends first');
    expect(host.querySelector('[data-bad="true"]')).not.toBeNull();
  });
  it('Switches adds up what is on, and each switch doubles the patterns', async () => {
    await show(<Switches value={104} />);
    expect(host.textContent).toContain('64 + 32 + 8 = 104.');
    await act(async () => host.querySelector('[aria-label="Switch worth 1"]').click());
    expect(host.textContent).toContain('64 + 32 + 8 + 1 = 105.');
    await click('All on');
    expect(host.textContent).toContain('= 255. 8 switches have 256 patterns, so they count from 0 to 255.');
  });
  it('PlaceValue carries when a byte is full, and says what the carry is worth', async () => {
    await show(<PlaceValue />);
    await click('Add 1');
    expect(host.textContent).toContain('0 × 256 + 255 = 255.');
    await click('Add 1');
    expect(host.textContent).toContain('That 1 stands for the 256 values just counted. 1 × 256 + 0 = 256.');
    await click('Fill both');
    expect(host.textContent).toContain('65535 is the most they can hold');
  });
  it('PackUtf8 shows é becoming two bytes, one decision at a time', async () => {
    await show(<PackUtf8 />);
    expect(host.textContent).toContain('number for é is 233');
    await click('Next'); await click('Next'); await click('Next');
    expect(host.textContent).toContain('The bytes are 195, 169.');
    await type(host.querySelector('input'), 'h');
    await click('Next'); await click('Next'); await click('Next');
    expect(host.textContent).toContain('The byte is 104, the same as in ASCII.');
  });
  it('TruthTable compares two conditions, and says where they differ', async () => {
    await show(<TruthTable columns={['not (a and b)']} compare own="not a and not b" />);
    await click('Show them all');
    expect(host.textContent).toContain('they disagree when a is False, b is True');
    await type(host.querySelector('input'), 'not a or c');
    expect(host.querySelector('[role="alert"]').textContent).toBe('There is no c here. Use a, b.');
    await type(host.querySelector('input'), 'not a or not b');
    await click('Use it'); await click('Show them all');
    expect(host.textContent).toContain('agree in every row');
  });
  it('BitOps works column by column, and a bit can be changed', async () => {
    await show(<BitOps />);
    expect(host.textContent).toContain('12 & 10 = 8');
    await act(async () => host.querySelector('[aria-label="m, the bit worth 4"]').click());
    expect(host.textContent).toContain('12 & 14 = 12. Every bit of x came through unchanged');
  });
  it('NamesObjects runs a line at a time and says who sees the change', async () => {
    await show(<NamesObjects />);
    for (let i = 0; i < 3; i++) await click('Run the next line');
    expect(host.textContent).toContain('It is seen through a and b.');
    expect(host.querySelectorAll('[data-changed="true"]')).toHaveLength(1);
    await click('Start again');
    expect(host.querySelectorAll('.swe-object')).toHaveLength(0);
  });
  it('Graph keeps the names in a row apart', async () => {
    await show(<Graph before={['git commit', 'git switch -c review', 'git commit', 'git commit', 'git push origin review', 'git reset HEAD~2', 'git commit']} />);
    const boxes = [...host.querySelectorAll('.git-name rect')].map(r => ['x', 'y', 'width'].map(k => Number(r.getAttribute(k))));
    expect(boxes.length).toBeGreaterThan(2);
    boxes.forEach(([x, y, w], i) => boxes.slice(i + 1).forEach(([x2, y2, w2]) => expect(y !== y2 || x + w <= x2 || x2 + w2 <= x).toBe(true)));
  });
  it('Graph runs a Git command at a time, and takes the learner’s own', async () => {
    await show(<Graph />);
    for (let i = 0; i < 6; i++) await click('Run the next command');
    expect(host.textContent).toContain('A merge commit, E, with two parents, D and C. Git compared both with B');
    expect(host.querySelectorAll('.git-graph circle')).toHaveLength(5);
    expect(host.querySelectorAll('[data-lost="true"]')).toHaveLength(0);
    const box = host.querySelector('form input');
    await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(box, 'git reset HEAD~1'); box.dispatchEvent(new Event('input', { bubbles: true })); });
    await click('Run it');
    expect(host.textContent).toContain('No name leads to E now.');
    expect(host.querySelectorAll('[data-lost="true"]')).toHaveLength(1);
    await click('Start again');
    expect(host.querySelectorAll('.git-graph circle')).toHaveLength(1);
  });
  it('NumberWheel says when it goes over the edge, which depends on how the bits are read', async () => {
    await show(<NumberWheel start={15} />);
    await click('Add 1');
    expect(host.textContent).toContain('15 + 1 gave 0');
    await show(<NumberWheel key="s" start={7} signed />);
    await click('Add 1');
    expect(host.textContent).toContain('7 + 1 gave −8');
    await click('Add 1');
    expect(host.textContent).toContain('1001 read as a signed number are −7');
  });
  it('ByteOrder reads the same bytes in either order', async () => {
    await show(<ByteOrder />);
    expect(host.textContent).toContain('56 × 256 + 1 × 1 = 14,337');
    await show(<ByteOrder key="l" order="little" signed />);
    expect(host.textContent).toContain('56 × 1 + 1 × 256 = 312');
    expect([...host.querySelectorAll('.swe-number')].map(cell => cell.textContent)).toEqual(['312', '256', '180', '−5']);
  });
  it('PieceFits stops at the first square that settles it', async () => {
    await show(<PieceFits />);
    await click('Left');
    expect(host.textContent).toContain('It had to look at all 4');
    await click('Left');
    expect(host.textContent).toContain('False, off the board');
    expect(host.textContent).toContain('It stopped after 1 of 4');
  });
  it('StateMachine says what is carried, and what forgetting costs', async () => {
    await show(<StateMachine input="hello" size={2} />);
    await click('Feed'); await click('Feed');
    expect(host.textContent).toContain('Carried to the next piece: "in a word"');
    await act(async () => host.querySelector('[type="checkbox"]').click());
    await click('To the end');
    expect(host.textContent).toContain('3 words, but the right answer is 1');
  });
  it('Folders runs typed and offered commands, and notices the goal', async () => {
    await show(<Folders commands={['mkdir scratch']} goal={{ say: 'Go into scratch.', at: ['Users', 'you', 'Documents', 'spreadsheet', 'scratch'], done: 'You moved.' }} />);
    await click('Run');
    const input = host.querySelector('.swe-terminal input');
    await type(input, 'cd scratch');
    await act(async () => input.closest('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    expect(host.querySelector('[data-here="true"]').textContent).toContain('scratch');
    expect(host.textContent).toContain('Done. You moved.');
  });
  it('PathSearch explains a program that exists but is not on PATH', async () => {
    await show(<PathSearch />);
    await click('Search to the end');
    expect(host.textContent).toContain('Found in C:\\Users\\you\\Python313');
    await click('node'); await click('Search to the end');
    expect(host.textContent).toContain('that folder isn’t on PATH');
  });
  it('EnvironmentCopies loses a variable set only in the old terminal', async () => {
    await show(<EnvironmentCopies saved />);
    await click('Set it'); await click('Run greet.py');
    expect(host.textContent).toContain('Hello, Ada');
    await click('Restart'); await click('Run greet.py');
    expect(host.textContent).toContain('Hello, stranger');
    await click('Save it'); await click('Run greet.py');
    expect(host.textContent).toContain('Hello, stranger');
    await click('Restart'); await click('Run greet.py');
    expect(host.textContent).toContain('Hello, Ada');
  });
});
