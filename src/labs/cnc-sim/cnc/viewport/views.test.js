import { describe, expect, it } from "vitest";
import { drawLatheView, latheScale } from "./latheView.js";
import { drawMillView, millScale } from "./millView.js";

// Stands in for a 2D canvas context and keeps the calls made on it.
function recorder() {
  const calls = [];
  const ctx = new Proxy({}, {
    get: (values, name) => values[name] ?? ((...args) => calls.push([name, ...args])),
  });
  return { ctx, texts: () => calls.filter(([name]) => name === "fillText").map(([, text]) => text), calls };
}

const size = { W: 600, H: 300, cam: { az: 0, el: Math.PI / 2, px: 0, py: 0, zoom: 1 } };
const everything = {
  layers: { grid: true, stock: true, removal: true, tool: true },
  stock: { diameter: 50, length: 100, width: 100, height: 80, depth: 20 },
  fixtures: [{ position: [0, 0, 0], w: 10, h: 10, d: 10 }],
  tools: { 1: { type: "Live Drill", cls: "live", dia: 6, shank: 6 } },
  geoms: [{ type: "circle", cx: 0, cy: 0, r: 5 }],
  selGeom: 0,
  drawTool: "line",
  drawPts: [{ x: 1, y: 2 }],
  drawActive: true,
  snapIndicator: { wx: 10, wy: 20 },
  matRemoval: [{ z: 0, xr: 20 }, { z: 5, xr: 18 }],
  curPt: 2,
  activeChannel: 0,
  path: [
    { bi: 0, channelId: 0, m: "G00", x: 0, y: 0, z: 5 },
    { bi: 1, channelId: 0, m: "G01", x: 0, y: 0, z: -5 },
  ],
  machine: { activeT: 1, pos: { X: 0, Y: 0, Z: 0 } },
};

describe("the 2D views", () => {
  it("draws the whole lathe scene, with X shown as a diameter", () => {
    const { ctx, texts } = recorder();
    drawLatheView(ctx, size, everything);
    expect(texts()).toEqual(["Ø50 × 100mm", "Z", "X", "LT", "Z10.00 X40.00"]);
  });

  it("draws the whole mill scene", () => {
    const { ctx, texts } = recorder();
    drawMillView(ctx, size, everything);
    expect(texts()).toEqual(["X", "Y", "Z", "LT", "X10.00 Y20.00"]);
  });

  it("draws only the axes when every layer is off and there is no program", () => {
    for (const drawView of [drawLatheView, drawMillView]) {
      const { ctx, texts, calls } = recorder();
      drawView(ctx, size, { ...everything, layers: {}, path: [], geoms: [], drawActive: false, snapIndicator: null });
      expect(texts().sort().join("")).toMatch(/^X?Y?Z?$/);
      expect(calls.filter(([name]) => name === "arc")).toHaveLength(1);
    }
  });

  it("scales with the zoom and the shorter side", () => {
    expect(latheScale({ zoom: 2 }, 600, 300)).toBe(2);
    expect(millScale({ zoom: 2 }, 280, 900)).toBe(2);
  });
});
