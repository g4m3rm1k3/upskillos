// Figures about Git (```figure name: git/<Export>). Orange marks what the last command made or moved.
import { useId, useState } from 'react';
import { headAt, reachable, runAll } from './gitModel.js';
import './swe.css';
import './git.css';

const STEP = 78;
const R = 15;
const LABEL = 22;

// Is there another commit on the straight line from a commit to its parent?
function between(state, commit, parentId) {
  const from = state.commits.findIndex(c => c.id === parentId);
  const parent = state.commits[from];
  return parent.on === commit.on && state.commits.slice(from + 1, state.commits.indexOf(commit)).some(c => c.on === commit.on);
}

// Where each commit goes: along by age, down by the branch it was made on. Names stack under it.
function layout(state) {
  const lanes = [];
  state.commits.forEach(c => { if (!lanes.includes(c.on)) lanes.push(c.on); });
  const head = headAt(state);
  const names = {};
  const put = (id, name, kind) => { if (id) (names[id] ??= []).push({ name, kind }); };
  if (state.head.at) put(head, 'HEAD', 'head');
  for (const [name, id] of Object.entries(state.branches)) put(id, name === state.head.branch ? `HEAD → ${name}` : name, name === state.head.branch ? 'head' : 'branch');
  for (const [name, id] of Object.entries(state.remote)) put(id, name, 'remote');
  for (const [name, id] of Object.entries(state.tags)) put(id, name, 'tag');
  const at = i => 62 + i * STEP;
  // Each name goes in the highest row where it doesn't cover a neighbour's name.
  const rows = lanes.map(lane => {
    const ends = []; // where the last name in each row stops
    state.commits.forEach((c, i) => {
      let row = 0;
      if (c.on === lane) for (const n of names[c.id] ?? []) {
        n.wide = Math.max(34, n.name.length * 7 + 12);
        while ((ends[row] ?? 0) > at(i) - n.wide / 2 - 4) row++;
        ends[row] = at(i) + n.wide / 2;
        n.row = row++;
      }
    });
    return ends.length;
  });
  // Room above the first line of commits for an arrow that goes over one.
  let y = R + (state.commits.some(c => c.parents.some(p => between(state, c, p))) ? 26 : 6);
  const laneY = rows.map(most => { const top = y; y += R * 2 + 14 + most * LABEL; return top; });
  const spots = new Map(state.commits.map((c, i) => [c.id, { x: at(i), y: laneY[lanes.indexOf(c.on)] }]));
  return { spots, names, height: Math.max(70, y - 4), width: 62 + Math.max(4, state.commits.length) * STEP };
}

// A practice Git. `before` runs first, unseen; `commands` are offered one at a time.
export function Graph({ before = ['git commit'], commands = ['git commit', 'git switch -c idea', 'git commit', 'git switch main', 'git commit', 'git merge idea'], editable = true }) {
  const id = useId().replace(/[^\w-]/g, '');
  const [extra, setExtra] = useState(null); // the learner's own commands, once they leave the list
  const [ran, setRan] = useState(0);
  const [typed, setTyped] = useState('');
  const base = runAll(before).at(-1)?.state;
  const done = extra ?? commands.slice(0, ran);
  const steps = runAll(done, base);
  const last = steps.at(-1);
  const state = last?.state ?? base;
  const old = steps.at(-2)?.state ?? base;
  const { spots, names, height, width } = layout(state);
  const kept = reachable(state);
  const isNew = commit => last && !old.commits.some(c => c.id === commit.id);
  const moved = (name, kind) => {
    const bare = name.replace('HEAD → ', '');
    if (!last) return false;
    if (kind === 'remote') return old.remote[bare] !== state.remote[bare];
    if (kind === 'tag') return !(bare in old.tags);
    if (bare === 'HEAD') return headAt(old) !== headAt(state) || !old.head.at;
    return old.branches[bare] !== state.branches[bare] || (kind === 'head' && old.head.branch !== state.head.branch);
  };
  const line = (from, to) => {
    const a = spots.get(from.id); const b = spots.get(to);
    if (between(state, from, to)) return `M${a.x - 6} ${a.y - R + 1} Q${(a.x + b.x) / 2} ${a.y - R - 26} ${b.x + 8} ${b.y - R - 1}`;
    const dx = b.x - a.x; const dy = b.y - a.y; const long = Math.hypot(dx, dy);
    return `M${a.x + dx / long * R} ${a.y + dy / long * R} L${b.x - dx / long * (R + 3)} ${b.y - dy / long * (R + 3)}`;
  };
  const next = extra ? undefined : commands[ran];
  const runTyped = event => {
    event.preventDefault();
    if (!typed.trim()) return;
    setExtra([...done, typed.trim()]);
    setTyped('');
  };
  return (
    <div className="swe-fig">
      <ol className="swe-program git-commands">
        {(extra ?? commands).map((text, i) => <li key={i} data-now={i === done.length - 1} data-done={i < done.length - 1}><code>{text}</code></li>)}
      </ol>
      <div className="swe-scroll">
        <svg className="git-graph" viewBox={`0 0 ${width} ${height}`} style={{ width, maxWidth: '100%', minWidth: Math.min(width, 460) }} role="img"
          aria-label={state.commits.map(c => `${c.id}${c.parents.length ? ` after ${c.parents.join(' and ')}` : ''}${names[c.id] ? `, named ${names[c.id].map(n => n.name).join(', ')}` : ''}`).join('; ')}>
          <defs><marker id={`${id}-tip`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L8 4 L0 8 z" /></marker></defs>
          {state.commits.map(c => (
            <g key={c.id} data-new={isNew(c)} data-lost={!kept.has(c.id)}>
              {c.parents.map(p => <path key={p} className="git-parent" d={line(c, p)} markerEnd={`url(#${id}-tip)`} />)}
              <circle cx={spots.get(c.id).x} cy={spots.get(c.id).y} r={R} />
              <text x={spots.get(c.id).x} y={spots.get(c.id).y}>{c.id}</text>
              <title>{`${c.id}: ${c.message}`}</title>
            </g>
          ))}
          {state.commits.flatMap(c => (names[c.id] ?? []).map(n => {
            const { x, y } = spots.get(c.id);
            const { wide } = n;
            return (
              <g key={`${n.kind}-${n.name}`} className="git-name" data-kind={n.kind} data-moved={moved(n.name, n.kind)}>
                <rect x={x - wide / 2} y={y + R + 5 + n.row * LABEL} width={wide} height={LABEL - 4} rx="4" />
                <text x={x} y={y + R + 5 + n.row * LABEL + (LABEL - 4) / 2}>{n.name}</text>
              </g>
            );
          }))}
        </svg>
      </div>
      <p className="swe-say" aria-live="polite" data-bad={!!last?.error}>
        {last ? last.error ?? last.say : 'Each circle is a commit, and its arrow points to its parent. The names under them are branches. Before each command, say what will move.'}
      </p>
      <div className="swe-controls">
        <button onClick={() => (extra ? setExtra(extra.slice(0, -1)) : setRan(ran - 1))} disabled={!done.length}>Back</button>
        <button className="swe-main" onClick={() => setRan(ran + 1)} disabled={!next}>Run the next command</button>
        <button onClick={() => { setExtra(null); setRan(0); }} disabled={!done.length && !extra}>Start again</button>
        {editable && <form onSubmit={runTyped}><label>Your own <input value={typed} onChange={event => setTyped(event.target.value)} placeholder="git switch main" spellCheck={false} /></label><button>Run it</button></form>}
      </div>
    </div>
  );
}
