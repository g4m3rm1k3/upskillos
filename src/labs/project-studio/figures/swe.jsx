// Figures for the Software Engineering lessons (```figure name: swe/<Export>). One colour, one
// meaning: blue is data, orange the decision being made, red a failure, green a finished result.
import { Fragment, useId, useState } from 'react';
import { WORDS, asSigned, bitOp, digitsIn, encode, evalCondition, fromBytes, hex, kindOf, packUtf8, powersIn, quantify, readSteps, runMachine, showChar, truthRows } from './sweModel.js';
import { runNames } from './objectsModel.js';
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

const patternCount = n => 2 ** n;

// One byte as eight switches. Fewer switches show each one doubling the number of patterns.
export function Switches({ value = 104, count = 8, sizes = true }) {
  const [on, setOn] = useState(value);
  const [n, setN] = useState(count);
  const worths = Array.from({ length: n }, (_, i) => 2 ** (n - 1 - i));
  const parts = powersIn(on);
  const largest = patternCount(n) - 1;
  const resize = size => { setN(size); setOn(on % patternCount(size)); };
  return (
    <div className="swe-fig">
      {sizes && <div className="swe-controls"><label>Switches <input type="range" min={1} max={8} value={n} onChange={event => resize(Number(event.target.value))} /> <output>{n}</output></label></div>}
      <div className="swe-scroll">
        <table className="swe-bytes swe-switches">
          <tbody>
            <tr><th scope="row">Worth</th>{worths.map(w => <td key={w} className="swe-worth">{w}</td>)}</tr>
            <tr><th scope="row">Switch</th>{worths.map(w => { const isOn = Math.floor(on / w) % 2 === 1; return <td key={w} className="swe-switch"><button aria-pressed={isOn} aria-label={`Switch worth ${w}`} onClick={() => setOn(isOn ? on - w : on + w)}>{isOn ? 1 : 0}</button></td>; })}</tr>
          </tbody>
        </table>
      </div>
      <p className="swe-say" aria-live="polite">
        {parts.length === 0 ? 'Every switch is off: 0.' : parts.length === 1 ? `One switch is on: ${on}.` : `${parts.join(' + ')} = ${on}.`}
        {` ${n} ${n === 1 ? 'switch has' : 'switches have'} ${patternCount(n)} patterns, so ${n === 1 ? 'it counts' : 'they count'} from 0 to ${largest}.`}
      </p>
      <div className="swe-controls">
        <button className="swe-main" onClick={() => setOn(on + 1)} disabled={on >= largest}>Add 1</button>
        <button onClick={() => setOn(0)} disabled={!on}>All off</button>
        <button onClick={() => setOn(largest)} disabled={on === largest}>All on</button>
      </div>
    </div>
  );
}

// A counter with two places, each holding one digit of the base: where the worth of a place comes from.
export function PlaceValue({ base = 256, start = 254, bases = [10, 256] }) {
  const [b, setB] = useState(base);
  const [n, setN] = useState(start);
  const [carried, setCarried] = useState(false);
  const [high, low] = digitsIn(n, b, 2);
  const most = b * b - 1;
  const move = by => { setCarried(Math.floor((n + by) / b) > high && by === 1); setN(n + by); };
  const change = next => { setB(next); setN(next - 2); setCarried(false); };
  return (
    <div className="swe-fig">
      {bases.length > 1 && <div className="swe-controls"><label>Each place holds <select value={b} onChange={event => change(Number(event.target.value))}>{bases.map(k => <option key={k} value={k}>{k === 256 ? 'a byte, 0 to 255' : `a digit, 0 to ${k - 1}`}</option>)}</select></label></div>}
      <div className="swe-scroll">
        <table className="swe-bytes swe-places">
          <tbody>
            <tr><th scope="row">Each one is worth</th><td className="swe-worth">{b}</td><td className="swe-worth">1</td></tr>
            <tr><th scope="row">{b === 256 ? 'Byte' : 'Digit'}</th><td className="swe-byte" data-active={carried}>{high}</td><td className="swe-byte" data-active={carried}>{low}</td></tr>
          </tbody>
        </table>
      </div>
      <p className="swe-say" aria-live="polite">
        {carried && `The right place was full at ${b - 1}, so it went back to 0 and the left place went up by 1. That 1 stands for the ${b} values just counted. `}
        {`${high} × ${b} + ${low} = ${n}.`}
        {n === most && ` Both places are full. ${n} is the most they can hold.`}
      </p>
      <div className="swe-controls">
        <button className="swe-main" onClick={() => move(1)} disabled={n >= most}>Add 1</button>
        <button onClick={() => move(b)} disabled={n + b > most}>Add {b}</button>
        <button onClick={() => { setCarried(false); setN(most); }} disabled={n === most}>Fill both</button>
        <button onClick={() => { setCarried(false); setN(b - 2); }}>Start again</button>
      </div>
    </div>
  );
}

