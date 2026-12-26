// Figures about React (```figure name: react/<Export>).
import { useState } from 'react';
import './swe.css';
import './react.css';

const size = node => (node.times ?? 1) + (node.children ?? []).reduce((sum, child) => sum + size(child), 0);
const find = (node, name) => node.name === name ? node : (node.children ?? []).map(child => find(child, name)).find(Boolean);

function Part({ node, owner, called = false }) {
  const now = called || node.name === owner;
  return (
    <div className="react-part" data-state={node.name === owner ? 'owner' : now ? 'called' : 'still'}>
      <span><b>{node.name}</b>{node.times > 1 && ` × ${node.times.toLocaleString('en-US')}`}</span>
      {node.children && <div className="react-inside">{node.children.map(child => <Part key={child.name} node={child} owner={owner} called={now} />)}</div>}
    </div>
  );
}

// A page's components as boxes inside boxes. Pick which one keeps a piece of state, change the
// state, and see which parts are described again: the owner and everything inside it.
export function Rerender({ tree, owners, state = 'the draft', event = 'Type a letter' }) {
  const [owner, setOwner] = useState(owners[0]);
  const [times, setTimes] = useState(0);
  const each = size(find(tree, owner));
  const many = n => `${n.toLocaleString('en-US')} ${n === 1 ? 'part' : 'parts'}`;
  return (
    <div className="swe-fig">
      <div className="swe-controls">
        <label>{state} is kept in <select value={owner} onChange={change => { setOwner(change.target.value); setTimes(0); }}>{owners.map(name => <option key={name}>{name}</option>)}</select></label>
        <button type="button" className="swe-main" onClick={() => setTimes(times + 1)}>{event}</button>
        <button type="button" onClick={() => setTimes(0)} disabled={times === 0}>Start again</button>
      </div>
      <Part node={tree} owner={times ? owner : null} />
      <p className="react-key"><span><i data-state="owner" />its state changed</span><span><i data-state="called" />inside it, so described again</span><span><i data-state="still" />left alone</span></p>
      <p className="swe-say" aria-live="polite">{times === 0
        ? `${state[0].toUpperCase()}${state.slice(1)} is kept in ${owner}. Nothing has changed yet.`
        : `Change ${times}: ${owner} is described again, with everything inside it: ${many(each)}. In all so far: ${many(each * times)}.`}</p>
    </div>
  );
}
