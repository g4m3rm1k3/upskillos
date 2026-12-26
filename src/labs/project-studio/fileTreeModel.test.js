import { expect, it } from 'vitest';
import { canMove, findFiles, moveTargets, nameProblem, visibleRows } from './fileTreeModel.js';

const file = rel => ({ rel, name: rel.split('/').pop(), type: 'file' });
const dir = (rel, ...children) => ({ rel, name: rel.split('/').pop(), type: 'dir', children });
const course = [dir('blockfall', file('blockfall/game.js')), dir('kit', dir('kit/tests', file('kit/tests/test_count.py')), file('kit/count.py')), dir('ledger'), file('notes.md')];
const shown = (entries, choices = {}) => visibleRows(entries, choices).map(row => row.node.rel);

it('opens the folders of a small project, and starts a folder of several projects closed', () => {
  expect(shown([dir('src', dir('src/ui', file('src/ui/a.py')), file('src/b.py')), file('main.py')])).toEqual(['src', 'src/ui', 'src/b.py', 'main.py']);
  expect(shown(course)).toEqual(['blockfall', 'kit', 'ledger', 'notes.md']);
  expect(shown(course, { kit: true })).toEqual(['blockfall', 'kit', 'kit/tests', 'kit/count.py', 'ledger', 'notes.md']);
});
it('finds files by any words of the path, names first', () => {
  expect(findFiles(course, 'count').map(n => n.rel)).toEqual(['kit/count.py', 'kit/tests/test_count.py']);
  expect(findFiles(course, 'KIT test').map(n => n.rel)).toEqual(['kit/tests/test_count.py']);
  expect(findFiles(course, 'kit').every(n => n.type === 'file')).toBe(true);
  expect(findFiles(course, '  ')).toEqual([]);
});
it('never offers to move something where it already is or into itself', () => {
  expect(moveTargets(course, 'kit/count.py')).toEqual(['', 'blockfall', 'kit/tests', 'ledger']);
  expect(moveTargets(course, 'kit')).toEqual(['blockfall', 'ledger']);
  expect(canMove('kit', 'kit/tests')).toBe(false);
  expect(canMove('kit', 'kit')).toBe(false);
  expect(canMove('notes.md', '')).toBe(false);
  expect(canMove('kit', 'kit2')).toBe(true);
});
it('explains a name that cannot be used', () => {
  expect(nameProblem('main.py')).toBeNull();
  expect(nameProblem('src/main.py', { allowFolders: true })).toBeNull();
  expect(nameProblem('src/main.py')).toMatch(/Move to/);
  for (const bad of ['', 'a:b', 'a?', 'trailing.']) expect(nameProblem(bad), bad).toBeTruthy();
  for (const bad of ['src//a.py', '../a.py', '/a.py']) expect(nameProblem(bad, { allowFolders: true }), bad).toBeTruthy();
});
