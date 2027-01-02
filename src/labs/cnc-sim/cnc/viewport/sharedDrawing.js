// What the lathe and mill views draw the same way. Points here are on the screen: { sx, sy }.
import { C, channelColor } from "../sim/palette.js";

function tracePath(ctx, points) {
  ctx.beginPath();
  points.forEach(({ sx, sy }, i) => (i === 0 ? ctx.moveTo(sx, sy) : ctx.lineTo(sx, sy)));
}

// An arrow from the origin for each axis: [name, tip, colour].
export function drawAxes(ctx, origin, axes) {
  axes.forEach(([name, tip, colour]) => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = 2;
    tracePath(ctx, [origin, tip]);
    ctx.stroke();
    const angle = Math.atan2(tip.sy - origin.sy, tip.sx - origin.sx);
    const barb = (spread) => ({
      sx: tip.sx - 8 * Math.cos(angle + spread),
      sy: tip.sy - 8 * Math.sin(angle + spread),
    });
    ctx.fillStyle = colour;
    tracePath(ctx, [tip, barb(-0.4), barb(0.4)]);
    ctx.closePath();
    ctx.fill();
    ctx.font = "bold 10px system-ui";
    ctx.fillText(name, tip.sx + 4, tip.sy - 3);
  });
  ctx.strokeStyle = C.green;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(origin.sx, origin.sy, 4, 0, Math.PI * 2);
  ctx.stroke();
}

// The moves of the open channel that have already run.
export function drawExecutedPath(ctx, path, { curPt, activeChannel }, toScreen) {
  if (curPt <= 0) return;
  const colour = channelColor(activeChannel);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2.5;
  ctx.shadowColor = colour;
  ctx.shadowBlur = 3;
  tracePath(ctx, path.filter((p) => p.channelId === activeChannel && p.bi < curPt).map(toScreen));
  ctx.stroke();
  ctx.shadowBlur = 0;
}

// The points of a shape that is not finished yet.
export function drawSketch(ctx, points) {
  ctx.strokeStyle = C.blue;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 3]);
  tracePath(ctx, points);
  ctx.stroke();
  ctx.setLineDash([]);
  points.forEach(({ sx, sy }) => {
    ctx.strokeStyle = C.blue;
    ctx.fillStyle = C.blue + "40";
    ctx.beginPath();
    ctx.arc(sx, sy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
}

// Where the next click will land, and its coordinates.
export function drawCrosshair(ctx, { sx, sy }, arm, label) {
  ctx.strokeStyle = C.blue;
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 3]);
  tracePath(ctx, [{ sx: sx - arm, sy }, { sx: sx + arm, sy }]);
  ctx.stroke();
  tracePath(ctx, [{ sx, sy: sy - arm }, { sx, sy: sy + arm }]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = C.blue;
  ctx.font = "9px monospace";
  ctx.fillText(label, sx + 10, sy - 5);
}
