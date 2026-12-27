// Drawing helpers the experiments share.

// ─────────────────────────────────────────────────────────────────
//  CANVAS DRAW HELPERS
// ─────────────────────────────────────────────────────────────────
export function drawGrid(ctx, W, H) {
  ctx.strokeStyle = "rgba(0,229,160,0.04)";
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,H); ctx.stroke(); }
  for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke(); }
}

export function drawDRO(ctx, W, rows) {
  const rowH = 20, pad = 14, boxW = 186, boxH = 14 + rows.length * rowH;
  ctx.fillStyle = "rgba(11,14,18,0.88)";
  ctx.fillRect(W - boxW - 4, 10, boxW, boxH);
  rows.forEach(([k, v], i) => {
    ctx.font = "11px 'JetBrains Mono',monospace";
    ctx.fillStyle = "#4a5a72"; ctx.textAlign = "left";
    ctx.fillText(k, W - boxW + pad - 4, 26 + i * rowH);
    ctx.fillStyle = "#00e5a0"; ctx.textAlign = "right";
    ctx.fillText(v, W - 12, 26 + i * rowH);
  });
  ctx.textAlign = "left";
}

export function arrowHead(ctx, x1, y1, x2, y2, color, size = 11) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - size * Math.cos(a - 0.4), y2 - size * Math.sin(a - 0.4));
  ctx.lineTo(x2 - size * Math.cos(a + 0.4), y2 - size * Math.sin(a + 0.4));
  ctx.closePath(); ctx.fill();
}
