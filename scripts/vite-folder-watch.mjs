// Watches the repository with one watch on its folder.
//
// Vite's own watcher opens a watch on every file, one by one. On Windows that takes about 5 ms a file, and no
// page can load until it is done: with this many files the app stayed blank for minutes after each start.
// Windows and macOS can watch a whole folder at once, in under a millisecond. Linux can't, but a watch on a
// single file is quick there, so Vite's own watcher stays.
import fs from 'node:fs';
import path from 'node:path';

export const canWatchFolder = process.platform === 'win32' || process.platform === 'darwin';

const SKIPPED = /(^|[\\/])(node_modules|\.git|test-results)([\\/]|$)|^dist([\\/]|$)/;
// Saving a file raises several events within a few milliseconds. They count as one.
const SETTLE_MS = 50;

const filesIn = (folder) => fs.readdirSync(folder, { withFileTypes: true, recursive: true })
  .filter((entry) => entry.isFile())
  .map((entry) => path.join(entry.parentPath, entry.name));

// `ignored(file)`: extra files to leave out. Use with `server.watch: null`, which gives Vite a watcher that
// reports nothing by itself; this plugin tells it what changed.
export default function folderWatch({ ignored = () => false } = {}) {
  return {
    name: 'folder-watch',
    apply: 'serve',
    configureServer(server) {
      const { root, logger } = server.config;
      const { watcher } = server;
      const graphs = Object.values(server.environments).map((environment) => environment.moduleGraph);
      const loaded = (file) => graphs.some((graph) => graph.getModulesByFile(file.replaceAll('\\', '/'))?.size);
      const loadedInside = (folder) => {
        const start = `${folder.replaceAll('\\', '/')}/`;
        return new Set(graphs.flatMap((graph) => [...graph.fileToModulesMap.keys()].filter((file) => file.startsWith(start))));
      };
      const lastWritten = new Map();
      const waiting = new Map();
      const startedAt = Date.now();

      const report = (file, renamed) => {
        waiting.delete(file);
        const stat = fs.statSync(file, { throwIfNoEntry: false });
        if (!stat) {
          lastWritten.delete(file);
          watcher.emit('unlink', file);
          // A folder that is moved away raises one event, for the folder.
          for (const inside of loadedInside(file)) watcher.emit('unlink', inside);
        } else if (stat.isDirectory()) {
          if (renamed) for (const inside of filesIn(file)) if (!SKIPPED.test(path.relative(root, inside))) watcher.emit('add', inside);
        } else {
          // Windows also raises an event when a file is only read, so check that it was written.
          const written = Math.max(stat.mtimeMs, stat.ctimeMs);
          if (!renamed && written <= (lastWritten.get(file) ?? startedAt)) return;
          lastWritten.set(file, written);
          // Many editors save by replacing the file, which looks like a new one.
          watcher.emit(renamed && !loaded(file) ? 'add' : 'change', file);
        }
      };

      const folder = fs.watch(root, { recursive: true }, (event, name) => {
        if (!name) {
          // Too many changes at once for the system to list, such as switching branches.
          for (const graph of graphs) graph.invalidateAll();
          server.ws.send({ type: 'full-reload' });
          return;
        }
        const file = path.join(root, name);
        if (SKIPPED.test(name) || ignored(file)) return;
        const earlier = waiting.get(file);
        clearTimeout(earlier?.timer);
        const renamed = event === 'rename' || Boolean(earlier?.renamed);
        const timer = setTimeout(() => {
          try { report(file, renamed); } catch (error) { logger.warn(`Couldn't check ${name}: ${error.message}`); }
        }, SETTLE_MS);
        waiting.set(file, { renamed, timer });
      });
      folder.on('error', (error) => logger.error(`Watching ${root} stopped: ${error.message}. Restart the dev server.`));

      const close = watcher.close.bind(watcher);
      watcher.close = () => {
        folder.close();
        for (const { timer } of waiting.values()) clearTimeout(timer);
        return close();
      };
    },
  };
}
