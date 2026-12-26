// The logic behind git.jsx: commits, the names that point at them, and what each Git command does
// to both. No files, so no conflicts: only the shape of the history. Commits are called A, B, C …
// in the order they're made; a rebased copy of C is C′.
//
//   startGit()               → a state: { commits, branches, tags, remote, head, log }
//   runGit(state, 'git …')   → { state, say } or { state, error }
//   reachable(state)         → the ids some name still leads to
//   ancestors(state, id)     → id and every commit before it

export const startGit = () => ({ commits: [], branches: {}, tags: {}, remote: {}, head: { branch: 'main' }, log: [] });

const byId = (state, id) => state.commits.find(c => c.id === id);
export function ancestors(state, id) {
  const seen = new Set();
  const todo = id ? [id] : [];
  while (todo.length) {
    const next = todo.pop();
    if (seen.has(next)) continue;
    seen.add(next);
    todo.push(...byId(state, next).parents);
  }
  return seen;
}
export const headAt = state => (state.head.branch ? state.branches[state.head.branch] : state.head.at);
export function reachable(state) {
  const names = [headAt(state), ...Object.values(state.branches), ...Object.values(state.tags), ...Object.values(state.remote)];
  return new Set(names.filter(Boolean).flatMap(id => [...ancestors(state, id)]));
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const newId = state => {
  const n = state.commits.filter(c => !c.copyOf).length;
  return LETTERS[n % 26] + (n >= 26 ? Math.floor(n / 26) : '');
};
const plain = text => text.replace(/['’`]/g, '′');

// HEAD, HEAD~2, main, origin/main, v0.1.0 or C → a commit's id, or null.
export function find(state, text) {
  const [, name, back] = /^(.*?)((?:~\d*|\^)*)$/.exec(text);
  let id = name === 'HEAD' ? headAt(state) : state.branches[name] ?? state.tags[name] ?? state.remote[name] ?? byId(state, plain(name))?.id;
  for (const step of back.match(/~\d*|\^/g) ?? []) {
    const count = step === '^' || step === '~' ? 1 : Number(step.slice(1));
    for (let i = 0; i < count && id; i++) id = byId(state, id).parents[0];
  }
  return id ?? null;
}

const list = ids => (ids.length < 2 ? ids.join('') : `${ids.slice(0, -1).join(', ')} and ${ids.at(-1)}`);

// The branch you're on (or HEAD itself, when it's on no branch) now names `id`.
const moveTo = (state, id) => ({
  ...state,
  ...(state.head.branch ? { branches: { ...state.branches, [state.head.branch]: id } } : { head: { at: id } }),
  log: [id, ...state.log],
});
const add = (state, commit) => moveTo({ ...state, commits: [...state.commits, { on: state.head.branch ?? 'HEAD', ...commit }] }, commit.id);
const here = state => (state.head.branch ? `The name ${state.head.branch}` : 'HEAD');

export function runGit(state, line) {
  const words = [...line.trim().matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map(m => m[1] ?? m[2] ?? m[3]);
  const fail = error => ({ state, error });
  if (words.shift() !== 'git') return fail('Start with git.');
  const command = words.shift();
  const flags = words.filter(w => /^-./.test(w));
  const rest = words.filter(w => !/^-./.test(w));
  const now = headAt(state);
  if (!now && !['commit', 'init'].includes(command)) return fail('There are no commits yet. Make one with git commit -m "…".');
  const must = text => find(state, text) ?? null;

  switch (command) {
    case 'commit': {
      const id = newId(state);
      const message = rest.join(' ') || 'a change';
      const next = add(state, { id, parents: now ? [now] : [], message });
      return { state: next, say: now ? `A new commit, ${id}, whose parent is ${now}. ${here(state)} moved to it. Nothing older changed.` : `The first commit, ${id}. It has no parent. The name ${state.head.branch} was made, and points at it.` };
    }
    case 'branch': {
      if (flags.some(f => /^-d$/i.test(f))) {
        const [name] = rest;
        if (!(name in state.branches)) return fail(`There is no branch ${name}.`);
        if (state.head.branch === name) return fail(`You're on ${name}. Switch to another branch first.`);
        if (!flags.includes('-D') && !ancestors(state, now).has(state.branches[name])) return fail(`Git refuses: ${name} has commits that ${state.head.branch ?? 'HEAD'} doesn't, and without the name you'd lose them. (git branch -D ${name} insists.)`);
        const { [name]: at, ...branches } = state.branches;
        const next = { ...state, branches };
        return { state: next, say: `The name ${name} is gone. ${reachable(next).has(at) ? `Its commit ${at} is still there: another name leads to it.` : `No name leads to ${at} any more.`}` };
      }
      const [name, from = 'HEAD'] = rest;
      if (!name) return fail('Which name? For example: git branch idea');
      if (name in state.branches) return fail(`There is already a branch ${name}.`);
      if (!must(from)) return fail(`Nothing here is called ${from}.`);
      return { state: { ...state, branches: { ...state.branches, [name]: must(from) } }, say: `A second name for ${must(from)}. No commit was made or copied. You're still on ${state.head.branch ?? 'the same commit'}.` };
    }
    case 'switch': case 'checkout': {
      const [name, from] = rest;
      if (!name) return fail('Switch to what? For example: git switch main');
      if (flags.some(f => f === '-c' || f === '-b')) {
        if (name in state.branches) return fail(`There is already a branch ${name}.`);
        const at = from ? must(from) : now;
        if (!at) return fail(`Nothing here is called ${from}.`);
        return { state: { ...state, branches: { ...state.branches, [name]: at }, head: { branch: name }, log: [at, ...state.log] }, say: `A new name, ${name}, for ${at}, and HEAD now says you're on it. The next commit will move ${name}.` };
      }
      if (name in state.branches && !flags.includes('--detach')) return { state: { ...state, head: { branch: name }, log: [state.branches[name], ...state.log] }, say: `HEAD now says ${name}, so your folder shows ${state.branches[name]}. No commit and no branch changed.` };
      const at = must(name);
      if (!at) return fail(`Nothing here is called ${name}.`);
      if (command === 'switch' && !flags.includes('--detach')) return fail(`${name} is not a branch. Add --detach to look at a commit directly.`);
      return { state: { ...state, head: { at }, log: [at, ...state.log] }, say: `HEAD names the commit ${at} itself, and no branch. A commit made now would have no branch to keep it.` };
    }
    case 'tag': {
      const [name, at = 'HEAD'] = rest;
      if (!name) return fail('Which name? For example: git tag v1.0');
      if (name in state.tags) return fail(`There is already a tag ${name}. A tag is meant to stay where it is.`);
      if (!must(at)) return fail(`Nothing here is called ${at}.`);
      return { state: { ...state, tags: { ...state.tags, [name]: must(at) } }, say: `${name} names ${must(at)}, and will go on naming it when the branches move.` };
    }
    case 'merge': {
      const [name] = rest;
      const other = name && must(name);
      if (!other) return fail(`Merge what? ${name ? `Nothing here is called ${name}.` : 'For example: git merge idea'}`);
      const mine = ancestors(state, now);
      if (mine.has(other)) return { state, say: `Already up to date: everything ${name} leads to is behind you.` };
      if (ancestors(state, other).has(now) && !flags.includes('--no-ff')) return { state: moveTo(state, other), say: `A fast-forward. ${name} already had everything you have, so the name only had to move, from ${now} to ${other}. No new commit.` };
      if (flags.includes('--ff-only')) return fail('Not possible to fast-forward: both sides have a commit that the other has not.');
      const id = newId(state);
      const shared = state.commits.filter(c => mine.has(c.id) && ancestors(state, other).has(c.id)).at(-1)?.id;
      return { state: add(state, { id, parents: [now, other], message: `Merge ${name}` }), say: `A merge commit, ${id}, with two parents, ${now} and ${other}. Git compared both with ${shared}, the last commit they share. No older commit changed.` };
    }
    case 'rebase': {
      const [name] = rest;
      const onto = name && must(name);
      if (!onto) return fail(`Rebase onto what? ${name ? `Nothing here is called ${name}.` : 'For example: git rebase main'}`);
      const theirs = ancestors(state, onto);
      const mine = ancestors(state, now);
      if (mine.has(onto)) return { state, say: `Up to date: your work already stands on ${onto}.` };
      if (theirs.has(now)) return { state: moveTo(state, onto), say: `You had nothing of your own, so the name moved forward to ${onto}.` };
      const root = c => c.copyOf ?? c.id;
      const there = new Set([...theirs].map(id => root(byId(state, id))));
      const mineOnly = state.commits.filter(c => mine.has(c.id) && !theirs.has(c.id) && c.parents.length < 2 && !there.has(root(c)));
      let next = state;
      let parent = onto;
      const made = [];
      const commits = [];
      for (const c of mineOnly) {
        let id = `${root(c)}′`;
        while (byId(next, id) || commits.some(x => x.id === id)) id += '′';
        commits.push({ id, parents: [parent], message: c.message, copyOf: root(c), on: state.head.branch ?? 'HEAD' });
        made.push(id);
        parent = id;
      }
      next = moveTo({ ...state, commits: [...state.commits, ...commits] }, parent);
      return { state: next, say: `New commits, ${list(made)}: the same changes as ${list(mineOnly.map(c => c.id))}, made again on top of ${onto}. Another parent means another id. ${here(state)} moved to the copies.` };
    }
    case 'reset': {
      const to = must(rest[0] ?? 'HEAD');
      if (!to) return fail(`Nothing here is called ${rest[0]}.`);
      const next = moveTo(state, to);
      const lost = [...ancestors(state, now)].filter(id => !reachable(next).has(id)).sort();
      return { state: next, say: `${here(state)} moved from ${now} to ${to}. ${lost.length ? `No name leads to ${list(lost)} now. ${lost.length > 1 ? 'They still exist' : 'It still exists'}, and git reflog can tell you ${lost.length > 1 ? 'their ids' : 'its id'}.` : 'Every commit can still be reached by another name.'}` };
    }
    case 'revert': {
      const id = rest[0] && must(rest[0]);
      if (!id) return fail(`Revert which commit? ${rest[0] ? `Nothing here is called ${rest[0]}.` : 'For example: git revert HEAD'}`);
      const commit = byId(state, id);
      if (commit.parents.length > 1) return fail(`${id} is a merge, so Git must be told which parent to go back to (-m 1).`);
      const made = newId(state);
      return { state: add(state, { id: made, parents: [now], message: `Undo ${id}` }), say: `A new commit, ${made}, that does the opposite of ${id}. ${id} is still in the history, so everybody who has it is still right.` };
    }
    case 'push': {
      const name = rest.filter(w => w !== 'origin')[0] ?? state.head.branch;
      if (!name || !(name in state.branches)) return fail('You are on no branch. Say which one: git push origin main');
      const key = `origin/${name}`;
      const at = state.branches[name];
      const was = state.remote[key];
      if (was === at) return { state, say: `Everything up to date: ${key} already names ${at}.` };
      if (was && !ancestors(state, at).has(was) && !flags.some(f => /^(-f|--force)/.test(f))) return fail(`Refused. ${key} names ${was}, and ${was} isn't behind ${at}. Moving the shared name would drop commits that others may have.`);
      return { state: { ...state, remote: { ...state.remote, [key]: at } }, say: `${key} now names ${at}. Others can get ${at} and everything behind it.${was && !ancestors(state, at).has(was) ? ` But whoever has ${was} now has a history that the shared copy doesn't.` : ''}` };
    }
    case 'log': return { state, say: `From HEAD, following the parents: ${state.commits.filter(c => ancestors(state, now).has(c.id)).map(c => c.id).reverse().join(', ')}.` };
    case 'reflog': return { state, say: `Where HEAD has been, newest first: ${state.log.slice(0, 8).join(', ')}.` };
    default: return fail(`This small Git knows commit, branch, switch, merge, rebase, reset, revert, tag, push, log and reflog.`);
  }
}

// Every state along a list of commands: [{ line, state, say, error }].
export function runAll(lines, from = startGit()) {
  let state = from;
  return lines.map(line => { const r = runGit(state, line); state = r.state; return { line, ...r }; });
}
