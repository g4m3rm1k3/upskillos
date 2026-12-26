// The logic behind shell.jsx: a practice shell over pretend folders, the search along PATH, and
// how environment variables are copied. Nothing here touches the learner's computer.

// ── Folders ──────────────────────────────────────────────────────────────
// `tree` is nested objects, { Documents: { spreadsheet: {} } }; a string is a file. A place is a
// list of names from the top.
export const itemAt = (tree, place) => place.reduce((node, name) => (node && typeof node === 'object' ? node[name] : undefined), tree);

// Follows a path one name at a time. Gives every place it passes, or where it failed.
export function walkPath(tree, cwd, path, home = []) {
  const parts = path.split(/[\\/]+/).filter(Boolean);
  let place = cwd;
  if (/^[\\/]/.test(path)) place = [];
  if (/^[a-z]:$/i.test(parts[0] ?? '')) { parts.shift(); place = []; }
  if (parts[0] === '~') { parts.shift(); place = home; }
  const steps = [{ part: null, place }];
  for (const part of parts) {
    if (part === '.') { steps.push({ part, place, say: 'stay here' }); continue; }
    if (part === '..') { place = place.slice(0, -1); steps.push({ part, place, say: 'come out, to the folder this one is inside' }); continue; }
    const node = itemAt(tree, place);
    // Windows and macOS both find a folder whatever its capitals.
    const name = Object.keys(node ?? {}).find(key => key.toLowerCase() === part.toLowerCase());
    if (name == null || typeof node[name] !== 'object') return { steps, failed: part, isFile: name != null };
    place = [...place, name];
    steps.push({ part, place, say: 'go in' });
  }
  return { steps, place };
}

const copy = value => JSON.parse(JSON.stringify(value));
export const showPath = (place, os) => (os === 'mac' ? `/${place.join('/')}` : `C:\\${place.join('\\')}`);
export const prompt = (place, os) => (os === 'mac' ? `you@mac ${place.at(-1) ?? '/'} % ` : `PS ${showPath(place, os)}> `);

// Runs one command. Returns the new { tree, cwd } with `out` (what the shell prints), and `walk`
// for a cd, so the figure can show each part of the path.
export function runCommand({ tree, cwd }, line, os = 'windows', home = []) {
  const words = [...line.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map(m => m[1] ?? m[2] ?? m[3]);
  const [name = '', ...rest] = words;
  const flags = rest.filter(word => /^-/.test(word)).map(word => word.toLowerCase());
  const args = rest.filter(word => !/^-/.test(word));
  const same = out => ({ tree, cwd, out });
  const missing = path => same(os === 'mac' ? `${name}: no such file or directory: ${path}` : `${name} : Cannot find path '${showPath(cwd, os)}\\${path}' because it does not exist.`);
  if (!name) return same('');
  switch (name.toLowerCase()) {
    case 'pwd': case 'get-location': return same(showPath(cwd, os));
    case 'ls': case 'dir': case 'get-childitem': {
      const target = args[0] ? walkPath(tree, cwd, args[0], home) : { place: cwd };
      if (target.failed) return missing(args[0]);
      const inside = itemAt(tree, target.place);
      return same(Object.keys(inside).sort().map(key => key + (typeof inside[key] === 'object' ? (os === 'mac' ? '/' : '\\') : '')).join('\n'));
    }
    case 'cd': case 'set-location': {
      if (!args[0]) return os === 'mac' ? { tree, cwd: home, out: '' } : same('');
      const walk = walkPath(tree, cwd, args[0], home);
      if (walk.failed) return { ...(walk.isFile ? same(`${name}: ${walk.failed} is a file, not a folder.`) : missing(args[0])), walk };
      return { tree, cwd: walk.place, out: '', walk };
    }
    case 'mkdir': case 'md': {
      if (!args.length) return same(`${name}: which folder should it make? Give a name after it.`);
      const next = copy(tree);
      for (const arg of args) {
        const parts = arg.split(/[\\/]+/).filter(Boolean);
        const up = walkPath(next, cwd, arg.slice(0, arg.length - parts.at(-1).length).replace(/[\\/]+$/, '') || '.', home);
        let place = up.place;
        let names = [parts.at(-1)];
        if (up.failed) {
          if (os === 'mac' && !flags.includes('-p')) return same(`mkdir: ${parts.slice(0, -1).join('/')}: No such file or directory`);
          place = up.steps.at(-1).place;
          names = parts.slice(up.steps.length - 1);
        }
        let node = itemAt(next, place);
        for (const [i, folder] of names.entries()) {
          if (folder in node) {
            if (i === names.length - 1 && !flags.includes('-p')) return same(os === 'mac' ? `mkdir: ${arg}: File exists` : `mkdir : An item with the specified name ${showPath([...place, ...names], os)} already exists.`);
          } else node[folder] = {};
          node = node[folder];
        }
      }
      return { tree: next, cwd, out: os === 'mac' ? '' : args.map(arg => `d-----  ${arg.split(/[\\/]+/).filter(Boolean).at(-1)}`).join('\n') };
    }
    case 'remove-item': case 'rm': case 'rmdir': case 'del': {
      if (!args.length) return same(`${name}: which item? Give a name after it.`);
      const next = copy(tree);
      let here = cwd;
      for (const arg of args) {
        const parts = arg.split(/[\\/]+/).filter(Boolean);
        const last = parts.pop();
        const up = walkPath(next, cwd, parts.join('/') || '.', home);
        const node = up.failed ? null : itemAt(next, up.place);
        if (!node || last === '..' || last === '.' || !(last in node)) return missing(arg);
        const target = [...up.place, last];
        if (target.every((part, i) => cwd[i] === part)) return same(`${name}: that is the folder you are in, or one around it. Move out of it first.`);
        const full = typeof node[last] === 'object' && Object.keys(node[last]).length > 0;
        const all = flags.some(flag => /^-r/.test(flag));
        if (full && !all) return same(os === 'mac' ? `${name}: ${arg}: is a directory` : `The item at ${showPath(target, os)} has children and the Recurse parameter was not specified. (The real shell asks here before it deletes. In this practice shell, nothing was removed.)`);
        delete node[last];
      }
      return { tree: next, cwd: here, out: '' };
    }
    default:
      return same(os === 'mac' ? `zsh: command not found: ${name}` : `${name} : The term '${name}' is not recognized as the name of a cmdlet, function, script file, or operable program.`);
  }
}

// ── PATH ─────────────────────────────────────────────────────────────────
// The folders looked in, in order, stopping at the first that has the program.
export function searchPath(folders, command) {
  const looked = [];
  for (const [index, folder] of folders.entries()) {
    if (folder.off) continue;
    const found = folder.has.some(name => name.toLowerCase() === command.trim().toLowerCase());
    looked.push({ index, found });
    if (found) break;
  }
  return looked;
}
