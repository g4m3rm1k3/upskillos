// The file explorer's logic, without the page: which rows show, what the filter finds, and
// where a rename or a move ends up. Paths are relative to the project folder, with "/".

export const parentOf = rel => (rel.includes('/') ? rel.slice(0, rel.lastIndexOf('/')) : '');
export const nameOf = rel => rel.slice(rel.lastIndexOf('/') + 1);
export const joinRel = (folder, name) => (folder ? `${folder}/${name}` : name);
export const within = (rel, folder) => rel === folder || rel.startsWith(`${folder}/`);

/** Every entry in tree order. */
export function flatten(entries) {
  return entries.flatMap(node => [node, ...(node.children ? flatten(node.children) : [])]);
}

// A project that is one or two folders opens with them showing. A folder holding several
// projects starts closed, so the list fits on the screen.
export function isOpen(node, depth, choices, entries) {
  if (node.rel in choices) return choices[node.rel];
  return depth === 0 && entries.filter(e => e.type === 'dir').length <= 2;
}

/** The rows on screen: { node, depth, open }. */
export function visibleRows(entries, choices) {
  const rows = [];
  const walk = (nodes, depth) => nodes.forEach(node => {
    const open = node.type === 'dir' && isOpen(node, depth, choices, entries);
    rows.push({ node, depth, open });
    if (open) walk(node.children ?? [], depth + 1);
  });
  walk(entries, 0);
  return rows;
}

/** Files whose path has every word typed, best first: name starts with it, name has it, path has it. */
export function findFiles(entries, text) {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const rank = rel => {
    const name = nameOf(rel).toLowerCase();
    return name.startsWith(words[0]) ? 0 : name.includes(words[0]) ? 1 : 2;
  };
  return flatten(entries)
    .filter(node => node.type === 'file' && words.every(word => node.rel.toLowerCase().includes(word)))
    .sort((a, b) => rank(a.rel) - rank(b.rel) || a.rel.localeCompare(b.rel));
}

/** The folders something can move to: '' is the project folder. Not where it is, nor inside itself. */
export function moveTargets(entries, rel) {
  return ['', ...flatten(entries).filter(node => node.type === 'dir').map(node => node.rel)]
    .filter(folder => folder !== parentOf(rel) && !(folder && within(folder, rel)));
}

export const canMove = (rel, folder) => folder !== parentOf(rel) && !within(folder, rel);

/** What is wrong with a typed name, or null. A new item may name folders on the way ("src/a.py"). */
export function nameProblem(name, { allowFolders = false } = {}) {
  const parts = name.trim().split('/');
  if (!name.trim()) return 'Type a name.';
  if (parts.length > 1 && !allowFolders) return 'A name can’t contain “/”. Use “Move to…” to change its folder.';
  if (parts.some(part => !part || part === '.' || part === '..')) return 'Check the “/” in that path: a folder name is missing.';
  if (/[\\:*?"<>|]/.test(name)) return 'Windows doesn’t allow \\ : * ? " < > | in a name.';
  if (parts.some(part => /[. ]$/.test(part))) return 'A name can’t end with a dot or a space.';
  return null;
}
