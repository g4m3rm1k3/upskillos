// The lathe's 2D view: Z across, the radius up, mirrored below the centreline.
import { C, channelColor } from "../sim/palette.js";
import { drawAxes, drawCrosshair, drawExecutedPath, drawSketch } from "./sharedDrawing.js";

// Pixels per millimetre.
export const latheScale = (cam, W, H) => (cam.zoom * Math.min(W, H)) / 300;

// Lines every 25 mm, Z = 0 in bold and the centreline dashed.
function drawGrid(ctx, { W, H, sc, originX, originY, toS }) {
  ctx.strokeStyle = C.grid;
  ctx.lineWidth = 0.5;
  const zMin = Math.floor(-originX / sc / 25) * 25;
  const zMax = Math.ceil((W - originX) / sc / 25) * 25;
  const xMin = Math.floor(-originY / sc / 25) * 25;
  const xMax = Math.ceil((H - originY) / sc / 25) * 25;
  for (let z = zMin; z <= zMax; z += 25) {
    const s = toS(z, 0);
    ctx.beginPath();
    ctx.moveTo(s.sx, -originY);
    ctx.lineTo(s.sx, H + originY);
    ctx.stroke();
  }
  for (let x = xMin; x <= xMax; x += 25) {
    const sy = originY - x * sc;
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.lineTo(W, sy);
    ctx.stroke();
  }
  // Bold Z=0 line
  ctx.strokeStyle = C.axBd;
  ctx.lineWidth = 1;
  const z0 = toS(0, 0);
  ctx.beginPath();
  ctx.moveTo(z0.sx, -H);
  ctx.lineTo(z0.sx, 2 * H);
  ctx.stroke();
  // Centreline
  ctx.strokeStyle = C.axGrid;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([12, 6]);
  ctx.beginPath();
  ctx.moveTo(0, originY);
  ctx.lineTo(W, originY);
  ctx.stroke();
  ctx.setLineDash([]);
}

// The bar: solid above the centreline, its mirror image fainter below.
function drawStock(ctx, { toS }, { stock }) {
  const R = (stock.diameter || 80) / 2;
  const L = stock.length || 150;
  const sz = stock.z || 0,
    sx2 = stock.x || 0;
  const tl = toS(sz, sx2 + R),
    tr = toS(sz + L, sx2 + R);
  const bl = toS(sz, sx2),
    br = toS(sz + L, sx2);
  // Top half (solid stock)
  ctx.fillStyle = C.stockS1;
  ctx.strokeStyle = C.stockBd;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(bl.sx, bl.sy);
  ctx.lineTo(br.sx, br.sy);
  ctx.lineTo(tr.sx, tr.sy);
  ctx.lineTo(tl.sx, tl.sy);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Mirror (bottom half)
  const tlm = toS(sz, -(sx2 + R)),
    trm = toS(sz + L, -(sx2 + R));
  const blm = toS(sz, -sx2),
    brm = toS(sz + L, -sx2);
  ctx.fillStyle = C.stockS2;
  ctx.beginPath();
  ctx.moveTo(blm.sx, blm.sy);
  ctx.lineTo(brm.sx, brm.sy);
  ctx.lineTo(trm.sx, trm.sy);
  ctx.lineTo(tlm.sx, tlm.sy);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // End faces
  ctx.strokeStyle = C.stockTop;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tl.sx, tl.sy);
  ctx.lineTo(bl.sx, bl.sy);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(tr.sx, tr.sy);
  ctx.lineTo(br.sx, br.sy);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(tlm.sx, tlm.sy);
  ctx.lineTo(blm.sx, blm.sy);
  ctx.stroke();
  // Stock label
  ctx.fillStyle = C.blue;
  ctx.font = "bold 9px system-ui";
  ctx.fillText(
    `Ø${stock.diameter || 80} × ${stock.length || 150}mm`,
    tl.sx + 4,
    tl.sy - 4,
  );
}

