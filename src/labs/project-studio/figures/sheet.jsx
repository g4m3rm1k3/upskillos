// Figures about a spreadsheet's inside (```figure name: sheet/<Export>). The steps are worked out
// in sheetModel.js.
import { useState } from 'react';
import { cellsOf, orderFrames, reachFrames } from './sheetModel.js';
import './swe.css';
import './sheet.css';

const W = 92; const H = 34; const GAP_X = 142; const GAP_Y = 74; const EDGE = 14;

// The cells as boxes and the arrows between them, from a cell to each cell that reads it.
function Arrows({ at, reads, state, badge, pick }) {
  const cells = cellsOf(reads);
  const width = Math.max(...cells.map(c => at[c][0])) * GAP_X + W + EDGE * 2;
  const height = Math.max(...cells.map(c => at[c][1])) * GAP_Y + H + EDGE * 2 + 8;
  const middle = c => [at[c][0] * GAP_X + W / 2 + EDGE, at[c][1] * GAP_Y + H / 2 + EDGE + 8];
  // Where the line between two middles leaves a box.
  const side = (from, to) => {
    const [x, y] = middle(from); const [u, v] = middle(to);
    const scale = Math.min((W / 2 + 4) / Math.abs(u - x || 0.001), (H / 2 + 4) / Math.abs(v - y || 0.001));
    return [x + (u - x) * scale, y + (v - y) * scale];
  };
  return (
    <svg className="sheet-graph" viewBox={`0 0 ${width} ${height}`} style={{ maxWidth: width }} role="group" aria-label="Cells, with an arrow from each cell to the cells that read it">
      {Object.entries(reads).flatMap(([cell, list]) => list.map(read => {
        // Two cells that read each other get two lines beside each other.
        const both = (reads[read] ?? []).includes(cell);
        const [x, y] = side(read, cell); const [u, v] = side(cell, read);
        const long = Math.hypot(u - x, v - y) || 1; const [dx, dy] = [(u - x) / long, (v - y) / long];
        const [ox, oy] = both ? [-dy * 7, dx * 7] : [0, 0];
        return <g key={`${read}-${cell}`} className="sheet-arrow" data-lit={state(read) !== 'far' && state(cell) !== 'far'}>
          <line x1={x + ox} y1={y + oy} x2={u + ox - dx * 6} y2={v + oy - dy * 6} />
          <path d={`M ${u + ox} ${v + oy} l ${-dx * 9 - dy * 4.5} ${-dy * 9 + dx * 4.5} l ${dy * 9} ${-dx * 9} z`} />
        </g>;
      }))}
      {cells.map(cell => {
        const [x, y] = middle(cell);
        const act = () => pick?.(cell);
        return <g key={cell} className="sheet-cell" data-state={state(cell)} role={pick ? 'button' : undefined} tabIndex={pick ? 0 : undefined} aria-label={`${cell}: ${state(cell)}`} onClick={act} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); act(); } }}>
          <rect x={x - W / 2} y={y - H / 2} width={W} height={H} rx="5" />
          <text x={x} y={y}>{cell}</text>
          {badge?.(cell) !== undefined && <><circle cx={x + W / 2} cy={y - H / 2} r="10" /><text className="sheet-badge" x={x + W / 2} y={y - H / 2}>{badge(cell)}</text></>}
        </g>;
      })}
    </svg>
  );
}

function Steps({ k, last, set }) {
  return <>
    <button type="button" onClick={() => set(0)} disabled={k === 0}>Start again</button>
    <button type="button" onClick={() => set(k - 1)} disabled={k === 0}>Back</button>
    <button type="button" onClick={() => set(k + 1)} disabled={k === last}>Next</button>
    <span className="sheet-count">{k} of {last}</span>
  </>;
}

const Key = ({ names }) => <p className="sheet-key">{names.map(([state, says]) => <span key={state}><i data-state={state} />{says}</span>)}</p>;
const show = names => names.length ? names.join(', ') : '(empty)';

// Following the arrows from one cell, with the to-visit list and the found set beside it.
export function Reach({ at, reads, start, direction: first = 'readers', from: end = 'end', choose = true }) {
  const [cell, setCell] = useState(start);
  const [direction, setDirection] = useState(first);
  const [from, setFrom] = useState(end);
  const [k, setK] = useState(0);
  const frames = reachFrames(reads, cell, direction, from);
  const frame = frames[Math.min(k, frames.length - 1)];
  const change = set => value => { set(value); setK(0); };
  const state = c => (c === frame.current ? 'current' : frame.waiting.includes(c) ? 'waiting' : frame.found.includes(c) ? 'done' : c === cell ? 'done' : 'far');
  return (
    <div className="swe-fig">
      <div className="swe-controls">
        <Steps k={k} last={frames.length - 1} set={setK} />
        {choose && <label>follow <select value={direction} onChange={event => change(setDirection)(event.target.value)}><option value="readers">the arrows forwards</option><option value="reads">the arrows backwards</option></select></label>}
        {choose && <label>take the next one from <select value={from} onChange={event => change(setFrom)(event.target.value)}><option value="end">the end</option><option value="front">the front</option></select></label>}
      </div>
      <div className="swe-scroll"><Arrows at={at} reads={reads} state={state} pick={change(setCell)} /></div>
      <Key names={[['current', 'being visited'], ['waiting', 'waiting'], ['done', 'visited'], ['far', 'not found']]} />
      <table className="swe-rules"><tbody>
        <tr><th>toVisit</th><td>{show(frame.waiting)}</td></tr>
        <tr><th>found</th><td>{show(frame.found)}</td></tr>
      </tbody></table>
      <p className="swe-say" aria-live="polite">{frame.note}{choose && ' Click any cell to start there.'}</p>
    </div>
  );
}

// Kahn's algorithm: the number on each cell is how many cells it still waits for.
export function Order({ at, reads, cells }) {
  const [k, setK] = useState(0);
  const set = cells ?? cellsOf(reads);
  const frames = orderFrames(reads, set);
  const frame = frames[k];
  const state = c => (c === frame.current ? 'current' : frame.found.includes(c) ? 'done' : frame.waiting.includes(c) ? 'waiting' : 'far');
  return (
    <div className="swe-fig">
      <div className="swe-controls"><Steps k={k} last={frames.length - 1} set={setK} /></div>
      <div className="swe-scroll"><Arrows at={at} reads={reads} state={state} badge={c => frame.count[c]} /></div>
      <Key names={[['current', 'being placed'], ['waiting', 'ready'], ['done', 'placed'], ['far', 'still waits']]} />
      <table className="swe-rules"><tbody>
        <tr><th>ready, not placed yet</th><td>{show(frame.waiting)}</td></tr>
        <tr><th>order so far</th><td>{show(frame.found)}</td></tr>
      </tbody></table>
      <p className="swe-say" aria-live="polite">{frame.note}</p>
    </div>
  );
}
