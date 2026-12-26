// Figures about web pages (```figure name: web/<Export>): how a browser gets from CSS to sizes,
// places and colours. Each shows the sum beside the picture. The sums are in webModel.js.
import { useState } from 'react';
import { WEIGHTS, autoColumns, boxAcross, cascade, channels, contrast, flexLine, fluid, justify, luminance, toLight } from './webModel.js';
import './swe.css';
import './web.css';

const px = n => `${Math.round(n * 10) / 10}`;

function Slider({ name, value, set, min = 0, max, step = 1, unit = 'px' }) {
  return <label className="web-slider"><span>{name}</span><input type="range" min={min} max={max} step={step} value={value} onChange={event => set(Number(event.target.value))} /><output>{value}{unit}</output></label>;
}
function Choice({ name, value, set, options }) {
  return <label>{name} <select value={value} onChange={event => set(event.target.value)}>{options.map(o => <option key={o}>{o}</option>)}</select></label>;
}

// The four layers of a box, and what `width` counts.
export function Box({ width = 300, padding = 20, border = 2, margin = 16, sizing = 'content-box' }) {
  const [w, setW] = useState(width);
  const [p, setP] = useState(padding);
  const [b, setB] = useState(border);
  const [m, setM] = useState(margin);
  const [how, setHow] = useState(sizing);
  const { content, outside, edges } = boxAcross({ width: w, padding: p, border: b, sizing: how });
  return (
    <div className="swe-fig">
      <div className="swe-controls">
        <Choice name="box-sizing" value={how} set={setHow} options={['content-box', 'border-box']} />
        <Slider name="width" value={w} set={setW} min={40} max={320} step={4} />
        <Slider name="padding" value={p} set={setP} max={40} />
        <Slider name="border" value={b} set={setB} max={12} />
        <Slider name="margin" value={m} set={setM} max={40} />
      </div>
      <div className="swe-scroll">
        <div className="web-margin" style={{ padding: m }}><div className="web-padding" style={{ padding: p, borderWidth: b }}><div className="web-content" style={{ width: content }}>{px(content)}</div></div></div>
      </div>
      <p className="web-key"><i data-part="content" /> content <i data-part="padding" /> padding <i data-part="border" /> border <i data-part="margin" /> margin</p>
      <p className="swe-say" aria-live="polite">
        {how === 'content-box'
          ? <>width is the <b>content</b>: {w}. Outside it come 2 × ({p} + {b}) = {edges}. On screen: {w} + {edges} = <b>{outside}px</b>.</>
          : <>width is the <b>whole box</b>: {w}. Inside it, 2 × ({p} + {b}) = {edges} are taken. The content gets {w} − {edges} = <b>{px(content)}px</b>.{outside > w ? ` That can't be less than 0, so the box is ${outside}px wide after all.` : ''}</>}
        {` The margin adds ${m}px on each side, outside the box.`}
      </p>
    </div>
  );
}

