// The sums behind sheet.jsx. A graph is written as what each cell reads: { B1: ['A1'] }.
export const cellsOf = reads => [...new Set([...Object.keys(reads), ...Object.values(reads).flat()])];

export function nextOf(reads, direction) {
  return direction === 'reads'
    ? cell => reads[cell] ?? []
    : cell => Object.keys(reads).filter(other => reads[other].includes(cell));
}

const list = names => names.length ? names.join(', ') : 'nothing';

// Following arrows from one cell: a to-visit list and a found set, one visit per frame.
export function reachFrames(reads, start, direction = 'readers', from = 'end') {
  const next = nextOf(reads, direction);
  const found = [];
  const waiting = [start];
  const frames = [{ current: null, waiting: [start], found: [], note: `Start: only ${start} is waiting to be visited.` }];
  while (waiting.length) {
    const current = from === 'end' ? waiting.pop() : waiting.shift();
    const all = next(current);
    const fresh = all.filter(cell => !found.includes(cell));
    const known = all.filter(cell => found.includes(cell));
    found.push(...fresh);
    waiting.push(...fresh);
    const says = !all.length ? 'No arrow to follow.' : `New: ${list(fresh)}.${known.length ? ` Found before, so skipped: ${list(known)}.` : ''}`;
    frames.push({ current, waiting: [...waiting], found: [...found], note: `Visit ${current}. ${says}` });
  }
  frames[frames.length - 1].note += ' Nobody is waiting any more: done.';
  return frames;
}

// Kahn's algorithm for the cells in `set`, one placed cell per frame.
export function orderFrames(reads, set = cellsOf(reads)) {
  const count = Object.fromEntries(set.map(cell => [cell, (reads[cell] ?? []).filter(other => set.includes(other)).length]));
  const readers = nextOf(reads, 'readers');
  const ready = set.filter(cell => count[cell] === 0);
  const frames = [{ current: null, count: { ...count }, waiting: [...ready], found: [], note: `Count what each cell waits for. At 0, so ready: ${list(ready)}.` }];
  for (let i = 0; i < ready.length; i++) {
    const freed = [];
    for (const cell of readers(ready[i])) {
      if (!(cell in count)) continue;
      count[cell] -= 1;
      if (count[cell] === 0) { ready.push(cell); freed.push(cell); }
    }
    frames.push({ current: ready[i], count: { ...count }, waiting: ready.slice(i + 1), found: ready.slice(0, i + 1), note: `Place ${ready[i]}. Its readers wait for one fewer. Now at 0: ${list(freed)}.` });
  }
  const left = set.filter(cell => !ready.includes(cell));
  frames[frames.length - 1].note += left.length ? ` No cell is ready, but ${list(left)} never got to 0: a circle, or cells behind one.` : ' Every cell is placed: done.';
  return frames;
}
