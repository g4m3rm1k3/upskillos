// UML diagrams in a lesson (```figure name: uml/<Export>). ClassDiagram draws the classes and lines
// it is given; pressing a line's button lights it up and reads it as a sentence.
//
//   classes: [{ name, col, row, stereotype?, fields?: [text], operations?: [text] }]
//   lines:   [{ from, to, kind, say, label?, many? }]   kind is a key of KINDS
//
// `from` is the class whose code names the other one, so an arrowhead or triangle is drawn at `to`,
// and a composition's diamond at `from`, the owner.
import { useState } from 'react';
import { KINDS, endShape, layout } from './umlModel.js';
import './swe.css';
import './uml.css';

export { SequenceDiagram } from './umlSequence.jsx';

const points = list => list.map(p => p.map(n => Math.round(n * 10) / 10).join(',')).join(' ');

function End({ shape, at, toward }) {
  const { kind, list } = endShape(shape, at, toward);
  if (!kind) return null;
  return kind === 'open' ? <polyline className="uml-open" points={points(list)} /> : <polygon className={`uml-${kind}`} points={points(list)} />;
}

export function ClassDiagram({ classes = [], lines = [] }) {
  const [picked, setPicked] = useState(null);
  const plan = layout(classes, lines);
  const line = picked == null ? null : lines[picked];
  const lit = name => !!line && (line.from === name || line.to === name);
  return (
    <div className="swe-fig">
      <div className="swe-scroll">
        <svg className="uml-classes" viewBox={`0 0 ${plan.width} ${plan.height}`} style={{ width: plan.width }} role="img"
          aria-label={`Class diagram. ${lines.map(l => l.say).join(' ')}`}>
          {plan.lines.map((l, i) => (
            <g key={i} className="uml-line" data-kind={l.kind} data-active={i === picked}>
              <line x1={l.a[0]} y1={l.a[1]} x2={l.b[0]} y2={l.b[1]} strokeDasharray={KINDS[l.kind].dashed ? '6 4' : undefined} />
              <End shape={KINDS[l.kind].from} at={l.a} toward={l.b} />
              <End shape={KINDS[l.kind].to} at={l.b} toward={l.a} />
              {l.label && <text x={(l.a[0] + l.b[0]) / 2 + 6} y={(l.a[1] + l.b[1]) / 2 + 4}>{l.label}</text>}
              {l.many && <text x={l.b[0] + 11} y={l.b[1] + (l.a[1] > l.b[1] ? 16 : -7)}>{l.many}</text>}
            </g>
          ))}
          {plan.boxes.map(b => (
            <g key={b.name} className="uml-box" data-active={lit(b.name)}>
              <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="3" />
              {b.stereotype && <text className="uml-kind" x={b.x + b.w / 2} y={b.y + 15} textAnchor="middle">«{b.stereotype}»</text>}
              <text className="uml-name" x={b.x + b.w / 2} y={b.y + (b.stereotype ? 31 : 18)} textAnchor="middle">{b.name}</text>
              {b.parts.map((part, i) => (
                <g key={i}>
                  <line x1={b.x} x2={b.x + b.w} y1={part.y} y2={part.y} />
                  {part.rows.map((row, j) => <text key={j} x={b.x + 8} y={part.y + 16 + j * 16}>{row}</text>)}
                </g>
              ))}
            </g>
          ))}
        </svg>
      </div>
      <div className="swe-controls">
        {lines.map((l, i) => <button key={i} aria-pressed={i === picked} onClick={() => setPicked(i === picked ? null : i)}>{l.from} {KINDS[l.kind].glyph} {l.to}</button>)}
      </div>
      <p className="swe-say" aria-live="polite">{line ? <><strong>{KINDS[line.kind].name}.</strong> {line.say}</> : 'Choose a line to read it as a sentence.'}</p>
    </div>
  );
}