// A line of flex items: who gets the space that's left, and who gives when there's too little.
export function Flex({ width = 480, gap = 8, items = [{ name: 'One', basis: 60 }, { name: 'Two', basis: 60, grow: 1 }, { name: 'Three', basis: 75 }], rule = 'flex-start', shrink = false }) {
  const [room, setRoom] = useState(width);
  const [spread, setSpread] = useState(rule);
  const [boxes, setBoxes] = useState(items);
  const change = (i, key, value) => setBoxes(boxes.map((box, k) => (k === i ? { ...box, [key]: value } : box)));
  const { free, sizes, used } = flexLine(boxes, room, gap);
  const total = boxes.reduce((sum, box) => sum + (box.grow ?? 0), 0);
  const { before, between, after } = justify(spread, room - used, boxes.length);
  let at = before;
  const max = Math.max(560, width);
  return (
    <div className="swe-fig">
      <div className="swe-controls">
        <Slider name="room in the row" value={room} set={setRoom} min={120} max={max} step={4} />
        <Choice name="justify-content" value={spread} set={setSpread} options={['flex-start', 'center', 'flex-end', 'space-between', 'space-around']} />
      </div>
      <div className="web-stage"><div className="web-row" style={{ width: `${room / max * 100}%` }}>
        {boxes.map((box, i) => { const left = at; at += sizes[i] + gap + between; return <span key={box.name} className="web-item" style={{ left: `${left / room * 100}%`, width: `${sizes[i] / room * 100}%` }}>{box.name}<small>{px(sizes[i])}</small></span>; })}
      </div></div>
      <table className="swe-rules web-numbers"><thead><tr><th>item</th><th>wants</th><th>flex-grow</th>{shrink && <th>flex-shrink</th>}<th>gets</th></tr></thead><tbody>
        {boxes.map((box, i) => <tr key={box.name}><td>{box.name}</td><td>{box.basis}</td>
          <td><input type="number" min="0" max="9" aria-label={`flex-grow of ${box.name}`} value={box.grow ?? 0} onChange={event => change(i, 'grow', Math.max(0, Number(event.target.value)))} /></td>
          {shrink && <td><input type="number" min="0" max="9" aria-label={`flex-shrink of ${box.name}`} value={box.shrink ?? 1} onChange={event => change(i, 'shrink', Math.max(0, Number(event.target.value)))} /></td>}
          <td>{px(sizes[i])}</td></tr>)}
      </tbody></table>
      <p className="swe-say" aria-live="polite" data-bad={used > room + 0.5}>
        {`${room} − ${boxes.reduce((s, b) => s + b.basis, 0)} wanted − ${gap * (boxes.length - 1)} in gaps = ${free}. `}
        {free > 0 && total > 0 && `Left over: ${free}, shared in ${total} part${total === 1 ? '' : 's'} of ${px(free / Math.max(1, total))} each. Nothing is left for justify-content.`}
        {free > 0 && total === 0 && `Nobody grows, so justify-content places the ${free}: ${px(before)} before, ${px(between)} between, ${px(after)} after.`}
        {free < 0 && (used > room + 0.5 ? `${-free} too little, and the items can't give that much: the row overflows by ${px(used - room)}.` : `${-free} too little. Each item gives a part of it, the wider ones more.`)}
        {free === 0 && 'It fits exactly.'}
      </p>
    </div>
  );
}

// repeat(auto-fit, minmax(…, 1fr)): how many columns fit, and how wide each becomes.
export function Grid({ width = 700, min = 256, gap = 24, items = 3, mode = 'auto-fit', max = 1200 }) {
  const [room, setRoom] = useState(width);
  const [least, setLeast] = useState(min);
  const [space, setSpace] = useState(gap);
  const [how, setHow] = useState(mode);
  const { fit, columns, needs, each } = autoColumns({ width: room, min: least, gap: space, items, mode: how });
  return (
    <div className="swe-fig">
      <div className="swe-controls">
        <Slider name="room" value={room} set={setRoom} min={200} max={max} step={4} />
        <Slider name="smallest column" value={least} set={setLeast} min={80} max={400} step={8} />
        <Slider name="gap" value={space} set={setSpace} max={48} step={4} />
        <Choice name="repeat" value={how} set={setHow} options={['auto-fit', 'auto-fill']} />
      </div>
      <div className="web-stage"><div className="web-grid" style={{ width: `${room / max * 100}%`, gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, columnGap: `${space / room * 100}%` }}>
        {Array.from({ length: Math.max(items, columns) }, (_, i) => <span key={i} className="web-cell" data-empty={i >= items}>{i < items ? i + 1 : 'empty'}</span>)}
      </div></div>
      <table className="swe-rules web-numbers"><thead><tr><th>columns</th><th>n × {least} + (n − 1) × {space}</th><th>fits in {room}?</th></tr></thead><tbody>
        {Array.from({ length: fit + 1 }, (_, i) => i + 1).map(n => <tr key={n} data-active={n === fit}><td>{n}</td><td>{needs(n)}</td><td>{needs(n) <= room ? 'yes' : n === 1 ? 'no, but there is always one' : 'no'}</td></tr>)}
      </tbody></table>
      <p className="swe-say" aria-live="polite">{`${fit} fit${fit === 1 ? 's' : ''}. `}{columns < fit ? `Only ${items} things are there, so auto-fit closes the empty columns. ` : ''}{`Each column: (${room} − ${space * (columns - 1)}) ÷ ${columns} = ${px(each)}px.`}</p>
    </div>
  );
}

