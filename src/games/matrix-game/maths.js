// The canvas's coordinates, and the vector and matrix maths of the lessons.

// ─── Canvas constants ────────────────────────────────────────────────────
export const CW = 480,
  CH = 480;

export const CELL = 42;

const OX = CW / 2,
  OY = CH / 2;

export function cx(mx) {
  return OX + mx * CELL;
}

export function cy(my) {
  return OY - my * CELL;
}

export function cpt([x, y]) {
  return [cx(x), cy(y)];
}

export function applyMat([a, b, c, d], [x, y]) {
  return [a * x + b * y, c * x + d * y];
}

export function det([a, b, c, d]) {
  return a * d - b * c;
}

export function vmag([x, y]) {
  return Math.sqrt(x * x + y * y);
}

export function vnorm(v) {
  const m = vmag(v);
  return m < 1e-9 ? [0, 0] : [v[0] / m, v[1] / m];
}

export function vdot([ax, ay], [bx, by]) {
  return ax * bx + ay * by;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function lerpV([ax, ay], [bx, by], t) {
  return [lerp(ax, bx, t), lerp(ay, by, t)];
}

export function degToRad(d) {
  return (d * Math.PI) / 180;
}

export function fmt(n, d = 2) {
  return Number(n).toFixed(d);
}

function fmtSigned(n) {
  return (n >= 0 ? "+" : "") + fmt(n);
}
