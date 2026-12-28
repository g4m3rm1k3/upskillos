// Where a sequence diagram's lifelines and messages go. Time runs downwards, one row per message.
// A gap between two lifelines is as wide as the longest text that has to fit in it.
export const MESSAGES = {
  call: { name: 'Call', dashed: false },
  answer: { name: 'Answer', dashed: true },
  error: { name: 'Exception', dashed: true },
};

const LETTER = 6.9, PAD = 26, HEAD = 28, ROW = 34, EDGE = 8, LOOP = 26;

export function sequenceLayout(who, messages) {
  const at = name => { const i = who.indexOf(name); if (i < 0) throw new Error(`Nobody called ${name} in this diagram`); return i; };
  const boxes = who.map(name => ({ name, w: Math.round(name.length * 7.6 + 18) }));
  const gaps = who.slice(1).map((_, i) => (boxes[i].w + boxes[i + 1].w) / 2 + 14);
  const room = [...messages].map(m => {
    if (!MESSAGES[m.kind]) throw new Error(`No message called ${m.kind}`);
    const a = at(m.from), b = at(m.to);
    return { left: Math.min(a, b), over: Math.abs(a - b), need: m.text.length * LETTER + PAD };
  });
  // Short messages first, so that a long one across several gaps only widens them if it has to.
  for (const r of [...room].sort((p, q) => p.over - q.over)) {
    const span = r.over || 1, first = r.over ? r.left : Math.min(r.left, gaps.length - 1);
    const have = gaps.slice(first, first + span).reduce((sum, g) => sum + g, 0), need = r.over ? r.need : r.need + LOOP;
    if (r.over || r.left < gaps.length) for (let i = first; i < first + span; i++) gaps[i] += Math.max(0, need - have) / span;
  }
  let x = EDGE + boxes[0].w / 2;
  boxes.forEach((b, i) => { if (i) x += gaps[i - 1]; b.x = Math.round(x); });
  const rows = messages.map((m, i) => {
    const a = boxes[at(m.from)].x, b = boxes[at(m.to)].x;
    return { ...m, a, b, y: HEAD + EDGE + ROW * (i + 1), self: a === b };
  });
  const last = boxes.at(-1), tail = Math.max(0, ...rows.filter(r => r.self && r.a === last.x).map(r => LOOP + r.text.length * LETTER + PAD));
  return { boxes, rows, head: HEAD, loop: LOOP, top: EDGE, width: Math.ceil(last.x + Math.max(last.w / 2, tail) + EDGE), height: HEAD + EDGE + ROW * (messages.length + 1) };
}
