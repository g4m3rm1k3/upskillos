// ArrangeBlocks.jsx
// The order and match blocks (arrange.js). Both work by dragging, and also without it: order
// has ↑ ↓ buttons, and match has click-a-meaning-then-click-a-term, so touch screens and the
// keyboard work too. Check marks each place right or wrong; once all are right the block shows
// its point. A solved block is remembered on this device.
import { useCallback, useMemo, useState } from 'react';
import MarkdownProse from '../../components/math/MarkdownProse.jsx';
import { moveItem, seededShuffle } from './arrange.js';

const KEY = 'project-studio-arrange-v1';
const INLINE = '[&_p]:m-0 [&_p]:text-[12.5px] [&_p]:leading-[1.5] [&_p]:font-sans [&_code]:text-[11.5px]';

function loadAll() {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; }
}

// { tries } once solved, or null.
function useSolved(id) {
  const [solved, setSolved] = useState(() => loadAll()[id] ?? null);
  const save = useCallback((next) => {
    setSolved(next);
    try {
      const all = loadAll();
      if (next) all[id] = next; else delete all[id];
      localStorage.setItem(KEY, JSON.stringify(all));
    } catch {}
  }, [id]);
  return [solved, save];
}

function Frame({ id, kind, label, title, children, C }) {
  const accent = C.blue ?? '#3b82f6';
  return (
    <div data-arrange={kind} data-block-id={id} style={{ margin: '12px 0', border: `1px solid ${accent}`, borderRadius: 8, overflow: 'hidden' }}>
      <div style={{ padding: '5px 10px', background: C.surface2, borderBottom: `1px solid ${C.border}` }}>
        <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: accent }}>{label}</span>
        <span style={{ fontSize: 12.5, fontWeight: 600, color: C.text, marginLeft: 8 }}>{title}</span>
      </div>
      <div style={{ padding: '8px 10px', color: C.text }}>{children}</div>
    </div>
  );
}

function Footer({ solved, tries, wrong, onCheck, onReset, canCheck, point, C, proseClass }) {
  const good = C.teal ?? '#14b8a6';
  const bad = C.red ?? '#ef4444';
  return (
    <>
      <div aria-live="polite" style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 8, fontSize: 12 }}>
        {!solved && (
          <button type="button" onClick={onCheck} disabled={!canCheck}
            style={{ fontSize: 11, fontWeight: 600, padding: '4px 12px', borderRadius: 5, border: 'none', background: C.blue ?? '#3b82f6', color: 'var(--app-on-accent)', cursor: canCheck ? 'pointer' : 'default', opacity: canCheck ? 1 : 0.5 }}>
            Check
          </button>
        )}
        {!solved && wrong > 0 && <span style={{ color: bad, fontWeight: 600 }}>{wrong} not in the right place yet. Move the red ones and check again.</span>}
        {solved && <span style={{ color: good, fontWeight: 600 }}>{solved.tries === 1 ? 'All right, first check.' : `All right, after ${solved.tries} checks.`}</span>}
        {(solved || tries > 0) && (
          <button type="button" onClick={onReset}
            style={{ fontSize: 11, padding: 0, border: 'none', background: 'none', color: C.hint, cursor: 'pointer', textDecoration: 'underline' }}>
            Start over
          </button>
        )}
      </div>
      {solved && point && (
        <div style={{ marginTop: 6, paddingTop: 6, borderTop: `1px dashed ${C.border}` }}>
          <MarkdownProse text={point} className={proseClass} />
        </div>
      )}
    </>
  );
}

const smallBtn = (C, disabled) => ({
  width: 22, height: 22, padding: 0, fontSize: 12, lineHeight: '20px', borderRadius: 4,
  border: `1px solid ${C.border}`, background: 'transparent', color: C.text,
  cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.35 : 1,
});

