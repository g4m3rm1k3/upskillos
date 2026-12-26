import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import folderWatch, { canWatchFolder } from './vite-folder-watch.mjs';

describe.skipIf(!canWatchFolder)('folderWatch', () => {
  let root, seen, watcher;
  const at = (name) => path.join(root, name);
  const write = (name, text) => fs.writeFileSync(at(name), text);
  const until = (entry) => vi.waitFor(() => expect(seen).toContainEqual(entry), { timeout: 3000 });

  beforeEach(async () => {
    root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'folder-watch-')));
    for (const folder of ['src/old', 'node_modules', 'mine']) fs.mkdirSync(at(folder), { recursive: true });
    write('src/open.js', 'one');
    write('src/old/open.js', 'one');
    await new Promise((resolve) => setTimeout(resolve, 100));
    seen = [];
    watcher = Object.assign(new EventEmitter(), { close: async () => {} });
    for (const event of ['add', 'change', 'unlink']) watcher.on(event, (file) => seen.push([event, path.relative(root, file).replaceAll('\\', '/')]));
    const known = new Map(['src/open.js', 'src/old/open.js'].map((name) => [at(name).replaceAll('\\', '/'), new Set([{}])]));
    const moduleGraph = { fileToModulesMap: known, getModulesByFile: (file) => known.get(file), invalidateAll() {} };
    folderWatch({ ignored: (file) => file.startsWith(at('mine')) }).configureServer({
      config: { root, logger: console }, watcher, environments: { client: { moduleGraph } }, ws: { send() {} },
    });
  });
  afterEach(async () => {
    await watcher.close();
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('reports a saved, a new and a deleted file', async () => {
    write('src/open.js', 'two');
    await until(['change', 'src/open.js']);
    write('src/new.js', 'one');
    await until(['add', 'src/new.js']);
    fs.rmSync(at('src/new.js'));
    await until(['unlink', 'src/new.js']);
  });

  it('counts a file that is replaced on save as changed', async () => {
    write('src/open.js.tmp', 'two');
    fs.renameSync(at('src/open.js.tmp'), at('src/open.js'));
    await until(['change', 'src/open.js']);
    expect(seen).not.toContainEqual(['add', 'src/open.js']);
  });

  it('reports the files of a folder that is renamed', async () => {
    fs.renameSync(at('src/old'), at('src/moved'));
    await until(['add', 'src/moved/open.js']);
    await until(['unlink', 'src/old/open.js']);
  });

  it('leaves out packages and ignored files', async () => {
    write('node_modules/a.js', 'x');
    write('mine/a.js', 'x');
    write('src/last.js', 'x');
    await until(['add', 'src/last.js']);
    expect(seen.filter(([, file]) => /^(node_modules|mine)\//.test(file))).toEqual([]);
  });
});
