// @vitest-environment happy-dom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import FileTree from './FileTree.jsx';

const ENTRIES = [
  { name: 'src', rel: 'src', type: 'dir', children: [{ name: 'player.py', rel: 'src/player.py', type: 'file' }] },
  { name: 'main.py', rel: 'main.py', type: 'file' },
  { name: 'old.py', rel: 'old.py', type: 'file' },
];
let root, host, props;
const ok = () => vi.fn(async () => ({ ok: true }));
const show = (more = {}) => act(async () => { props = { ...props, ...more }; root.render(<FileTree {...props} />); });
beforeEach(async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  props = { entries: ENTRIES, root: '/pong', activeFile: null, onOpen: vi.fn(), onDelete: ok(), onRename: ok(), onNewFile: ok(), onNewFolder: ok(), onReveal: ok(), onPick: vi.fn(), onRefresh: vi.fn() };
  await show();
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); delete globalThis.IS_REACT_ACT_ENVIRONMENT; });

const q = selector => document.querySelector(selector);
const click = el => act(async () => el.click());
const row = rel => q(`[role="treeitem"][data-rel="${rel}"]`);
const rows = () => [...document.querySelectorAll('[role="treeitem"]')].map(el => el.dataset.rel);
const key = (el, name, init = {}) => act(async () => el.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init })));
const enter = (el, text) => act(async () => {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, text);
  el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
});
const submit = () => act(async () => q('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
const menu = async (name, item) => {
  await click(q(`[aria-label="Actions for ${name}"]`));
  if (item) await click([...document.querySelectorAll('[role="menuitem"]')].find(b => b.textContent.startsWith(item)));
};

it('makes a file from a typed path, and another straight after', async () => {
  await click(q('[aria-label="New file"]')); await enter(q('form input'), 'src/a.py'); await submit();
  expect(q('form')).toBeNull();
  await click(q('[aria-label="New file"]')); await enter(q('form input'), 'game.h'); await submit();
  expect(props.onNewFile.mock.calls).toEqual([['src/a.py'], ['game.h']]);
});
it('keeps the typed name when creating fails, and Escape cancels', async () => {
  props.onNewFile.mockResolvedValue({ ok: false, reason: 'main.py already exists' });
  await click(q('[aria-label="New file"]')); await enter(q('form input'), 'main.py'); await submit();
  expect(q('[role="alert"]').textContent).toContain('already exists'); expect(q('form input').value).toBe('main.py');
  await key(q('form input'), 'Escape'); expect(q('form')).toBeNull();
});
it('makes a file inside the folder whose menu was used', async () => {
  await menu('src', 'New file here'); expect(q('form').textContent).toContain('New file in src');
  await enter(q('form input'), 'enemy.py'); await submit();
  expect(props.onNewFile).toHaveBeenCalledWith('src/enemy.py');
});
it('renames a file or folder in its own place, asking for the name only', async () => {
  await menu('player.py', 'Rename'); expect(q('form input').value).toBe('player.py');
  await enter(q('form input'), 'hero.py'); await submit();
  expect(props.onRename).toHaveBeenCalledWith('src/player.py', 'src/hero.py');
  await menu('src', 'Rename'); await enter(q('form input'), 'game'); await submit();
  expect(props.onRename).toHaveBeenLastCalledWith('src', 'game'); expect(props.onOpen).not.toHaveBeenCalled();
  await menu('src', 'Rename'); await enter(q('form input'), 'a/b'); await submit();
  expect(props.onRename).toHaveBeenCalledTimes(2); expect(q('[role="alert"]')).not.toBeNull();
});
it('moves with the menu and by dragging, and shows why a move failed', async () => {
  await menu('main.py', 'Move to'); await submit();
  expect(props.onRename).toHaveBeenCalledWith('main.py', 'src/main.py');
  const drag = (el, type) => act(async () => { const e = new Event(type, { bubbles: true, cancelable: true }); e.dataTransfer = { setData() {} }; el.dispatchEvent(e); });
  props.onRename.mockResolvedValue({ ok: false, reason: 'src/old.py already exists.' });
  await drag(row('old.py'), 'dragstart'); await drag(row('src'), 'dragover'); await drag(row('src'), 'drop');
  expect(props.onRename).toHaveBeenLastCalledWith('old.py', 'src/old.py');
  expect(q('[role="alert"]').textContent).toContain('already exists');
  props.onRename.mockClear();
  await drag(row('src'), 'dragstart'); await drag(row('player.py') ?? row('src/player.py'), 'drop');
  expect(props.onRename).not.toHaveBeenCalled();
});
it('asks before deleting, in the page and never with window.confirm', async () => {
  window.confirm = vi.fn(() => true);
  await menu('old.py', 'Delete'); expect(q('form').textContent).toContain('recycle bin'); expect(props.onDelete).not.toHaveBeenCalled();
  await click([...q('form').querySelectorAll('button')].find(b => b.textContent === 'Cancel')); expect(q('form')).toBeNull();
  await menu('src', 'Delete'); expect(q('form').textContent).toContain('the 1 file in it'); await submit();
  expect(props.onDelete).toHaveBeenCalledWith('src', false); expect(window.confirm).not.toHaveBeenCalled();
});
it('asks a second time before a permanent delete where there is no recycle bin', async () => {
  props.onDelete.mockResolvedValueOnce({ ok: false, noTrash: true, reason: 'There is no recycle bin here.' });
  await menu('old.py', 'Delete'); await submit();
  expect(q('form').textContent).toContain('can’t be undone'); expect(props.onDelete).toHaveBeenCalledTimes(1);
  await submit(); expect(props.onDelete).toHaveBeenLastCalledWith('old.py', true); expect(q('form')).toBeNull();
});
it('works from the keyboard', async () => {
  await act(async () => row('src').focus());
  await key(row('src'), 'ArrowDown'); expect(document.activeElement.dataset.rel).toBe('src/player.py');
  await key(document.activeElement, 'ArrowLeft'); expect(document.activeElement.dataset.rel).toBe('src');
  await key(row('src'), 'ArrowLeft'); expect(rows()).toEqual(['src', 'main.py', 'old.py']);
  await key(row('src'), 'End'); await key(document.activeElement, 'Enter'); expect(props.onOpen).toHaveBeenCalledWith('old.py');
  await key(document.activeElement, 'F2'); expect(q('form input').value).toBe('old.py');
  await key(q('form input'), 'Escape');
  await key(row('old.py'), 'Delete'); expect(q('form').textContent).toContain('Delete old.py?');
  await key(q('form'), 'Escape');
  await key(row('old.py'), 'F10', { shiftKey: true }); expect(q('[role="menu"]')).not.toBeNull();
  await key(document.activeElement, 'Escape'); expect(q('[role="menu"]')).toBeNull(); expect(document.activeElement.dataset.rel).toBe('old.py');
});
it('finds a file by typing and opens the best match with Enter', async () => {
  await enter(q('[aria-label="Find a file"]'), 'play'); expect(q('[role="tree"]')).toBeNull(); expect(host.textContent).toContain('player.py');
  await key(q('[aria-label="Find a file"]'), 'Enter'); expect(props.onOpen).toHaveBeenCalledWith('src/player.py');
  await enter(q('[aria-label="Find a file"]'), 'zzz'); expect(host.textContent).toContain('No file matches');
});
it('lists the lesson’s files, marks the ones not made yet, and shows where the open file is', async () => {
  await click(row('src')); expect(rows()).not.toContain('src/player.py');
  await show({ lessonFiles: ['src/player.py', 'src/enemy.py'], stepFile: 'src/player.py', activeFile: 'src/player.py' });
  const section = q('[aria-label="Files in this lesson"]');
  expect(section.textContent).toContain('this step'); expect(section.textContent).toContain('not made yet');
  expect(rows()).toContain('src/player.py'); expect(row('src/player.py').getAttribute('aria-selected')).toBe('true');
});
it('remembers which folders were open for each project', async () => {
  await click(row('src')); await act(async () => root.unmount()); root = createRoot(host); await show();
  expect(rows()).toEqual(['src', 'main.py', 'old.py']);
  await show({ root: '/other' }); expect(rows()).toContain('src/player.py');
});
