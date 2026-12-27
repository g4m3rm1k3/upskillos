// Where a class diagram's boxes and lines go. Boxes sit on a grid of columns and rows; a line joins
// the facing sides of two boxes, and lines that share a side are spread along it, left to right.
export const KINDS = {
  implements: { name: 'Implements', glyph: '┄▷', dashed: true, from: null, to: 'hollow' },
  inherits: { name: 'Inherits', glyph: '─▷', dashed: false, from: null, to: 'hollow' },
  keeps: { name: 'Keeps', glyph: '─>', dashed: false, from: null, to: 'open' },
  owns: { name: 'Owns', glyph: '◆─>', dashed: false, from: 'filled', to: 'open' },
  uses: { name: 'Uses', glyph: '┄>', dashed: true, from: null, to: 'open' },
};

const GAP_X = 26, GAP_Y = 74, EDGE = 10, ROW = 16;

function sized(c) {
  const parts = [c.fields, c.operations].filter(rows => rows?.length);
  const head = c.stereotype ? 40 : 27;
  const letters = Math.max(c.name.length * 1.1, (c.stereotype?.length ?? 0) + 2, ...parts.flat().map(row => row.length));
  let y = head;
  const placed = parts.map(rows => { const at = y; y += rows.length * ROW + 8; return { y: at, rows }; });
  return { ...c, w: Math.round(letters * 6.7 + 18), h: y, parts: placed };
}

export function layout(classes, lines) {
  const boxes = classes.map(sized);
  const cols = [...new Set(boxes.map(b => b.col))].sort((a, b) => a - b);
  const wide = Math.max(0, ...boxes.map(b => b.w)) + GAP_X;
  const left = cols[0] ?? 0;
  const rows = [...new Set(boxes.map(b => b.row))].sort((a, b) => a - b);
  let y = EDGE;
  const top = new Map(rows.map(r => { const at = y; y += Math.max(...boxes.filter(b => b.row === r).map(b => b.h)) + GAP_Y; return [r, at]; }));
  for (const b of boxes) {
    b.x = EDGE + (b.col - left) * wide + (wide - GAP_X - b.w) / 2;
    b.y = top.get(b.row);
    b.parts = b.parts.map(p => ({ ...p, y: p.y + b.y }));
  }
  const find = name => { const b = boxes.find(box => box.name === name); if (!b) throw new Error(`No class called ${name} in this diagram`); return b; };
  // Every line's two ends, each on a side of its box.
  const ends = [];
  const drawn = lines.map((l, i) => {
    if (!KINDS[l.kind]) throw new Error(`No line called ${l.kind}`);
    const a = find(l.from), b = find(l.to);
    const sides = a.row === b.row ? (a.col < b.col ? ['right', 'left'] : ['left', 'right']) : (a.row > b.row ? ['top', 'bottom'] : ['bottom', 'top']);
    ends.push({ i, end: 'a', box: a, side: sides[0], other: b }, { i, end: 'b', box: b, side: sides[1], other: a });
    return { ...l };
  });
  for (const box of boxes) for (const side of ['top', 'bottom', 'left', 'right']) {
    const here = ends.filter(e => e.box === box && e.side === side).sort((p, q) => (p.other.x + p.other.w / 2) - (q.other.x + q.other.w / 2) || p.i - q.i);
    here.forEach((e, k) => {
      const share = (k + 1) / (here.length + 1);
      drawn[e.i][e.end] = side === 'top' || side === 'bottom'
        ? [box.x + box.w * share, side === 'top' ? box.y : box.y + box.h]
        : [side === 'left' ? box.x : box.x + box.w, box.y + box.h * share];
    });
  }
  return {
    boxes, lines: drawn,
    width: Math.ceil(Math.max(0, ...boxes.map(b => b.x + b.w)) + EDGE),
    height: Math.ceil(Math.max(0, ...boxes.map(b => b.y + b.h)) + EDGE),
  };
}

// The mark at one end of a line: a hollow triangle, an open arrowhead or a filled diamond.
export function endShape(shape, at, toward) {
  if (!shape) return { kind: null, list: [] };
  const angle = Math.atan2(toward[1] - at[1], toward[0] - at[0]);
  const go = (along, across) => [at[0] + Math.cos(angle) * along - Math.sin(angle) * across, at[1] + Math.sin(angle) * along + Math.cos(angle) * across];
  if (shape === 'hollow') return { kind: 'hollow', list: [at, go(14, 8), go(14, -8)] };
  if (shape === 'filled') return { kind: 'filled', list: [at, go(9, 6), go(18, 0), go(9, -6)] };
  return { kind: 'open', list: [go(11, 6), at, go(11, -6)] };
}
