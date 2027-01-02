import { C } from "../sim/palette.js";

// The side view of a tool under the tool form.
export function drawToolPreview(cvs, tool) {
  cvs.width = cvs.parentElement?.clientWidth || 240;
  cvs.height = 110;
  const ctx = cvs.getContext("2d");
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, cvs.width, cvs.height);
  const t = tool,
    W = cvs.width,
    H = cvs.height;
  const isLatheTool =
    [
      "OD Turning",
      "ID Boring",
      "Facing",
      "Grooving",
      "Parting",
      "Threading",
      "OD Profiling",
      "Knurling",
    ].includes(t.type) || t.cls === "lathe";
  ctx.strokeStyle = C.amber;
  ctx.lineWidth = 1.5;
  ctx.fillStyle = C.amber + "20";
  const cx = W / 2,
    bot = H - 10;
  if (isLatheTool) {
    if (t.type === "OD Turning" || t.type === "OD Profiling") {
      const s = 22;
      ctx.beginPath();
      ctx.moveTo(cx, bot);
      ctx.lineTo(cx + s, bot - s);
      ctx.lineTo(cx, bot - s * 1.8);
      ctx.lineTo(cx - s, bot - s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = C.amber + "50";
      ctx.lineWidth = 1;
      ctx.strokeRect(cx, bot - s * 1.8, 50, 28);
      ctx.fillStyle = C.amber;
      ctx.font = "8px system-ui";
      ctx.fillText(`CNMG ${t.iAngle || 80}° CR${t.cr}`, 4, 12);
    } else if (t.type === "Grooving" || t.type === "Parting") {
      const w = Math.max(12, (t.dia || 3) * 2.5);
      ctx.fillRect(cx - w / 2, bot - 16, w, 16);
      ctx.strokeRect(cx - w / 2, bot - 16, w, 16);
      ctx.strokeStyle = C.amber + "50";
      ctx.lineWidth = 1;
      ctx.strokeRect(cx - 10, bot - 44, 20, 30);
      ctx.fillStyle = C.amber;
      ctx.font = "8px system-ui";
      ctx.fillText(`Width ${t.dia || 3}mm`, 4, 12);
    } else if (t.type === "Threading") {
      ctx.beginPath();
      ctx.moveTo(cx - 10, bot);
      ctx.lineTo(cx, bot - 18);
      ctx.lineTo(cx + 10, bot);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (t.type === "Facing") {
      ctx.beginPath();
      ctx.moveTo(cx - 5, bot);
      ctx.lineTo(cx + 18, bot - 10);
      ctx.lineTo(cx + 18, bot - 26);
      ctx.lineTo(cx - 5, bot - 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (t.type === "ID Boring") {
      ctx.beginPath();
      ctx.moveTo(cx + 5, bot);
      ctx.lineTo(cx - 18, bot - 10);
      ctx.lineTo(cx - 18, bot - 26);
      ctx.lineTo(cx + 5, bot - 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(cx, bot - 20, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (t.type?.startsWith("Live")) {
      ctx.strokeStyle = C.teal;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, bot - 20, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = C.teal;
      ctx.font = "bold 8px system-ui";
      ctx.fillText("LIVE", cx - 10, bot - 16);
    }
  } else {
    // Mill profile
    const totalLen = (t.lt || 75) + (t.hlen || 50);
    const isReliefNeck = String(t.type || "").includes("Relief Neck");
    const neckLen = isReliefNeck
      ? Math.max(
          0,
          Math.min(t.neckLen || 0, Math.max(0, (t.lt || 75) - (t.lc || 22))),
        )
      : 0;
    const neckR = isReliefNeck
      ? Math.max(0.2, (t.neckDia || t.dia * 0.7 || 1) / 2)
      : null;
    const sc = Math.min(
      (H - 16) / totalLen,
      (W / 2 - 8) / ((t.hdia || 32) / 2),
    );
    const px = (d) => cx + d * sc,
      py = (z) => bot - z * sc;
    const r = t.dia / 2 || 5;
    ctx.beginPath();
    ctx.moveTo(px(-r), py(0));
    if (t.cr > 0) {
      ctx.lineTo(px(-(r - t.cr)), py(0));
      ctx.arc(px(-(r - t.cr)), py(t.cr), t.cr * sc, Math.PI / 2, Math.PI);
    }
    ctx.lineTo(px(-r), py(t.lc || 22));
    if (isReliefNeck && neckLen > 0 && neckR != null) {
      ctx.lineTo(px(-neckR), py((t.lc || 22) + neckLen));
    }
    ctx.lineTo(px(-(t.shank / 2 || 5)), py(t.lt || 75));
    const hr = (t.hdia || 32) / 2;
    ctx.lineTo(px(-hr), py(t.lt || 75));
    ctx.lineTo(px(-hr), py((t.lt || 75) + (t.hlen || 50)));
    ctx.lineTo(px(hr), py((t.lt || 75) + (t.hlen || 50)));
    ctx.lineTo(px(hr), py(t.lt || 75));
    ctx.lineTo(px(t.shank / 2 || 5), py(t.lt || 75));
    if (isReliefNeck && neckLen > 0 && neckR != null) {
      ctx.lineTo(px(neckR), py((t.lc || 22) + neckLen));
    }
    ctx.lineTo(px(r), py(t.lc || 22));
    if (t.cr > 0) {
      ctx.arc(px(r - t.cr), py(t.cr), t.cr * sc, 0, -Math.PI / 2, true);
    }
    ctx.lineTo(px(r), py(0));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = C.blue + "40";
    ctx.lineWidth = 0.5;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(cx, bot);
    ctx.lineTo(cx, bot - totalLen * sc - 5);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = C.txt3;
    ctx.font = "8px system-ui";
    ctx.fillText(`Ø${t.dia} TLO:${t.tlo} LC:${t.lc}`, 4, 10);
  }
}
