// Paths, captions and scaling of the simulation scenes.
import { finiteNumbers, getWorkspaceItemValue, toFiniteNumber } from "../workspace/values.js";

export function buildPolylinePath(xs, ys, width, height, padding = 28) {
  if (!Array.isArray(xs) || !Array.isArray(ys) || xs.length === 0 || ys.length === 0) return "";
  const points = xs
    .map((x, index) => [Number(x), Number(ys[index])])
    .filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
  if (!points.length) return "";

  const xMin = Math.min(...points.map(([x]) => x));
  const xMax = Math.max(...points.map(([x]) => x));
  const yMin = Math.min(...points.map(([, y]) => y));
  const yMax = Math.max(...points.map(([, y]) => y));
  const xSpan = Math.max(xMax - xMin, 1e-6);
  const ySpan = Math.max(yMax - yMin, 1e-6);

  return points
    .map(([x, y], index) => {
      const px = padding + ((x - xMin) / xSpan) * (width - padding * 2);
      const py = height - padding - ((y - yMin) / ySpan) * (height - padding * 2);
      return `${index === 0 ? "M" : "L"} ${px.toFixed(2)} ${py.toFixed(2)}`;
    })
    .join(" ");
}

// Projectile drawing in the coordinates of the WHOLE flight, so the ball moves across a fixed
// picture instead of the trail being stretched to fill the box at every step.
export function projectileSceneLayout(workspaceItems, width, height) {
  const num = (name, fallback) => toFiniteNumber(getWorkspaceItemValue(workspaceItems, name, fallback), fallback);
  const xs = finiteNumbers(getWorkspaceItemValue(workspaceItems, "x", []));
  const ys = finiteNumbers(getWorkspaceItemValue(workspaceItems, "y", []));
  const vx = num("vx", NaN);
  const vy = num("vy", NaN);
  const g = num("g", NaN);
  const hasModel = Number.isFinite(vx) && Number.isFinite(vy) && Number.isFinite(g) && g > 0;
  const flight = hasModel ? Math.max(num("flight", (2 * vy) / g), 0) : 0;
  const range = Math.max(hasModel ? vx * flight : 0, ...xs, 1e-6);
  const peak = Math.max(hasModel ? (vy * vy) / (2 * g) : 0, ...ys, 1e-6);
  const left = 34;
  const right = width - 24;
  const bottom = height - 34;
  const top = 90;
  const toX = (value) => left + (value / range) * (right - left);
  const toY = (value) => bottom - (Math.max(value, 0) / peak) * (bottom - top);
  const toPath = (points) => points
    .map(([px, py], index) => `${index === 0 ? "M" : "L"} ${toX(px).toFixed(2)} ${toY(py).toFixed(2)}`)
    .join(" ");
  const arc = hasModel && flight > 0
    ? toPath(Array.from({ length: 61 }, (_, index) => {
      const t = (flight * index) / 60;
      return [vx * t, vy * t - 0.5 * g * t * t];
    }))
    : "";
  const trailPoints = xs.map((value, index) => [value, ys[index]]).filter(([, value]) => Number.isFinite(value));
  const trail = trailPoints.length > 1 ? toPath(trailPoints) : "";
  return {
    arc,
    trail,
    markerX: toX(num("px", 0)),
    markerY: toY(num("py", 0)),
    ground: { x1: 28, y1: bottom, x2: right, y2: bottom },
    axis: { x1: left, y1: height - 28, x2: left, y2: top - 10 },
  };
}

// Split a caption into lines that fit the scene width (scenes are drawn at a fixed size).
export function wrapSceneText(text, maxWidth, fontSize) {
  const maxChars = Math.max(8, Math.floor(maxWidth / (fontSize * 0.56)));
  const lines = [];
  let line = "";
  for (const word of String(text).split(/\s+/)) {
    if (line && (line + " " + word).length > maxChars) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function offsetPath(path, dx, dy) {
  if (!path) return "";
  return path.replace(/([ML])\s*([\d.-]+)\s*([\d.-]+)/g, (match, cmd, x, y) => (
    `${cmd} ${(Number(x) + dx).toFixed(2)} ${(Number(y) + dy).toFixed(2)}`
  ));
}

export const SIM_SCENE_WIDTH = 520;
export const SIM_SCENE_HEIGHT = 320;

export function buildSpringPolyline(x1, y1, x2, y2, turns = 7, amplitude = 12) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy) || 1;
  const nx = -dy / length;
  const ny = dx / length;
  const points = [];

  for (let index = 0; index <= turns + 1; index += 1) {
    const t = index / (turns + 1);
    const baseX = x1 + dx * t;
    const baseY = y1 + dy * t;
    let offset = 0;
    if (index !== 0 && index !== turns + 1) {
      offset = index % 2 === 0 ? amplitude : -amplitude;
    }
    points.push(`${(baseX + nx * offset).toFixed(2)},${(baseY + ny * offset).toFixed(2)}`);
  }

  return points.join(" ");
}