// Two colours and the ratio between them, with every number on the way.
export function Contrast({ text = '#9aa5b1', background = '#ffffff' }) {
  const [ink, setInk] = useState(text);
  const [paper, setPaper] = useState(background);
  const ratio = contrast(ink, paper);
  const [bright, dark] = [luminance(ink), luminance(paper)].sort((a, b) => b - a);
  return (
    <div className="swe-fig">
      <div className="swe-controls">
        <label>Text <input type="color" value={ink} onChange={event => setInk(event.target.value)} /> <code>{ink}</code></label>
        <label>Background <input type="color" value={paper} onChange={event => setPaper(event.target.value)} /> <code>{paper}</code></label>
        <button onClick={() => { setInk(paper); setPaper(ink); }}>Swap them</button>
      </div>
      <div className="web-sample" style={{ color: ink, background: paper }}><strong>A heading in these colours</strong><span>Body text in these colours. Can you read it in a bright room?</span></div>
      <table className="swe-rules web-numbers"><thead><tr><th>text</th><th>0 to 255</th><th>light, 0 to 1</th><th>× weight</th></tr></thead><tbody>
        {channels(ink).map((part, i) => <tr key={i}><td>{['red', 'green', 'blue'][i]}</td><td>{part}</td><td>{toLight(part).toFixed(4)}</td><td>{(toLight(part) * WEIGHTS[i]).toFixed(4)}</td></tr>)}
        <tr data-active="true"><td>luminance</td><td /><td /><td>{luminance(ink).toFixed(4)}</td></tr>
      </tbody></table>
      <p className="swe-say" aria-live="polite" data-bad={ratio < 4.5} data-done={ratio >= 4.5}>{`(${bright.toFixed(4)} + 0.05) ÷ (${dark.toFixed(4)} + 0.05) = ${(Math.floor(ratio * 100) / 100).toFixed(2)} : 1. `}{ratio >= 4.5 ? 'Enough for body text (4.5) and headings.' : ratio >= 3 ? 'Enough for large headings (3), not for body text (4.5).' : 'Not enough for any text.'}</p>
    </div>
  );
}

