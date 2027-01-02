import { C } from "../sim/palette.js";

// The small picture of the stock under its dimensions.
export function drawStockPreview(cvs, stock) {
  cvs.width = cvs.parentElement?.clientWidth || 220;
  cvs.height = 76;
  const ctx = cvs.getContext("2d");
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, cvs.width, cvs.height);
  if (stock.shape === "cyl") {
    const R = (stock.diameter || 80) / 2,
      L = stock.length || 150;
    const sc = Math.min((cvs.width - 20) / L, (cvs.height - 20) / R);
    const ox = 10,
      cy = cvs.height / 2;
    ctx.fillStyle = C.stockS1;
    ctx.strokeStyle = C.stockBd;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.rect(ox, cy - R * sc, L * sc, R * sc * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(ox, cy, 3, R * sc, 0, 0, Math.PI * 2);
    ctx.fillStyle = C.stockFront;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(ox + L * sc, cy, 3, R * sc, 0, 0, Math.PI * 2);
    ctx.fillStyle = C.stockTop;
    ctx.fill();
    ctx.stroke();
    // Centreline
    ctx.strokeStyle = C.blue + "40";
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(ox, cy);
    ctx.lineTo(ox + L * sc, cy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = C.blue;
    ctx.font = "bold 8px system-ui";
    ctx.fillText(
      `Ø${stock.diameter || 80} × ${stock.length || 150}mm`,
      4,
      10,
    );
  } else {
    const W = stock.width || 100,
      H2 = stock.height || 80,
      D = stock.depth || 40;
    const sk = 0.35,
      sc =
        Math.min(
          (cvs.width - 30) / (W + D * sk),
          (cvs.height - 14) / (H2 + D * sk),
        ) * 0.85;
    const ox = 10,
      oy = cvs.height - 8;
    const p = (x, y, z) => ({
      x: ox + x * sc + z * sc * sk,
      y: oy - y * sc - z * sc * sk,
    });
    const A = p(0, 0, 0),
      B = p(W, 0, 0),
      Cp = p(W, H2, 0),
      Dp = p(0, H2, 0);
    const E = p(0, 0, D),
      F = p(W, 0, D),
      G = p(W, H2, D),
      Hp = p(0, H2, D);
    const fc = (pts, fill) => {
      ctx.fillStyle = fill;
      ctx.strokeStyle = C.stockBd;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      pts.slice(1).forEach((pt) => ctx.lineTo(pt.x, pt.y));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    fc([A, B, Cp, Dp], C.stockTop);
    fc([B, F, G, Cp], C.stockS1);
    fc([E, F, G, Hp], C.stockS2);
    ctx.fillStyle = C.blue;
    ctx.font = "bold 8px system-ui";
    ctx.fillText(`${W}×${H2}×${D}mm`, 4, 10);
  }
}
