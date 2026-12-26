// @vitest-environment happy-dom
// How Project Studio keeps its editor and the real project folder in step: opening a file,
// autosaving, refusing to overwrite a file that changed on disk, following the disk when a
// file is untouched, and renaming. The folder is an in-memory stand-in for useProjectFs; the
// editor and file tree are stand-ins that expose the same callbacks the real ones call.
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const disk = new Map();

vi.mock('react-router-dom', () => ({ useNavigate: () => () => {} }));
vi.mock('../../hooks/useThemeColors', () => ({ useThemeColors: () => ({ dark: true, bg: '#000', surface: '#111', surface2: '#222', text: '#eee', border: '#444', hint: '#999' }) }));
vi.mock('../../context/ThemeContext.jsx', () => ({ useGlobalTheme: () => ({ themeStyles: {} }) }));
vi.mock('./progress.js', () => {
  const state = { position: { trackKey: 'cpp-foundations' }, savePosition: () => {}, isDone: () => false, markDone: () => {}, isCovered: () => false, challengeStatus: () => null };
  return { useProgress: () => state };
});
vi.mock('./useProjectFs.js', () => {
  const readFile = async (rel) => disk.get(rel) ?? '';
  const writeFile = async (rel, content) => { disk.set(rel, content); return { ok: true }; };
  const refresh = async () => {};
  const remove = async (rel) => { for (const key of [...disk.keys()]) if (key === rel || key.startsWith(`${rel}/`)) disk.delete(key); return { ok: true }; };
  const api = {
    read: async (rel) => ({ ok: true, content: disk.get(rel) ?? '', missing: !disk.has(rel) }),
    create: async (rel) => { disk.set(rel, ''); return { ok: true }; },
    rename: async (from, to) => { for (const key of [...disk.keys()]) if (key === from || key.startsWith(`${from}/`)) { disk.set(to + key.slice(from.length), disk.get(key)); disk.delete(key); } return { ok: true }; },
  };
  const fs = { available: true, root: '/memory', entries: [], readFile, writeFile, refresh, remove, api, pick: () => {}, mkdir: async () => ({ ok: true }) };
  return { useProjectFs: () => fs };
});
vi.mock('./EditorPane.jsx', () => ({
  default: ({ openFiles, activeFile, content, onChange, onSelect }) => (
    <div>
      <ul aria-label="tabs">{openFiles.map(f => <li key={f}><button onClick={() => onSelect(f)}>{f}</button></li>)}</ul>
      <textarea aria-label="editor" data-file={activeFile ?? ''} value={content} onChange={e => onChange(e.target.value)} />
    </div>
  ),
}));
vi.mock('./FileTree.jsx', () => ({
  default: ({ onOpen, onDelete, onRename }) => (
    <div>
      <button onClick={() => onOpen('src/a.py')}>open a</button>
      <button onClick={() => onDelete('src')}>delete src</button>
      <button onClick={() => onRename('src/a.py', 'src/b.py')}>rename a</button>
      <button onClick={() => onRename('src', 'lib/src')}>move src</button>
    </div>
  ),
}));
vi.mock('./TerminalPanel.jsx', () => ({ default: () => null }));
vi.mock('./CppProjectRuntime.jsx', () => ({ default: () => null }));
vi.mock('./NeovimPane.jsx', () => ({ nvimEditor: { checktime: () => {}, writeAll: async () => {} } }));
vi.mock('../../components/math/MarkdownProse.jsx', () => ({ default: ({ text }) => <p>{text}</p> }));

const { default: ProjectStudio } = await import('./index.jsx');

let host, root;
const click = (label) => act(async () => [...host.querySelectorAll('button')].find(b => b.textContent === label).click());
const editor = () => host.querySelector('[aria-label="editor"]');
const tabs = () => [...host.querySelectorAll('[aria-label="tabs"] li')].map(li => li.textContent);
const type = (text) => act(async () => {
  const el = editor();
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(el, text);
  el.dispatchEvent(new Event('input', { bubbles: true }));
});
const wait = (ms) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

beforeEach(async () => {
  vi.useFakeTimers();
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  disk.clear();
  disk.set('src/a.py', 'print(1)\n');
  window.openCalcDesktop = { onScriptOutput: () => () => {} };
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  await act(async () => root.render(<ProjectStudio />));
  await click('open a');
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  delete window.openCalcDesktop;
  vi.useRealTimers();
});

it('opens a file with what is on disk', () => {
  expect(editor().dataset.file).toBe('src/a.py');
  expect(editor().value).toBe('print(1)\n');
  expect(tabs()).toContain('src/a.py');
});

it('saves an edit to disk after a short pause, not on every keystroke', async () => {
  await type('print(2)\n');
  expect(disk.get('src/a.py')).toBe('print(1)\n');
  await wait(500);
  expect(disk.get('src/a.py')).toBe('print(2)\n');
});

it('never overwrites a file that changed on disk; the learner chooses', async () => {
  disk.set('src/a.py', 'changed elsewhere\n');
  await type('my edit\n');
  await wait(500);
  expect(disk.get('src/a.py')).toBe('changed elsewhere\n');
  expect(host.textContent).toContain('changed outside the lab');
  await click('Load the version on disk');
  expect(editor().value).toBe('changed elsewhere\n');
  expect(host.textContent).not.toContain('changed outside the lab');
});

it('keeps the editor version when the learner says so', async () => {
  disk.set('src/a.py', 'changed elsewhere\n');
  await type('my edit\n');
  await wait(500);
  await click("Keep what's in the editor");
  expect(disk.get('src/a.py')).toBe('my edit\n');
});

it('follows the disk while a file has no edits here', async () => {
  disk.set('src/a.py', 'git switched it\n');
  await wait(2100);
  expect(editor().value).toBe('git switched it\n');
});

it('closes the files inside a deleted folder', async () => {
  await click('delete src');
  expect(tabs()).not.toContain('src/a.py');
  expect(editor().dataset.file).toBe('');
  await wait(2100);
  expect(disk.has('src/a.py')).toBe(false);
});

it('does not write a deleted file back when its autosave was still waiting', async () => {
  await type('unsaved edit\n');
  await click('delete src');
  await wait(500);
  expect(disk.has('src/a.py')).toBe(false);
  expect(host.textContent).not.toContain('changed outside the lab');
});

it('keeps open files open, with unsaved work, when their folder moves', async () => {
  await type('new work\n');
  await click('move src');
  expect(tabs()).toContain('lib/src/a.py');
  expect(tabs()).not.toContain('src/a.py');
  expect(editor().dataset.file).toBe('lib/src/a.py');
  await type('more work\n');
  await wait(500);
  expect(disk.get('lib/src/a.py')).toBe('more work\n');
  expect(disk.has('src/a.py')).toBe(false);
});

it('moves the open tab when a file is renamed', async () => {
  await click('rename a');
  expect(tabs()).toEqual(expect.arrayContaining(['src/b.py']));
  expect(tabs()).not.toContain('src/a.py');
  expect(editor().dataset.file).toBe('src/b.py');
  expect(disk.get('src/b.py')).toBe('print(1)\n');
});