// What has been cut away: the smallest radius reached at each Z.
function drawRemovedMaterial(ctx, { toS }, { stock, matRemoval }) {
  // Build removal profile: for each Z position, track minimum radius machined
  const profile = new Map();
  matRemoval.forEach(({ z, xr }) => {
    const zk = Math.round(z * 10) / 10;
    if (!profile.has(zk) || xr < profile.get(zk)) profile.set(zk, xr);
  });
  const zs = [...profile.keys()].sort((a, b) => a - b);
  // Shade removed material
  ctx.fillStyle = C.cutOverlay;
  ctx.strokeStyle = C.cutBorder;
  ctx.lineWidth = 1;
  // Draw removed area (between machined radius and original surface)
  const R = (stock.diameter || 80) / 2;
  ctx.beginPath();
  zs.forEach((z, i) => {
    const xr = profile.get(z);
    const p = toS(z, xr);
    if (i === 0) ctx.moveTo(p.sx, p.sy);
    else ctx.lineTo(p.sx, p.sy);
  });
  // Close along original surface
  const lastZ = zs[zs.length - 1],
    firstZ = zs[0];
  const se = toS(lastZ, R),
    sf = toS(firstZ, R);
  ctx.lineTo(se.sx, se.sy);
  ctx.lineTo(sf.sx, sf.sy);
  ctx.closePath();
  ctx.fill();
  // Draw machined profile line
  ctx.strokeStyle = C.rapid;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  zs.forEach((z, i) => {
    const p = toS(z, profile.get(z));
    i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy);
  });
  ctx.stroke();
  // Mirror
  ctx.strokeStyle = C.amber + "4d";
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 2]);
  ctx.beginPath();
  zs.forEach((z, i) => {
    const p = toS(z, -profile.get(z));
    i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy);
  });
  ctx.stroke();
  ctx.setLineDash([]);
}

// The program's moves; X is a diameter, so it is halved.
function drawToolpath(ctx, { toS }, { path }) {
  let prev = path[0];
  for (let i = 1; i < path.length; i++) {
    const p = path[i];
    if (p.channelId !== prev.channelId) {
      prev = p;
      continue;
    }
    const xrA = Math.abs(prev.y) / 2,
      xrB = Math.abs(p.y || 0) / 2; // lathe X is diameter → radius
    const pa = toS(prev.z, xrA),
      pb = toS(p.z || 0, xrB);
    const pathColor = channelColor(p.channelId);
    ctx.strokeStyle =
      p.m === "G00"
        ? C.rapid + "55"
        : p.m === "G02" || p.m === "G03"
          ? C.arc + "80"
          : `${pathColor}99`;
    ctx.lineWidth = p.m === "G00" ? 0.8 : 1.5;
    ctx.setLineDash(p.m === "G00" ? [4, 3] : []);
    ctx.beginPath();
    ctx.moveTo(pa.sx, pa.sy);
    ctx.lineTo(pb.sx, pb.sy);
    ctx.stroke();
    // Mirror
    const pam = toS(prev.z, -xrA),
      pbm = toS(p.z || 0, -xrB);
    ctx.strokeStyle =
      p.m === "G00" ? C.rapid + "25" : `${pathColor}55`;
    ctx.beginPath();
    ctx.moveTo(pam.sx, pam.sy);
    ctx.lineTo(pbm.sx, pbm.sy);
    ctx.stroke();
    prev = p;
  }
  ctx.setLineDash([]);
}