export function OrderBlock({ id, block, C, proseClass }) {
  const [solved, saveSolved] = useSolved(id);
  const start = useMemo(() => seededShuffle(block.items.length, block.title + block.items.join('|')), [block]);
  const [order, setOrder] = useState(() => (solved ? block.items.map((_, i) => i) : start));
  const [marks, setMarks] = useState(null); // after Check: true/false per position
  const [tries, setTries] = useState(0);
  const [dragFrom, setDragFrom] = useState(null);
  const good = C.teal ?? '#14b8a6';
  const bad = C.red ?? '#ef4444';

  const move = (from, to) => {
    if (solved || to < 0 || to >= order.length || from === to) return;
    setOrder(moveItem(order, from, to));
    setMarks(null);
  };
  const check = () => {
    const next = order.map((item, pos) => item === pos);
    const n = tries + 1;
    setTries(n);
    setMarks(next);
    if (next.every(Boolean)) saveSolved({ tries: n });
  };
  const reset = () => { saveSolved(null); setOrder(start); setMarks(null); setTries(0); };

  return (
    <Frame id={id} kind="order" label="Put in order" title={block.title} C={C}>
      <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 5 }}>
        {order.map((item, pos) => {
          const mark = solved ? true : marks?.[pos];
          const color = mark === true ? good : mark === false ? bad : C.border;
          return (
            <li key={item} data-item={item}
              draggable={!solved}
              onDragStart={(e) => { setDragFrom(pos); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(pos)); }}
              onDragOver={(e) => { if (dragFrom != null) e.preventDefault(); }}
              onDrop={(e) => { e.preventDefault(); if (dragFrom != null) move(dragFrom, pos); setDragFrom(null); }}
              onDragEnd={() => setDragFrom(null)}
              style={{
                display: 'flex', gap: 8, alignItems: 'center', padding: '5px 8px', borderRadius: 6,
                border: `1px solid ${color}`, background: dragFrom === pos ? C.surface2 : (C.surface ?? 'transparent'),
                cursor: solved ? 'default' : 'grab', opacity: dragFrom === pos ? 0.6 : 1,
              }}>
              <span aria-hidden style={{ width: 16, fontSize: 11, fontWeight: 700, color: mark == null ? C.hint : color }}>
                {mark === true ? '✓' : mark === false ? '✗' : `${pos + 1}.`}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}><MarkdownProse text={block.items[item]} className={INLINE} /></div>
              {!solved && (
                <span style={{ display: 'flex', gap: 3 }}>
                  <button type="button" aria-label={`Move up: ${block.items[item]}`} disabled={pos === 0} onClick={() => move(pos, pos - 1)} style={smallBtn(C, pos === 0)}>↑</button>
                  <button type="button" aria-label={`Move down: ${block.items[item]}`} disabled={pos === order.length - 1} onClick={() => move(pos, pos + 1)} style={smallBtn(C, pos === order.length - 1)}>↓</button>
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <Footer solved={solved} tries={tries} wrong={marks ? marks.filter((m) => !m).length : 0}
        onCheck={check} onReset={reset} canCheck point={block.point} C={C} proseClass={proseClass} />
    </Frame>
  );
}

export function MatchBlock({ id, block, C, proseClass }) {
  const [solved, saveSolved] = useSolved(id);
  const n = block.pairs.length;
  const poolOrder = useMemo(() => seededShuffle(n, block.title + block.pairs.map((p) => p.meaning).join('|')), [block, n]);
  // placed[term] = the meaning (index into pairs) dropped on that term, or null
  const [placed, setPlaced] = useState(() => (solved ? block.pairs.map((_, i) => i) : Array(n).fill(null)));
  const [marks, setMarks] = useState(null);
  const [tries, setTries] = useState(0);
  const [picked, setPicked] = useState(null); // a meaning chosen by click, waiting for a term
  const good = C.teal ?? '#14b8a6';
  const bad = C.red ?? '#ef4444';
  const accent = C.blue ?? '#3b82f6';

  const pool = poolOrder.filter((m) => !placed.includes(m));
  const place = (meaning, term) => {
    if (solved) return;
    const next = placed.map((m) => (m === meaning ? null : m)); // a meaning sits in one place
    next[term] = meaning;
    setPlaced(next); setPicked(null); setMarks(null);
  };
  const unplace = (term) => {
    if (solved) return;
    setPlaced(placed.map((m, t) => (t === term ? null : m))); setMarks(null);
  };
  const check = () => {
    const next = placed.map((m, t) => m === t);
    const k = tries + 1;
    setTries(k); setMarks(next);
    if (next.every(Boolean)) saveSolved({ tries: k });
  };
  const reset = () => { saveSolved(null); setPlaced(Array(n).fill(null)); setMarks(null); setTries(0); setPicked(null); };

  const chip = (meaning, extra = {}) => ({
    padding: '4px 8px', borderRadius: 6, fontSize: 12, textAlign: 'left', color: C.text,
    border: `1px solid ${picked === meaning ? accent : C.border}`,
    background: picked === meaning ? `color-mix(in srgb, ${accent} 15%, transparent)` : (C.surface ?? 'transparent'),
    cursor: solved ? 'default' : 'grab', ...extra,
  });

  return (
    <Frame id={id} kind="match" label="Match" title={block.title} C={C}>
      {!solved && (
        <div data-pool style={{ display: 'flex', flexWrap: 'wrap', gap: 5, minHeight: 30, padding: 5, marginBottom: 8, borderRadius: 6, border: `1px dashed ${C.border}` }}>
          {pool.length === 0 && <span style={{ fontSize: 11, color: C.hint, alignSelf: 'center' }}>All placed. Check, or click a placed one to take it back.</span>}
          {pool.map((m) => (
            <button key={m} type="button" data-meaning={m} draggable
              onDragStart={(e) => { e.dataTransfer.setData('text/plain', String(m)); setPicked(m); }}
              onClick={() => setPicked(picked === m ? null : m)}
              aria-pressed={picked === m}
              style={chip(m)}>
              <MarkdownProse text={block.pairs[m].meaning} className={INLINE} />
            </button>
          ))}
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        {block.pairs.map((pair, t) => {
          const m = placed[t];
          const mark = solved ? true : marks?.[t];
          const color = mark === true ? good : mark === false ? bad : C.border;
          return (
            <div key={t} data-term={t} style={{ display: 'grid', gridTemplateColumns: 'minmax(70px, 35%) 1fr', gap: 8, alignItems: 'center' }}>
              <div style={{ fontSize: 12.5, fontWeight: 600 }}><MarkdownProse text={pair.term} className={INLINE} /></div>
              <div
                data-slot={t}
                role="button"
                tabIndex={solved ? -1 : 0}
                aria-label={m == null ? `Place the chosen meaning on ${pair.term}` : `Take back the meaning on ${pair.term}`}
                onClick={() => { if (picked != null) place(picked, t); else if (m != null) unplace(t); }}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (picked != null) place(picked, t); else if (m != null) unplace(t); } }}
                onDragOver={(e) => { if (!solved) e.preventDefault(); }}
                onDrop={(e) => { e.preventDefault(); const v = Number(e.dataTransfer.getData('text/plain')); if (Number.isInteger(v)) place(v, t); }}
                style={{
                  minHeight: 30, padding: '4px 8px', borderRadius: 6, display: 'flex', alignItems: 'center', gap: 6,
                  border: `1px ${m == null ? 'dashed' : 'solid'} ${m == null && picked != null ? accent : color}`,
                  cursor: solved ? 'default' : 'pointer', fontSize: 12,
                }}>
                {mark != null && <span aria-hidden style={{ fontWeight: 700, color }}>{mark ? '✓' : '✗'}</span>}
                {m == null
                  ? <span style={{ color: C.hint, fontSize: 11 }}>{picked != null ? 'Click to place here' : 'Drop a meaning here'}</span>
                  : <MarkdownProse text={block.pairs[m].meaning} className={INLINE} />}
              </div>
            </div>
          );
        })}
      </div>
      <Footer solved={solved} tries={tries} wrong={marks ? marks.filter((x) => !x).length : 0}
        onCheck={check} onReset={reset} canCheck={placed.every((m) => m != null)} point={block.point} C={C} proseClass={proseClass} />
    </Frame>
  );
}