// UTF-8 packing one character, one decision at a time.
export function PackUtf8({ char = 'é', editable = true }) {
  const [text, setText] = useState(char);
  const [at, setAt] = useState(0);
  const now = [...text].at(-1) || char;
  const { code, size, room, needed, bytes } = packUtf8(now);
  const shown = showChar(now);
  const say = [
    `Unicode's number for ${shown} is ${code}.`,
    `In bits, ${code} is ${code.toString(2)}: ${needed} ${needed === 1 ? 'bit' : 'bits'}. ${size === 1 ? 'One byte has room for 7, so one byte is enough.' : `One byte has room for 7, which is too few. ${size} bytes have room for ${room}.`}`,
    size === 1 ? 'Fill the 7 places from the right, with zeros in front.' : `Cut the bits from the right into sixes, one group for each byte after the first. What is left goes in the first byte, with zeros in front.`,
    size === 1 ? `Put 0 in front, which says "a whole character". The byte is ${bytes[0].value}, the same as in ASCII.` : `Put the markers in front: ${bytes[0].marker} says "a character of ${size} bytes starts here", and 10 says "this continues it". The bytes are ${bytes.map(b => b.value).join(', ')}.`,
  ][at];
  return (
    <div className="swe-fig">
      {editable && <div className="swe-controls"><label>Character <input value={text} maxLength={4} spellCheck={false} onChange={event => { setText([...event.target.value].at(-1) ?? ''); setAt(0); }} /></label></div>}
      <div className="swe-scroll">
        <table className="swe-bytes swe-pack">
          <tbody>
            <tr><th scope="row">Number</th><td colSpan={size}>{code}</td></tr>
            <tr><th scope="row">In bits</th><td colSpan={size} className={at >= 1 ? 'swe-byte' : 'swe-wait'}>{at >= 1 ? code.toString(2) : '?'}</td></tr>
            <tr><th scope="row">Shared out</th>{bytes.map((b, i) => <td key={i} className={at >= 2 ? 'swe-byte' : 'swe-wait'}>{at >= 3 && <b className="swe-marker">{b.marker}</b>}{at >= 2 ? b.carried : '?'}</td>)}</tr>
            <tr><th scope="row">{size === 1 ? 'Byte' : 'Bytes'}</th>{bytes.map((b, i) => <td key={i} className="swe-char" data-done={at >= 3}>{at >= 3 ? b.value : '?'}</td>)}</tr>
          </tbody>
        </table>
      </div>
      <p className="swe-say" aria-live="polite" data-done={at === 3}>{say}</p>
      <div className="swe-controls">
        <button onClick={() => setAt(at - 1)} disabled={!at}>Back</button>
        <button className="swe-main" onClick={() => setAt(at + 1)} disabled={at === 3}>Next</button>
      </div>
    </div>
  );
}