function drawShapes(ctx, { toS }, { geoms, selGeom }) {
  geoms.forEach((g, gi) => {
    const sel = gi === selGeom;
    ctx.strokeStyle = sel ? C.blue : C.blue + "90";
    ctx.lineWidth = sel ? 2 : 1.2;
    ctx.fillStyle = sel ? C.blue + "15" : "transparent";
    if (g.type === "line" && g.pts?.length >= 2) {
      const a = toS(g.pts[0].x, g.pts[0].y),
        b = toS(g.pts[1].x, g.pts[1].y);
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
    } else if (g.type === "arc") {
      const c = toS(g.cx, g.cy);
      const sp = toS(
        g.cx + g.r * Math.cos(g.a0),
        g.cy + g.r * Math.sin(g.a0),
      );
      const r2d = Math.sqrt((sp.sx - c.sx) ** 2 + (sp.sy - c.sy) ** 2);
      ctx.beginPath();
      ctx.arc(c.sx, c.sy, r2d, g.a0, g.a1, g.ccw);
      ctx.stroke();
    } else if (g.type === "circle") {
      const c = toS(g.cx, g.cy),
        ep = toS(g.cx + g.r, g.cy);
      const r2d = Math.sqrt((ep.sx - c.sx) ** 2 + (ep.sy - c.sy) ** 2);
      ctx.beginPath();
      ctx.arc(c.sx, c.sy, r2d, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fill();
    }
  });
}

function drawCuttingTool(ctx, { sc, toS, cam }, { tools, machine }) {
  const t = tools[machine.activeT];
  if (!t) return;
  const tp = toS(
    machine.pos.Z,
    Math.abs(machine.pos.X) / 2,
  );
  ctx.strokeStyle = C.amber;
  ctx.fillStyle = C.amber + "30";
  ctx.lineWidth = 2;
  if (t.type === "OD Turning" || t.type === "OD Profiling") {
    const isz = 8 * cam.zoom;
    ctx.beginPath();
    ctx.moveTo(tp.sx, tp.sy);
    ctx.lineTo(tp.sx + isz, tp.sy - isz);
    ctx.lineTo(tp.sx + isz * 2, tp.sy - isz);
    ctx.lineTo(tp.sx + isz * 2, tp.sy + isz * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = C.amber + "60";
    ctx.lineWidth = 1;
    ctx.strokeRect(
      tp.sx + isz * 2,
      tp.sy - isz,
      (t.hlen || 80) * sc,
      isz * 1.5,
    );
  } else if (t.type === "Grooving" || t.type === "Parting") {
    const w = Math.max(3, t.dia || 3) * sc * 0.5;
    ctx.fillRect(tp.sx - w / 2, tp.sy - 12, w, 12);
    ctx.strokeRect(tp.sx - w / 2, tp.sy - 12, w, 12);
    ctx.strokeStyle = C.amber + "60";
    ctx.strokeRect(tp.sx - 8, tp.sy - 40, 16, 28);
  } else if (t.type === "Facing") {
    ctx.beginPath();
    ctx.moveTo(tp.sx, tp.sy);
    ctx.lineTo(tp.sx + 12, tp.sy - 8);
    ctx.lineTo(tp.sx + 12, tp.sy - 20);
    ctx.lineTo(tp.sx, tp.sy - 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (t.type === "ID Boring") {
    ctx.beginPath();
    ctx.moveTo(tp.sx, tp.sy);
    ctx.lineTo(tp.sx - 10, tp.sy - 8);
    ctx.lineTo(tp.sx - 10, tp.sy - 20);
    ctx.lineTo(tp.sx, tp.sy - 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (t.type?.startsWith("Live")) {
    const r = Math.max(3, (t.dia / 2) * sc * 0.5);
    ctx.beginPath();
    ctx.arc(tp.sx, tp.sy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fill();
    ctx.fillStyle = C.amber;
    ctx.font = "7px system-ui";
    ctx.fillText("LT", tp.sx - 5, tp.sy + 3);
  } else {
    ctx.beginPath();
    ctx.arc(tp.sx, tp.sy, 6, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawLatheView(ctx, { W, H, cam }, scene) {
  const { layers, matRemoval, path, curPt, activeChannel, drawActive, drawPts, drawTool, snapIndicator } = scene;
  const sc = latheScale(cam, W, H);
  const originX = W / 2 + cam.px; // screen X for Z=0
  const originY = H * 0.5 + cam.py; // screen Y for X=0 (centreline)
  // xr = radius (positive = above CL)
  const toS = (z, xr) => ({ sx: originX + z * sc, sy: originY - xr * sc });
  const view = { W, H, cam, sc, originX, originY, toS };

  if (layers.grid) drawGrid(ctx, view);
  if (layers.stock) drawStock(ctx, view, scene);
  if (layers.removal && matRemoval.length > 0) drawRemovedMaterial(ctx, view, scene);
  drawAxes(ctx, toS(0, 0), [
    ["Z", toS(60, 0), C.red],
    ["X", toS(0, 40), C.green],
  ]);
  if (path.length > 1) {
    drawToolpath(ctx, view, scene);
    drawExecutedPath(ctx, path, { curPt, activeChannel }, (p) => toS(p.z || 0, Math.abs(p.y || 0) / 2));
  }
  drawShapes(ctx, view, scene);
  if (layers.tool) drawCuttingTool(ctx, view, scene);
  if (drawTool !== "select" && snapIndicator) {
    const { wx, wy } = snapIndicator;
    drawCrosshair(ctx, toS(wx, wy), 12, `Z${wx.toFixed(2)} X${(wy * 2).toFixed(2)}`);
  }
  if (drawActive && drawPts.length > 0) drawSketch(ctx, drawPts.map((p) => toS(p.x, p.y)));
}
