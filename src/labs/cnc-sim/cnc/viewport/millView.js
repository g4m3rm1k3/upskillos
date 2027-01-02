// The mill's 2D views: the scene turned by the camera's two angles and flattened.
import { C, channelColor } from "../sim/palette.js";
import { drawAxes, drawCrosshair, drawExecutedPath, drawSketch } from "./sharedDrawing.js";

// Pixels per millimetre.
export const millScale = (cam, W, H) => (cam.zoom * Math.min(W, H)) / 280;

function drawGrid(ctx, { proj }) {
  ctx.strokeStyle = C.grid;
  ctx.lineWidth = 0.5;
  for (let i = -300; i <= 300; i += 25) {
    const a = proj(i, -300, 0),
      b = proj(i, 300, 0);
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.stroke();
    const c = proj(-300, i, 0),
      d = proj(300, i, 0);
    ctx.beginPath();
    ctx.moveTo(c.sx, c.sy);
    ctx.lineTo(d.sx, d.sy);
    ctx.stroke();
  }
}

function drawStock(ctx, { proj }, { stock }) {
  const sw = stock.width || 100,
    sh = stock.height || 80,
    sd = stock.depth || 40;
  const ox = stock.x || 0,
    oy = stock.y || 0,
    oz = stock.z || 0;
  const co = [
    [ox, oy, oz],
    [ox + sw, oy, oz],
    [ox + sw, oy + sh, oz],
    [ox, oy + sh, oz],
    [ox, oy, oz + sd],
    [ox + sw, oy, oz + sd],
    [ox + sw, oy + sh, oz + sd],
    [ox, oy + sh, oz + sd],
  ];
  const faces = [
    [0, 1, 5, 4, C.stockTop],
    [1, 2, 6, 5, C.stockS1],
    [3, 2, 6, 7, C.stockS1],
    [4, 5, 6, 7, C.stockS2],
    [0, 1, 2, 3, C.stockFront],
  ];
  faces.forEach(([a, b, c, d, f]) => {
    const ps = [a, b, c, d].map((i) => proj(...co[i]));
    ctx.fillStyle = f;
    ctx.strokeStyle = C.stockBd;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(ps[0].sx, ps[0].sy);
    ps.slice(1).forEach((p) => ctx.lineTo(p.sx, p.sy));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });
}

