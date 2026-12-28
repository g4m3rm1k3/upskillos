// A UML sequence diagram (```figure name: uml/SequenceDiagram), one message at a time.
//
//   who:      [name]                               the lifelines, from left to right
//   messages: [{ from, to, kind, text, say }]      kind is a key of MESSAGES; from === to is a loop
import { useState } from 'react';
import { endShape } from './umlModel.js';
import { MESSAGES, sequenceLayout } from './umlSequenceModel.js';
import './swe.css';
import './uml.css';

export function SequenceDiagram({ who = [], messages = [] }) {
  const [shown, setShown] = useState(0);
  const plan = sequenceLayout(who, messages);
  const now = messages[shown - 1];
  return (
    <div className="swe-fig">
      <div className="swe-scroll">
        <svg className="uml-classes uml-sequence" viewBox={`0 0 ${plan.width} ${plan.height}`} style={{ width: plan.width }} role="img"
          aria-label={`Sequence diagram. ${messages.map(m => m.say).join(' ')}`}>
          {plan.boxes.map(b => (
            <g key={b.name} className="uml-box" data-active={!!now && (now.from === b.name || now.to === b.name)}>
              <line className="uml-life" x1={b.x} x2={b.x} y1={plan.top + plan.head} y2={plan.height} />
              <rect x={b.x - b.w / 2} y={plan.top} width={b.w} height={plan.head} rx="3" />
              <text className="uml-name" x={b.x} y={plan.top + 19} textAnchor="middle">{b.name}</text>
            </g>
          ))}
          {plan.rows.slice(0, shown).map((m, i) => {
            const right = m.b >= m.a, end = m.self ? [m.a, m.y + 10] : [m.b, m.y];
            return (
              <g key={i} className="uml-line" data-kind={m.kind} data-active={i === shown - 1}>
                {m.self
                  ? <polyline points={`${m.a},${m.y - 6} ${m.a + plan.loop},${m.y - 6} ${m.a + plan.loop},${m.y + 10} ${m.a},${m.y + 10}`} />
                  : <line x1={m.a} x2={m.b} y1={m.y} y2={m.y} strokeDasharray={MESSAGES[m.kind].dashed ? '6 4' : undefined} />}
                <polyline className="uml-open" points={endShape('open', end, [end[0] + (m.self || !right ? 30 : -30), end[1]]).list.map(p => p.join(',')).join(' ')} />
                {m.self
                  ? <text x={m.a + plan.loop + 7} y={m.y + 6}>{m.text}</text>
                  : <text x={(m.a + m.b) / 2} y={m.y - 6} textAnchor="middle">{m.text}</text>}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="swe-controls">
        <button className="swe-main" disabled={shown === messages.length} onClick={() => setShown(shown + 1)}>Next message</button>
        <button disabled={shown === 0} onClick={() => setShown(shown - 1)}>Back</button>
        <button disabled={shown === messages.length} onClick={() => setShown(messages.length)}>Show all</button>
        <span>{shown} of {messages.length}</span>
      </div>
      <p className="swe-say" aria-live="polite" data-bad={now?.kind === 'error' || undefined}>{now ? <><strong>{MESSAGES[now.kind].name}.</strong> {now.say}</> : 'Time runs downwards. Press "Next message" for the first one.'}</p>
    </div>
  );
}