// A truth table, filled in one row at a time. Conditions are written as in Python; with `own`, the
// learner can add one, and the last column is compared with the first.
export function TruthTable({ names = ['a', 'b'], columns = ['a and b', 'a or b'], compare = false, own = '' }) {
  const id = useId();
  const [shown, setShown] = useState(0);
  const [mine, setMine] = useState(own);
  const [typed, setTyped] = useState(own);
  const all = own && mine ? [...columns, mine] : columns;
  const rows = truthRows(names, all);
  const done = shown >= rows.length;
  let problem = '';
  if (typed !== mine) { try { evalCondition(typed, Object.fromEntries(names.map(n => [n, false]))); } catch (error) { problem = error.message; } }
  const now = shown ? rows[shown - 1] : null;
  const differ = rows.find(row => row.results[0] !== row.results.at(-1));
  const text = values => names.map((n, i) => `${n} is ${values[i] ? 'True' : 'False'}`).join(', ');
  const Cell = ({ value, hidden, active }) => hidden ? <td className="swe-wait">?</td> : <td className="swe-truth" data-true={value} data-active={active}>{value ? 'True' : 'False'}</td>;
  return (
    <div className="swe-fig">
      {own && <form className="swe-controls" onSubmit={event => { event.preventDefault(); if (!problem) { setMine(typed.trim()); setShown(0); } }}>
        <label>Your condition <input value={typed} size={26} spellCheck={false} onChange={event => setTyped(event.target.value)} aria-describedby={`${id}-problem`} /></label>
        <button disabled={!!problem || typed.trim() === mine}>Use it</button>
        {problem && <span id={`${id}-problem`} role="alert" className="swe-bad">{problem}</span>}
      </form>}
      <div className="swe-scroll">
        <table className="swe-bytes swe-truths">
          <thead><tr>{names.map(n => <th key={n} scope="col"><code>{n}</code></th>)}{all.map((c, i) => <th key={i} scope="col"><code>{c}</code></th>)}</tr></thead>
          <tbody>{rows.map((row, r) => <tr key={r}>
            {row.values.map((v, i) => <td key={i} className="swe-truth" data-true={v}>{v ? 'True' : 'False'}</td>)}
            {row.results.map((v, i) => <Cell key={`r${i}`} value={v} hidden={r >= shown} active={r === shown - 1} />)}
          </tr>)}</tbody>
        </table>
      </div>
      <p className="swe-say" aria-live="polite" data-done={done && compare && !differ} data-bad={done && compare && !!differ}>
        {!now ? `${names.length} propositions give ${rows.length} rows. Work out a row yourself, then show it.`
          : done && compare ? <><code>{all[0]}</code> and <code>{all.at(-1)}</code> {differ ? `are different conditions: they disagree when ${text(differ.values)}.` : 'agree in every row, so they mean the same.'}</>
            : <>When {text(now.values)}: {all.map((c, i) => <span key={i}>{i > 0 && ', '}<code>{c}</code> is {now.results[i] ? 'True' : 'False'}</span>)}.</>}
      </p>
      <div className="swe-controls">
        <button onClick={() => setShown(shown - 1)} disabled={!shown}>Back</button>
        <button className="swe-main" onClick={() => setShown(shown + 1)} disabled={done}>Show the next row</button>
        <button onClick={() => setShown(rows.length)} disabled={done}>Show them all</button>
      </div>
    </div>
  );
}