// clamp(min, base + percent of the window, max), drawn over every window width.
export function Fluid({ min = 32, base = 24, percent = 2.5, max = 48, window: start = 640 }) {
  const [at, setAt] = useState(start);
  const [low, setLow] = useState(min);
  const [foot, setFoot] = useState(base);
  const [slope, setSlope] = useState(percent);
  const [high, setHigh] = useState(max);
  const rule = { min: low, base: foot, percent: slope, max: high };
  const { wanted, size } = fluid(rule, at);
  const x = w => 34 + w / 1400 * 356;
  const y = s => 150 - s / 80 * 140;
  const line = of => Array.from({ length: 71 }, (_, i) => i * 20).map((w, i) => `${i ? 'L' : 'M'}${x(w).toFixed(1)} ${y(Math.min(80, of(w))).toFixed(1)}`).join(' ');
  return (
    <div className="swe-fig">
      <div className="swe-controls">
        <Slider name="window" value={at} set={setAt} min={280} max={1400} step={20} />
        <Slider name="min" value={low} set={setLow} min={8} max={64} />
        <Slider name="start" value={foot} set={setFoot} max={64} />
        <Slider name="share" value={slope} set={setSlope} max={6} step={0.5} unit="vw" />
        <Slider name="max" value={high} set={setHigh} min={8} max={72} />
      </div>
      <svg className="web-plot" viewBox="0 0 400 176" role="img" aria-label={`In a window ${at} pixels wide the size is ${px(size)} pixels`}>
        <path className="web-axis" d="M34 6 V150 H394" />
        {[20, 40, 60].map(s => <g key={s}><path className="web-grid-line" d={`M34 ${y(s)} H394`} /><text x="28" y={y(s)} textAnchor="end">{s}</text></g>)}
        {[320, 640, 960, 1280].map(w => <text key={w} x={x(w)} y="162">{w}</text>)}
        <path className="web-wanted" d={line(w => fluid(rule, w).wanted)} />
        <path className="web-size" d={line(w => fluid(rule, w).size)} />
        <circle cx={x(at)} cy={y(size)} r="5" />
      </svg>
      <p className="swe-say" aria-live="polite">{`${foot} + ${slope}% of ${at} = ${px(wanted)}. `}{wanted < low ? (low > high ? '' : `Below the minimum, so ${low}px.`) : wanted > high ? `Above the maximum, so ${px(size)}px.` : `Between ${low} and ${high}, so it stays: ${px(size)}px.`}{low > high ? ` The minimum is above the maximum, and then the minimum wins: ${px(size)}px.` : ''}</p>
    </div>
  );
}

// Which rule wins for one element. The learner can add a selector of their own.
export function Cascade({ rules, elements, property = 'color' }) {
  const [which, setWhich] = useState(0);
  const [own, setOwn] = useState('');
  const all = own.trim() ? [...rules, { selector: own.trim(), value: 'yours', own: true }] : rules;
  const { path, label, inherited } = elements[which];
  const sorted = cascade(all, path);
  const [first, second] = sorted.filter(rule => rule.fits);
  const bad = own.trim() && !sorted.find(rule => rule.own).weight;
  const same = second && String(first.weight) === String(second.weight);
  const why = !first ? `No rule matches, so it takes the ${property} it inherits${inherited ? `: ${inherited}` : ''}.`
    : !second ? `${first.selector} is the only rule that matches.`
      : same ? `${first.selector} and ${second.selector} are equally specific, (${first.weight.join(', ')}). The later one wins.`
        : `(${first.weight.join(', ')}) beats (${second.weight.join(', ')}) in the ${['ids', 'classes', 'names'][first.weight.findIndex((n, i) => n !== second.weight[i])]} column, so where the rules stand doesn't matter.`;
  return (
    <div className="swe-fig">
      <div className="swe-controls">
        <span>Element</span>
        {elements.map((el, i) => <button key={el.label} aria-pressed={i === which} onClick={() => setWhich(i)}><code>{el.label}</code></button>)}
        <label>Your own selector, written last <input value={own} onChange={event => setOwn(event.target.value)} placeholder="p.note" spellCheck={false} /></label>
      </div>
      <table className="swe-rules web-numbers web-cascade"><thead><tr><th>rule</th><th>{property}</th><th>ids</th><th>classes</th><th>names</th><th>written</th><th /></tr></thead><tbody>
        {sorted.map(rule => <tr key={rule.order} data-active={rule === first} data-off={!rule.fits}><td><code>{rule.selector}</code></td><td>{rule.value}</td>{(rule.weight ?? ['–', '–', '–']).map((n, i) => <td key={i}>{n}</td>)}<td>{rule.order}</td><td>{rule === first ? 'wins' : rule.fits ? 'loses' : 'doesn\'t match'}</td></tr>)}
      </tbody></table>
      <p className="swe-say" aria-live="polite" data-bad={!!bad}><code>{label}</code> {bad ? '— this small table reads names, .classes, #ids and spaces between them.' : <>gets <b>{first ? first.value : 'an inherited value'}</b>. {why}</>}</p>
    </div>
  );
}
