// Figures for the Software Engineering lessons (```figure name: swe/<Export>). One colour, one
// meaning: blue is data, orange the decision being made, red a failure, green a finished result.
import { Fragment, useId, useState } from 'react';
import { WORDS, encode, hex, kindOf, readSteps, runMachine, showChar } from './sweModel.js';
import './swe.css';

const NAMES = { 'utf-8': 'UTF-8', 'latin-1': 'Latin-1', number: 'two-byte numbers' };

// Text turned into bytes under one rule and read back under another.
export function Bytes({ text = 'héllo', written = 'utf-8', read = 'utf-8', readers = ['utf-8', 'latin-1'], editable = true }) {
  const id = useId();
  const [value, setValue] = useState(text);
  const [writer, setWriter] = useState(written);
  const [reader, setReader] = useState(read);
  const [taken, setTaken] = useState(0);
  const chars = encode(value, writer);
  const refused = chars.filter(c => !c.bytes);
  const bytes = chars.flatMap(c => c.bytes ?? []);
  const steps = readSteps(bytes, reader);
  const step = taken ? steps[taken - 1] : null;
  const done = taken >= steps.length;
  const failed = !!step?.bad;
  const change = set => event => { set(event.target.value); setTaken(0); };
  const active = i => step && i >= step.from && i < step.from + step.count;

  return (
    <div className="swe-fig">
      <div className="swe-controls">
        {editable && <label>Text <input value={value} maxLength={12} onChange={change(setValue)} spellCheck={false} /></label>}
        <label>Written as <select value={writer} onChange={change(setWriter)}>{['utf-8', 'latin-1'].map(name => <option key={name} value={name}>{NAMES[name]}</option>)}</select></label>
        <label>Read as <select value={reader} onChange={change(setReader)}>{readers.map(name => <option key={name} value={name}>{NAMES[name]}</option>)}</select></label>
      </div>
      {refused.length > 0 && <p role="alert" className="swe-bad">Latin-1 has no byte for {refused.map(c => c.char).join(' ')}.</p>}
      <div className="swe-scroll">
        <table className="swe-bytes" aria-describedby={`${id}-say`}>
          <tbody>
            <tr><th scope="row">Written</th>{chars.filter(c => c.bytes).map((c, i) => <td key={i} colSpan={c.bytes.length} className="swe-char">{showChar(c.char)}</td>)}</tr>
            <tr><th scope="row">In the file</th>{bytes.map((byte, i) => <td key={i} className="swe-byte" data-active={active(i)} data-bad={active(i) && failed}>{byte}<small>{hex(byte)}</small></td>)}</tr>
            <tr><th scope="row">Read back</th>
              {steps.slice(0, taken).map((s, i) => <td key={i} colSpan={s.count} className="swe-char" data-active={i === taken - 1} data-bad={s.bad} data-done={!s.bad}>{s.bad ? '✗' : [...s.shows].map(showChar).join('')}</td>)}
              {bytes.slice(step ? step.from + step.count : 0).map((_, i) => <td key={`rest-${i}`} className="swe-wait">?</td>)}
            </tr>
          </tbody>
        </table>
      </div>
      <p id={`${id}-say`} className="swe-say" aria-live="polite" data-bad={failed}>
        {step ? step.say : `The file holds ${bytes.length} ${bytes.length === 1 ? 'byte' : 'bytes'} and nothing that says how to read them.`}
        {done && !failed && steps.length > 0 && ` Finished: ${bytes.length} ${bytes.length === 1 ? 'byte' : 'bytes'}, ${reader === 'number' ? `${steps.length} ${steps.length === 1 ? 'number' : 'numbers'}` : `${steps.length} characters`}.`}
      </p>
      <div className="swe-controls">
        <button onClick={() => setTaken(taken - 1)} disabled={!taken}>Back</button>
        <button className="swe-main" onClick={() => setTaken(taken + 1)} disabled={done}>Read the next {reader === 'number' ? 'number' : 'character'}</button>
        <button onClick={() => setTaken(steps.length)} disabled={done}>Read them all</button>
      </div>
    </div>
  );
}