// A piece asking whether it may move: which squares `every` or `some` looks at, and where it stops.
export function PieceFits({ rows = 5, cols = 6, filled = [[3, 0], [4, 0], [4, 1], [4, 4], [4, 5]], piece = [[0, 1], [0, 2], [0, 3], [1, 2]], test = 'every', choose = true }) {
  const [cells, setCells] = useState(piece);
  const [rule, setRule] = useState(test);
  const [asked, setAsked] = useState(null);
  const has = (list, r, c) => list.some(([y, x]) => y === r && x === c);
  const ask = (name, dRow, dCol) => {
    const target = cells.map(([r, c]) => [r + dRow, c + dCol]);
    const answer = quantify(rule, target.map(([r, c]) => r >= 0 && r < rows && c >= 0 && c < cols && !has(filled, r, c)));
    setAsked({ name, target, ...answer });
    if (answer.result) setCells(target);
  };
  const again = () => { setCells(piece); setAsked(null); };
  const why = ([r, c]) => (r < 0 || r >= rows || c < 0 || c >= cols ? 'off the board' : has(filled, r, c) ? 'filled' : 'free');
  return (
    <div className="swe-fig">
      {choose && <div className="swe-controls"><label>Rule <select value={rule} onChange={event => { setRule(event.target.value); again(); }}><option value="every">every square is free</option><option value="some">some square is free</option></select></label></div>}
      <div className="swe-fits">
        <table className="swe-board" aria-label="Board"><tbody>{Array.from({ length: rows }, (_, r) => <tr key={r}>{Array.from({ length: cols }, (_, c) => <td key={c} data-piece={has(cells, r, c)} data-filled={has(filled, r, c)} aria-label={`row ${r}, column ${c}${has(cells, r, c) ? ', piece' : ''}${has(filled, r, c) ? ', filled' : ''}`} />)}</tr>)}</tbody></table>
        <table className="swe-rules"><thead><tr><th>Square it would cover</th><th>Free?</th></tr></thead>
          <tbody>{(asked?.target ?? cells).map((cell, i) => <tr key={i} data-active={asked && i === asked.looked - 1}><td>row {cell[0]}, column {cell[1]}</td><td>{!asked ? '?' : i >= asked.looked ? 'not looked at' : why(cell) === 'free' ? 'True' : `False, ${why(cell)}`}</td></tr>)}</tbody></table>
      </div>
      <p className="swe-say" aria-live="polite" data-bad={asked && !asked.result} data-done={asked?.result}>
        {!asked ? 'Ask to move the piece. Each square it would cover is tested in turn.'
          : `${asked.name}: “${rule} square is free” is ${asked.result ? 'True, so the piece moves' : 'False, so the piece stays'}. ${asked.looked < asked.target.length ? `It stopped after ${asked.looked} of ${asked.target.length}: one ${asked.result ? 'True' : 'False'} settles it.` : `It had to look at all ${asked.target.length}.`}`}
      </p>
      <div className="swe-controls">
        <button className="swe-main" onClick={() => ask('Left', 0, -1)}>Left</button>
        <button className="swe-main" onClick={() => ask('Right', 0, 1)}>Right</button>
        <button className="swe-main" onClick={() => ask('Down', 1, 0)}>Down</button>
        <button onClick={again}>Start again</button>
      </div>
    </div>
  );
}

// Two numbers as rows of bits, and what an operator makes of each column. Click a bit to change it.
export function BitOps({ a = 12, b = 10, op = '&', width = 4, ops = ['&', '|', '^'] }) {
  const [first, setFirst] = useState(a);
  const [second, setSecond] = useState(b);
  const [rule, setRule] = useState(op);
  const result = bitOp(first, rule, second);
  const places = Array.from({ length: width }, (_, i) => width - 1 - i);
  const bit = (n, p) => Math.floor(n / 2 ** p) % 2;
  const says = { '&': '1 where both have a 1', '|': '1 where at least one has a 1', '^': '1 where the two differ' };
  const Row = ({ name, value, set }) => (
    <tr><th scope="row">{name}</th>
      {places.map(p => { const on = bit(value, p) === 1; return <td key={p} className="swe-switch"><button aria-pressed={on} aria-label={`${name}, the bit worth ${2 ** p}`} onClick={() => set(on ? value - 2 ** p : value + 2 ** p)}>{on ? 1 : 0}</button></td>; })}
      <td className="swe-worth">{value}</td></tr>
  );
  return (
    <div className="swe-fig">
      <div className="swe-controls"><label>Operator <select value={rule} onChange={event => setRule(event.target.value)}>{ops.map(o => <option key={o} value={o}>{o}</option>)}</select></label><span>{says[rule]}</span></div>
      <div className="swe-scroll">
        <table className="swe-bytes swe-switches">
          <tbody>
            <tr><th scope="row">Worth</th>{places.map(p => <td key={p} className="swe-worth">{2 ** p}</td>)}<td className="swe-worth">number</td></tr>
            {Row({ name: 'x', value: first, set: setFirst })}
            {Row({ name: 'm', value: second, set: setSecond })}
            <tr><th scope="row">{`x ${rule} m`}</th>{places.map(p => <td key={p} className="swe-truth" data-true={bit(result, p) === 1} data-active={bit(result, p) !== bit(first, p)}>{bit(result, p)}</td>)}<td className="swe-worth">{result}</td></tr>
          </tbody>
        </table>
      </div>
      <p className="swe-say" aria-live="polite">{`${first} ${rule} ${second} = ${result}. `}{result === first ? 'Every bit of x came through unchanged.' : 'The outlined bits are the ones where the result is not the same as x.'}</p>
    </div>
  );
}

