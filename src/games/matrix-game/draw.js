// Drawing helpers for the lessons' canvas.
import { applyMat, cpt, cx, cy } from './maths.js'

// ─── Drawing helpers ──────────────────────────────────────────────────────
export function drawGrid(ctx) {
  for (let i = -5; i <= 5; i++) {
    const bold = i === 0;
    ctx.strokeStyle = bold ? "rgba(60,110,200,0.55)" : "rgba(30,60,110,0.28)";
    ctx.lineWidth = bold ? 1.4 : 0.5;
    ctx.beginPath();
    ctx.moveTo(cx(i), cy(-5));
    ctx.lineTo(cx(i), cy(5));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx(-5), cy(i));
    ctx.lineTo(cx(5), cy(i));
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(70,120,200,0.45)";
  ctx.font = "9px monospace";
  ctx.textAlign = "center";
  for (let i = -4; i <= 4; i++) {
    if (i === 0) continue;
    ctx.fillText(i, cx(i), cy(0) + 12);
    ctx.textAlign = "right";
    ctx.fillText(i, cx(0) - 5, cy(i) + 3);
    ctx.textAlign = "center";
  }
}

export function arrow(
  ctx,
  from,
  to,
  color,
  lw = 2.5,
  hs = 11,
  alpha = 1,
  dashed = false,
) {
  const [fx, fy] = cpt(from),
    [tx, ty] = cpt(to);
  const dx = tx - fx,
    dy = ty - fy,
    d = Math.sqrt(dx * dx + dy * dy);
  if (d < 2) return;
  const ux = dx / d,
    uy = dy / d;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = "round";
  if (dashed) ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(fx, fy);
  ctx.lineTo(tx - ux * hs * 0.7, ty - uy * hs * 0.7);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.lineTo(tx - ux * hs - uy * hs * 0.45, ty - uy * hs + ux * hs * 0.45);
  ctx.lineTo(tx - ux * hs + uy * hs * 0.45, ty - uy * hs - ux * hs * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function dot(ctx, pt, color, r = 7, glow = true) {
  const [px, py] = cpt(pt);
  ctx.save();
  if (glow) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 18;
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(px, py, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.restore();
}

export function canvasLabel(ctx, text, pt, color, ox = 10, oy = 0, size = 11) {
  const [px, py] = cpt(pt);
  ctx.save();
  ctx.font = `${size}px monospace`;
  const w = ctx.measureText(text).width;
  ctx.fillStyle = "rgba(2,6,16,0.88)";
  ctx.beginPath();
  ctx.roundRect(px + ox - 3, py + oy - size + 1, w + 7, size + 6, 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.textAlign = "left";
  ctx.fillText(text, px + ox, py + oy);
  ctx.restore();
}

export function poly(ctx, pts, fill, stroke, lw = 2) {
  if (pts.length < 2) return;
  const cp = pts.map((p) => cpt(p));
  ctx.beginPath();
  ctx.moveTo(cp[0][0], cp[0][1]);
  for (let i = 1; i < cp.length; i++) ctx.lineTo(cp[i][0], cp[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();
}

export function drawTransformedGrid(
  ctx,
  M,
  color = "rgba(120,80,220,0.22)",
  lw = 0.7,
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  for (let i = -5; i <= 5; i++) {
    const [fx, fy] = cpt(applyMat(M, [i, -5]));
    const [tx, ty] = cpt(applyMat(M, [i, 5]));
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    const [fx2, fy2] = cpt(applyMat(M, [-5, i]));
    const [tx2, ty2] = cpt(applyMat(M, [5, i]));
    ctx.beginPath();
    ctx.moveTo(fx2, fy2);
    ctx.lineTo(tx2, ty2);
    ctx.stroke();
  }
}
