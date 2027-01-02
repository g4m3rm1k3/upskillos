// Sketching in the 2D view: what each click adds, and where a click snaps to. Points are in machine
// millimetres: X and Y on a mill, Z and the radius on a lathe.

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const turn = (from, to) => (to - from < 0 ? to - from + Math.PI * 2 : to - from);

// The arc that starts at p1, passes p2 and ends at p3; null when they are on one line.
export function arcThrough(p1, p2, p3) {
  const d = 2 * (p1.x * (p2.y - p3.y) + p2.x * (p3.y - p1.y) + p3.x * (p1.y - p2.y));
  if (Math.abs(d) < 0.001) return null;
  // The centre is the one point equally far from all three (the circumcentre).
  const [s1, s2, s3] = [p1, p2, p3].map((p) => p.x ** 2 + p.y ** 2);
  const centre = {
    x: (s1 * (p2.y - p3.y) + s2 * (p3.y - p1.y) + s3 * (p1.y - p2.y)) / d,
    y: (s1 * (p3.x - p2.x) + s2 * (p1.x - p3.x) + s3 * (p2.x - p1.x)) / d,
  };
  const angle = (p) => Math.atan2(p.y - centre.y, p.x - centre.x);
  const a0 = angle(p1);
  const a1 = angle(p3);
  return {
    type: "arc",
    cx: centre.x,
    cy: centre.y,
    r: distance(p1, centre),
    a0,
    a1,
    ccw: turn(a0, angle(p2)) < turn(a0, a1),
  };
}

// The shape two clicks make.
const TWO_POINT_SHAPES = {
  line: (a, b) => ({ type: "line", pts: [a, b] }),
  rect: (a, b) => ({
    type: "rect",
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(b.x - a.x),
    h: Math.abs(b.y - a.y),
  }),
  circle: (centre, edge) => ({ type: "circle", cx: centre.x, cy: centre.y, r: distance(centre, edge) }),
};

// One more point for the tool in use: the points still waiting, and the shape when it is complete.
// A contour goes on until it is finished with a right-click.
export function addSketchPoint(tool, points, point) {
  const next = [...points, point];
  if (tool === "contour") return { points: next, shape: null };
  if (tool === "arc") return next.length < 3 ? { points: next, shape: null } : { points: [], shape: arcThrough(...next) };
  const shape = TWO_POINT_SHAPES[tool];
  if (!shape) return { points, shape: null };
  return points.length ? { points: [], shape: shape(points[0], point) } : { points: next, shape: null };
}

const GRID = 10;
const SNAP_PIXELS = 15;

function cornersOf(shape) {
  const corners = [...(shape.pts ?? [])];
  if (shape.cx != null) {
    corners.push({ x: shape.cx, y: shape.cy }, { x: shape.cx + shape.r, y: shape.cy }, { x: shape.cx - shape.r, y: shape.cy });
  }
  if (shape.x != null) {
    const { x, y, w, h } = shape;
    corners.push({ x, y }, { x: x + w, y }, { x, y: y + h }, { x: x + w, y: y + h });
  }
  return corners;
}

// The nearest point of an existing shape, else the grid. A point of the shape being drawn wins when it is
// within 15 pixels; `scale` is pixels per millimetre.
export function snapPoint({ x, y }, { grid, points }, { shapes, drawn, scale }) {
  const at = { x, y };
  let snapped = grid ? { x: Math.round(x / GRID) * GRID, y: Math.round(y / GRID) * GRID } : at;
  if (!points || !scale) return snapped;
  let nearest = SNAP_PIXELS;
  for (const corner of shapes.flatMap(cornersOf)) {
    const d = distance(at, corner);
    if (d < nearest) {
      nearest = d;
      snapped = { x: corner.x, y: corner.y };
    }
  }
  for (const p of drawn) if (distance(at, p) < SNAP_PIXELS / scale) snapped = { x: p.x, y: p.y };
  return snapped;
}