// Every pattern of a few bits round a wheel, with the number each stands for, unsigned or signed.
export function NumberWheel({ bits = 4, start = 13, signed = false, choose = true }) {
  const count = 2 ** bits;
  const [at, setAt] = useState(start % count);
  const [isSigned, setSigned] = useState(signed);
  const [crossed, setCrossed] = useState('');
  const read = n => (isSigned ? asSigned(n, bits) : n);
  const show = n => String(n).replace('-', '−');
  const move = by => {
    const next = (at + by + count) % count;
    setCrossed(read(next) - read(at) !== by ? `${show(read(at))} ${by > 0 ? '+' : '−'} 1 gave ${show(read(next))}: the wheel went over the edge of what ${bits} bits can hold.` : '');
    setAt(next);
  };
  const spot = (n, r) => { const angle = (n / count) * 2 * Math.PI; return { x: 170 + r * Math.sin(angle), y: 170 - r * Math.cos(angle) }; };
  const pattern = n => n.toString(2).padStart(bits, '0');
  return (
    <div className="swe-fig">
      {choose && <div className="swe-controls"><label>Read the pattern as <select value={isSigned ? 'signed' : 'unsigned'} onChange={event => { setSigned(event.target.value === 'signed'); setCrossed(''); }}><option value="unsigned">unsigned</option><option value="signed">signed</option></select></label></div>}
      <svg className="swe-wheel" viewBox="0 0 340 340" role="img" aria-label={`${count} patterns of ${bits} bits in a circle. Now at ${pattern(at)}, which is ${read(at)}`}>
        {Array.from({ length: count }, (_, n) => {
          const outer = spot(n, 140), inner = spot(n, 98);
          return <g key={n} data-now={n === at} data-negative={read(n) < 0}>
            <circle cx={outer.x} cy={outer.y} r="19" />
            <text x={outer.x} y={outer.y} className="swe-wheel-number">{show(read(n))}</text>
            <text x={inner.x} y={inner.y} className="swe-wheel-bits">{pattern(n)}</text>
          </g>;
        })}
        <text x="170" y="160" className="swe-wheel-now">{pattern(at)}</text>
        <text x="170" y="190" className="swe-wheel-now">{show(read(at))}</text>
      </svg>
      <p className="swe-say" aria-live="polite" data-bad={!!crossed}>{crossed || `The bits ${pattern(at)} read as ${isSigned ? 'a signed' : 'an unsigned'} number are ${show(read(at))}.`}</p>
      <div className="swe-controls">
        <button className="swe-main" onClick={() => move(1)}>Add 1</button>
        <button className="swe-main" onClick={() => move(-1)}>Take away 1</button>
      </div>
    </div>
  );
}