function drawFixtures(ctx, { proj }, { fixtures }) {
  fixtures.forEach((fx) => {
    // Support both new position array and legacy x/y/z fields
    const [fx_x, fx_y, fx_z] = fx.position ?? [
      fx.x ?? 0,
      fx.y ?? 0,
      fx.z ?? 0,
    ];
    const fc = [
      [fx_x, fx_y, fx_z],
      [fx_x + fx.w, fx_y, fx_z],
      [fx_x + fx.w, fx_y + fx.h, fx_z],
      [fx_x, fx_y + fx.h, fx_z],
      [fx_x, fx_y, fx_z + fx.d],
      [fx_x + fx.w, fx_y, fx_z + fx.d],
      [fx_x + fx.w, fx_y + fx.h, fx_z + fx.d],
      [fx_x, fx_y + fx.h, fx_z + fx.d],
    ];
    [
      [0, 1, 5, 4, C.fixTop],
      [4, 5, 6, 7, C.fixSide],
    ].forEach(([a, b, c, d, f]) => {
      const ps = [a, b, c, d].map((i) => proj(...fc[i]));
      ctx.fillStyle = f;
      ctx.strokeStyle = C.fixBd;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(ps[0].sx, ps[0].sy);
      ps.slice(1).forEach((p) => ctx.lineTo(p.sx, p.sy));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  });
}

// The moves, then a dot where the tool plunges and a ring where it starts to lift.
function drawToolpath(ctx, { proj }, { path: pts }) {
  let prev = pts[0];

  // ── Pass 1: draw all path lines ────────────────────────────────────
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    if (p.channelId !== prev.channelId) {
      prev = p;
      continue;
    }
    const pa = proj(prev.x, prev.y, prev.z),
      pb = proj(p.x, p.y, p.z);
    const pathColor = channelColor(p.channelId);

    // Classify: retract = G00 where Z increases and XY doesn't change
    const isRetract =
      p.m === "G00" &&
      p.z > prev.z &&
      Math.abs(p.x - prev.x) < 0.001 &&
      Math.abs(p.y - prev.y) < 0.001;
    // XY rapid (positioning move), no Z component
    const isXYRapid = p.m === "G00" && !isRetract;

    if (isRetract) {
      ctx.strokeStyle = C.amber + "99";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
    } else if (isXYRapid) {
      ctx.strokeStyle = C.rapid + "50";
      ctx.lineWidth = 0.8;
      ctx.setLineDash([4, 3]);
    } else if (p.m === "G02" || p.m === "G03") {
      ctx.strokeStyle = C.arc + "90";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([]);
    } else {
      // G01 feed
      ctx.strokeStyle = `${pathColor}cc`;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([]);
    }
    ctx.beginPath();
    ctx.moveTo(pa.sx, pa.sy);
    ctx.lineTo(pb.sx, pb.sy);
    ctx.stroke();
    prev = p;
  }
  ctx.setLineDash([]);

  // ── Pass 2: endpoint dots at drill / plunge positions ──────────────
  prev = pts[0];
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    // Drill endpoint: G01 moving downward in Z (plunge)
    if (p.m === "G01" && p.z < prev.z - 0.01) {
      const { sx, sy } = proj(p.x, p.y, p.z);
      ctx.fillStyle = C.feed;
      ctx.beginPath();
      ctx.arc(sx, sy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Retract start: G00 moving up from a plunge point
    if (
      p.m === "G00" &&
      p.z > prev.z + 0.01 &&
      Math.abs(p.x - prev.x) < 0.001 &&
      Math.abs(p.y - prev.y) < 0.001
    ) {
      const { sx, sy } = proj(prev.x, prev.y, prev.z);
      ctx.strokeStyle = C.amber;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    prev = p;
  }
}

// The sketch, on the XY plane.
function drawShapes(ctx, { proj }, { geoms, selGeom }) {
  geoms.forEach((g, gi) => {
    const sel = gi === selGeom;
    ctx.strokeStyle = sel ? C.blue : C.blue + "90";
    ctx.lineWidth = sel ? 2 : 1.2;
    ctx.fillStyle = sel ? C.blue + "15" : "transparent";
    if (g.type === "line" && g.pts?.length >= 2) {
      const a = proj(g.pts[0].x, g.pts[0].y, 0),
        b = proj(g.pts[1].x, g.pts[1].y, 0);
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
      g.pts.slice(2).forEach((pt) => {
        const np = proj(pt.x, pt.y, 0);
        ctx.lineTo(np.sx, np.sy);
      });
      ctx.stroke();
    } else if (g.type === "rect") {
      const ps = [
        proj(g.x, g.y, 0),
        proj(g.x + g.w, g.y, 0),
        proj(g.x + g.w, g.y + g.h, 0),
        proj(g.x, g.y + g.h, 0),
      ];
      ctx.beginPath();
      ctx.moveTo(ps[0].sx, ps[0].sy);
      ps.slice(1).forEach((p) => ctx.lineTo(p.sx, p.sy));
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
    } else if (g.type === "circle") {
      const c = proj(g.cx, g.cy, 0),
        e = proj(g.cx + g.r, g.cy, 0);
      const r2 = Math.sqrt((e.sx - c.sx) ** 2 + (e.sy - c.sy) ** 2);
      ctx.beginPath();
      ctx.arc(c.sx, c.sy, r2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fill();
    } else if (g.type === "arc") {
      const c = proj(g.cx, g.cy, 0),
        sp = proj(
          g.cx + g.r * Math.cos(g.a0),
          g.cy + g.r * Math.sin(g.a0),
          0,
        );
      const r2 = Math.sqrt((sp.sx - c.sx) ** 2 + (sp.sy - c.sy) ** 2);
      ctx.beginPath();
      ctx.arc(c.sx, c.sy, r2, g.a0, g.a1, g.ccw);
      ctx.stroke();
    }
  });
}

function drawCuttingTool(ctx, { sc, proj }, { tools, machine }) {
  const t = tools[machine.activeT];
  if (!t || t.cls === "lathe") return;
  const tp = proj(
    machine.pos.X,
    machine.pos.Y,
    machine.pos.Z,
  );
  const r = Math.max(2, (t.dia / 2) * sc);
  ctx.strokeStyle = C.amber;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(tp.sx, tp.sy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = C.amber + "15";
  ctx.fill();
  const sr = Math.max(1, (t.shank / 2) * sc);
  const ft = proj(
    machine.pos.X,
    machine.pos.Y,
    machine.pos.Z + (t.lc || 22),
  );
  ctx.strokeStyle = C.amber + "60";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(tp.sx - r, tp.sy);
  ctx.lineTo(ft.sx - sr, ft.sy);
  ctx.moveTo(tp.sx + r, tp.sy);
  ctx.lineTo(ft.sx + sr, ft.sy);
  ctx.stroke();
  if (t.type?.startsWith("Live")) {
    ctx.fillStyle = C.teal;
    ctx.font = "7px system-ui";
    ctx.fillText("LT", tp.sx - 5, tp.sy + 3);
  }
}

export function drawMillView(ctx, { W, H, cam }, scene) {
  const { layers, path, curPt, activeChannel, drawActive, drawPts, drawTool, snapIndicator } = scene;
  const sc = millScale(cam, W, H);
  const proj = (x, y, z) => {
    const { az, el, px, py } = cam;
    const rx = x * Math.cos(az) - y * Math.sin(az);
    const ry = x * Math.sin(az) + y * Math.cos(az);
    const rz = ry * Math.sin(el) + z * Math.cos(el);
    return { sx: W / 2 + (rx + px) * sc, sy: H / 2 - (rz + py) * sc };
  };
  const view = { proj, sc };

  if (layers.grid) drawGrid(ctx, view);
  if (layers.stock) {
    drawStock(ctx, view, scene);
    drawFixtures(ctx, view, scene);
  }
  drawAxes(ctx, proj(0, 0, 0), [
    ["X", proj(70, 0, 0), C.red],
    ["Y", proj(0, 70, 0), C.green],
    ["Z", proj(0, 0, 70), C.blue],
  ]);
  if (path.length > 1) {
    drawToolpath(ctx, view, scene);
    drawExecutedPath(ctx, path, { curPt, activeChannel }, (p) => proj(p.x, p.y, p.z));
  }
  drawShapes(ctx, view, scene);
  if (layers.tool) drawCuttingTool(ctx, view, scene);
  if (drawActive && drawPts.length > 0) drawSketch(ctx, drawPts.map((p) => proj(p.x, p.y, 0)));
  if (drawTool !== "select" && snapIndicator) {
    const { wx, wy } = snapIndicator;
    drawCrosshair(ctx, proj(wx, wy, 0), 14, `X${wx.toFixed(2)} Y${wy.toFixed(2)}`);
  }
}
