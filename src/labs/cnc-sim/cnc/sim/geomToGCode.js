// Turns drawn geometry into a G-code program.

// ─── GEOM → G-CODE ─────────────────────────────────────────────────────────
export function geomToGCode(
  geoms,
  machCfg,
  toolDia = 10,
  depth = 2,
  feed = 200,
  rpm = 1500,
) {
  if (!geoms.length) return "";
  const lathing = machCfg.isLathe;
  const lines = [
    `(GENERATED ${new Date().toLocaleDateString()})`,
    lathing ? "G21 G90 G18 G40" : "G21 G90 G17 G40 G49 G80",
    "T1 M06",
    "G43 H1",
    `S${rpm} M03`,
    "M08",
    "",
  ];
  let bn = 10;
  const N = () => `N${(bn += 10)}`;
  geoms.forEach((g) => {
    if (lathing) {
      if (g.type === "line" && g.pts?.length >= 2) {
        const [p0, p1] = g.pts;
        lines.push(`${N()} G00 X${(p0.x * 2).toFixed(3)} Z${p0.y.toFixed(3)}`);
        lines.push(
          `${N()} G01 X${(p1.x * 2).toFixed(3)} Z${p1.y.toFixed(3)} F${feed}`,
        );
      } else if (g.type === "arc") {
        const sx = g.cx + g.r * Math.cos(g.a0),
          sy = g.cy + g.r * Math.sin(g.a0);
        const ex = g.cx + g.r * Math.cos(g.a1),
          ey = g.cy + g.r * Math.sin(g.a1);
        const I = g.cx - sx,
          K = g.cy - sy;
        const cmd = g.a1 > g.a0 ? "G02" : "G03";
        lines.push(`${N()} G00 X${(sx * 2).toFixed(3)} Z${sy.toFixed(3)}`);
        lines.push(
          `${N()} ${cmd} X${(ex * 2).toFixed(3)} Z${ey.toFixed(3)} I${I.toFixed(3)} K${K.toFixed(3)} F${feed}`,
        );
      } else if (g.type === "circle") {
        lines.push(`${N()} G00 X${(g.r * 2).toFixed(3)} Z2.`);
        lines.push(`${N()} G01 X0. Z0. F${feed} (FACING PASS)`);
        lines.push(`${N()} G00 Z2.`);
      }
    } else {
      lines.push(`${N()} G00 Z5.`);
      if (g.type === "rect") {
        lines.push(`${N()} G00 X${g.x.toFixed(3)} Y${g.y.toFixed(3)}`);
        lines.push(
          `${N()} G01 Z${(-depth).toFixed(3)} F${Math.round(feed * 0.3)}`,
        );
        lines.push(`${N()} G01 X${(g.x + g.w).toFixed(3)} F${feed}`);
        lines.push(`${N()} G01 Y${(g.y + g.h).toFixed(3)}`);
        lines.push(`${N()} G01 X${g.x.toFixed(3)}`);
        lines.push(`${N()} G01 Y${g.y.toFixed(3)}`);
        lines.push(`${N()} G00 Z5.`);
      } else if (g.type === "circle") {
        const r = g.r - toolDia / 2;
        if (r > 0) {
          lines.push(
            `${N()} G00 X${(g.cx + r).toFixed(3)} Y${g.cy.toFixed(3)}`,
          );
          lines.push(
            `${N()} G01 Z${(-depth).toFixed(3)} F${Math.round(feed * 0.3)}`,
          );
          lines.push(`${N()} G02 I${(-r).toFixed(3)} J0. F${feed}`);
          lines.push(`${N()} G00 Z5.`);
        }
      } else if (g.type === "line" && g.pts?.length >= 2) {
        lines.push(
          `${N()} G00 X${g.pts[0].x.toFixed(3)} Y${g.pts[0].y.toFixed(3)}`,
        );
        lines.push(
          `${N()} G01 Z${(-depth).toFixed(3)} F${Math.round(feed * 0.3)}`,
        );
        for (let i = 1; i < g.pts.length; i++)
          lines.push(
            `${N()} G01 X${g.pts[i].x.toFixed(3)} Y${g.pts[i].y.toFixed(3)} F${feed}`,
          );
        if (g.closed && g.pts.length > 2)
          lines.push(
            `${N()} G01 X${g.pts[0].x.toFixed(3)} Y${g.pts[0].y.toFixed(3)}`,
          );
        lines.push(`${N()} G00 Z5.`);
      } else if (g.type === "arc") {
        const sx = g.cx + g.r * Math.cos(g.a0),
          sy = g.cy + g.r * Math.sin(g.a0);
        const ex = g.cx + g.r * Math.cos(g.a1),
          ey = g.cy + g.r * Math.sin(g.a1);
        lines.push(`${N()} G00 X${sx.toFixed(3)} Y${sy.toFixed(3)}`);
        lines.push(
          `${N()} G01 Z${(-depth).toFixed(3)} F${Math.round(feed * 0.3)}`,
        );
        lines.push(
          `${N()} G02 X${ex.toFixed(3)} Y${ey.toFixed(3)} I${(g.cx - sx).toFixed(3)} J${(g.cy - sy).toFixed(3)} F${feed}`,
        );
        lines.push(`${N()} G00 Z5.`);
      }
    }
  });
  lines.push("", "M09", "M05", "M30");
  return lines.join("\n");
}