// The bytes of a file cut into numbers, under the three choices a file doesn't record.
export function ByteOrder({ bytes = [0x38, 0x01, 0x00, 0x01, 0xb4, 0x00, 0xfb, 0xff], size = 2, order = 'big', signed = false, sizes = [2, 4] }) {
  const [width, setWidth] = useState(size);
  const [end, setEnd] = useState(order);
  const [isSigned, setSigned] = useState(signed);
  const groups = Array.from({ length: Math.floor(bytes.length / width) }, (_, g) => bytes.slice(g * width, (g + 1) * width));
  const power = i => (end === 'big' ? width - 1 - i : i);
  const value = group => { const n = fromBytes(group, end); return isSigned ? asSigned(n, width * 8) : n; };
  const first = groups[0];
  const comma = n => n.toLocaleString('en-US').replace('-', '−');
  return (
    <div className="swe-fig">
      <div className="swe-controls">
        {sizes.length > 1 && <label>Bytes in a number <select value={width} onChange={event => setWidth(Number(event.target.value))}>{sizes.map(s => <option key={s} value={s}>{s}</option>)}</select></label>}
        <label>First byte is worth <select value={end} onChange={event => setEnd(event.target.value)}><option value="big">the most (big)</option><option value="little">the least (little)</option></select></label>
        <label>Read as <select value={isSigned ? 's' : 'u'} onChange={event => setSigned(event.target.value === 's')}><option value="u">unsigned</option><option value="s">signed</option></select></label>
      </div>
      <div className="swe-scroll">
        <table className="swe-bytes swe-order">
          <tbody>
            <tr><th scope="row">Byte in the file</th>{groups.map((g, k) => g.map((b, i) => <td key={`${k}-${i}`} data-kind={k % 2 ? 'later' : 'ascii'}>{b.toString(16).padStart(2, '0')}</td>))}</tr>
            <tr><th scope="row">Worth</th>{groups.map((g, k) => g.map((_, i) => <td key={`${k}-${i}`} className="swe-worth">{power(i) === 0 ? '× 1' : power(i) === 1 ? '× 256' : `× 256${'²³'[power(i) - 2]}`}</td>))}</tr>
            <tr><th scope="row">Number</th>{groups.map((g, k) => <td key={k} colSpan={width} className="swe-number">{comma(value(g))}</td>)}</tr>
          </tbody>
        </table>
      </div>
      <p className="swe-say" aria-live="polite">{`First number: ${first.map((b, i) => `${b} × ${comma(256 ** power(i))}`).join(' + ')} = ${comma(fromBytes(first, end))}${isSigned && value(first) < 0 ? `, and its top bit is set, so signed it is ${comma(value(first))}` : ''}.`}</p>
    </div>
  );
}