// A stream arriving in pieces, going through a state machine one character at a time.
export function StateMachine({ input = 'hello world', size = 4, machine = WORDS, counting = 'words', editable = true, forgetful = true }) {
  const [value, setValue] = useState(input);
  const [piece, setPiece] = useState(size);
  const [forget, setForget] = useState(false);
  const [at, setAt] = useState(0);
  const chars = [...value];
  const steps = runMachine(machine, value, piece, forget);
  const now = steps[Math.min(at, steps.length - 1)];
  const next = chars[now.at + 1];
  const last = at >= chars.length;
  const boundary = !last && now.at >= 0 && (now.at + 1) % piece === 0;
  const right = runMachine(machine, value, Math.max(1, chars.length)).at(-1).count;

  return (
    <div className="swe-fig">
      <div className="swe-controls">
        {editable && <label>Input <input value={value} maxLength={24} spellCheck={false} onChange={event => { setValue(event.target.value); setAt(0); }} /></label>}
        <label>Piece size <input type="range" min={1} max={Math.max(2, chars.length)} value={piece} onChange={event => { setPiece(Number(event.target.value)); setAt(0); }} /> <output>{piece}</output></label>
        {forgetful && <label><input type="checkbox" checked={forget} onChange={event => { setForget(event.target.checked); setAt(0); }} /> Forget the state between pieces</label>}
      </div>
      <div className="swe-stream" aria-label={`Input in pieces of ${piece}`}>
        {Array.from({ length: Math.ceil(chars.length / piece) }, (_, p) => (
          <span key={p} className="swe-piece">
            {chars.slice(p * piece, (p + 1) * piece).map((char, i) => { const k = p * piece + i; return <span key={i} data-taken={k <= now.at} data-active={k === now.at}>{showChar(char)}</span>; })}
          </span>
        ))}
      </div>
      <div className="swe-states">
        {machine.states.map(state => <span key={state} data-active={state === now.state}>{state}</span>)}
        <strong>{counting}: {now.count}</strong>
      </div>
      <table className="swe-rules">
        <thead><tr><th>In state</th><th>Next is</th><th>Move to</th><th>Count</th></tr></thead>
        <tbody>{machine.rules.map(([from, kind, to, count], i) => <tr key={i} data-active={i === now.rule}><td>{from}</td><td>{kind}</td><td>{to}</td><td>{count ? `+${count}` : '–'}</td></tr>)}</tbody>
      </table>
      <p className="swe-say" aria-live="polite" data-bad={now.reset || (last && now.count !== right)}>
        {now.at < 0 ? `Before any input, the machine is ${now.state}.`
          : <Fragment>{now.reset && 'A new piece, and the state was forgotten, so the machine starts over. '}{showChar(chars[now.at])} is {kindOf(machine, chars[now.at])}: {now.before === now.state ? 'stay' : 'move to'} {now.state}{machine.rules[now.rule][3] ? `, and count ${machine.rules[now.rule][3]}` : ''}.</Fragment>}
        {boundary && ` This piece is used up. ${forget ? 'Nothing is carried over.' : `Carried to the next piece: "${now.state}" and the count.`}`}
        {last && chars.length > 0 && (now.count === right ? ` The input is over: ${now.count} ${counting}.` : ` The input is over: ${now.count} ${counting}, but the right answer is ${right}.`)}
      </p>
      <div className="swe-controls">
        <button onClick={() => setAt(at - 1)} disabled={!at}>Back</button>
        <button className="swe-main" onClick={() => setAt(at + 1)} disabled={last}>{next == null ? 'Next' : `Feed ${showChar(next)}`}</button>
        <button onClick={() => setAt(chars.length)} disabled={last}>To the end</button>
        <button onClick={() => setAt(0)} disabled={!at}>Start again</button>
      </div>
    </div>
  );
}