// Names, and the objects they refer to, after each line of a short program.
const SLOT = 24, NAME_W = 96, BOX_W = 104, COLUMN = 168, GAP = 14;
const written = v => (typeof v === 'string' && v !== 'None' ? `"${v}"` : String(v));
export function NamesObjects({ lines = ['a = [1, 2]', 'b = a', 'b.append(3)'], editable = true }) {
  const id = useId().replace(/[^\w-]/g, '');
  const [program, setProgram] = useState(lines.join('\n'));
  const [ran, setRan] = useState(0);
  const steps = runNames(program.split('\n').filter(line => line.trim()));
  const at = Math.min(ran, steps.length);
  const step = at ? steps[at - 1] : null;
  const shown = step?.error ? steps[at - 2] : step;
  // The picture is as tall as its tallest step, so the buttons under it stay put.
  const layout = picture => {
    const below = {};
    const boxes = new Map();
    picture?.objects.forEach(o => {
      const height = o.kind === 'value' ? SLOT : Math.max(1, o.slots.length) * SLOT;
      const y = below[o.depth] ?? 4;
      boxes.set(o.id, { x: NAME_W + 60 + o.depth * COLUMN, y, height });
      below[o.depth] = y + height + GAP;
    });
    return { boxes, height: Math.max(40, (picture?.names.length ?? 0) * 34, ...Object.values(below)) };
  };
  const { boxes } = layout(shown);
  const height = Math.max(...steps.map(s => layout(s.error ? null : s).height), 60);
  const width = Math.max(...steps.flatMap(s => (s.objects ?? []).map(o => NAME_W + 60 + o.depth * COLUMN + BOX_W)), 300) + 8;
  const arrow = (x1, y1, to) => { const box = boxes.get(to); const y2 = box.y + SLOT / 2; const bend = Math.max(24, Math.abs(box.x - x1) / 2); return `M${x1} ${y1} C${x1 + bend} ${y1} ${box.x - bend} ${y2} ${box.x - 3} ${y2}`; };
  return (
    <div className="swe-fig">
      <ol className="swe-program">
        {steps.map((s, i) => <li key={i} data-now={i === at - 1} data-done={i < at - 1}><code>{s.text}</code></li>)}
      </ol>
      <div className="swe-scroll">
        <svg className="swe-objects" viewBox={`0 0 ${width} ${height}`} style={{ width, maxWidth: '100%', minWidth: Math.min(width, 420) }} role="img" aria-label={shown ? shown.names.map(n => `${n.name} refers to object ${n.to}`).join('; ') : 'No names yet'}>
          <defs>
            <marker id={`${id}-tip`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L8 4 L0 8 z" /></marker>
          </defs>
          {shown?.names.map((n, i) => (
            <g key={n.name} data-moved={n.moved}>
              <rect x="2" y={4 + i * 34} width={NAME_W - 4} height={SLOT} rx="12" className="swe-name" />
              <text x={NAME_W / 2} y={4 + i * 34 + SLOT / 2}>{n.name}</text>
              <path className="swe-arrow" d={arrow(NAME_W, 4 + i * 34 + SLOT / 2, n.to)} markerEnd={`url(#${id}-tip)`} />
            </g>
          ))}
          {shown?.objects.map(o => {
            const box = boxes.get(o.id);
            return (
              <g key={o.id} data-changed={o.changed} data-lost={o.lost}>
                <rect x={box.x} y={box.y} width={BOX_W} height={box.height} rx="5" className="swe-object" />
                {o.kind === 'value' && <text x={box.x + BOX_W / 2} y={box.y + SLOT / 2}>{written(o.value)}</text>}
                {o.kind !== 'value' && !o.slots.length && <text x={box.x + BOX_W / 2} y={box.y + SLOT / 2} className="swe-slot">empty</text>}
                {o.slots?.map((slot, i) => {
                  const y = box.y + i * SLOT;
                  return (
                    <g key={slot.key}>
                      {i > 0 && <line x1={box.x} x2={box.x + BOX_W} y1={y} y2={y} className="swe-rule" />}
                      <text x={box.x + 8} y={y + SLOT / 2} className="swe-slot">{slot.key}</text>
                      {slot.to
                        ? <><circle cx={box.x + BOX_W - 16} cy={y + SLOT / 2} r="4" className="swe-dot" />{boxes.has(slot.to) && <path className="swe-arrow" d={arrow(box.x + BOX_W - 16, y + SLOT / 2, slot.to)} markerEnd={`url(#${id}-tip)`} />}</>
                        : <text x={box.x + BOX_W - 24} y={y + SLOT / 2}>{written(slot.value)}</text>}
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>
      <p className="swe-say" aria-live="polite" data-bad={!!step?.error}>
        {step ? step.error ?? step.say : 'Names on the left, objects on the right. Before each line, say what it will do to the picture.'}
        {shown && !step.error && shown.objects.some(o => o.lost) && ' The dashed object has no name left, so nothing can reach it and its memory is freed.'}
      </p>
      <div className="swe-controls">
        <button onClick={() => setRan(at - 1)} disabled={!at}>Back</button>
        <button className="swe-main" onClick={() => setRan(at + 1)} disabled={at >= steps.length}>Run the next line</button>
        <button onClick={() => setRan(0)} disabled={!at}>Start again</button>
      </div>
      {editable && (
        <details className="swe-change"><summary>Write your own lines</summary>
          <textarea aria-label="Program" rows={Math.max(4, lines.length + 1)} value={program} spellCheck={false} onChange={event => { setProgram(event.target.value); setRan(0); }} />
        </details>
      )}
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
