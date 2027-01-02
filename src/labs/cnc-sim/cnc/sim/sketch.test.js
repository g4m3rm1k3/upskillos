import { describe, expect, it } from "vitest";
import { addSketchPoint, arcThrough, snapPoint } from "./sketch.js";

const p = (x, y) => ({ x, y });
// Clicks the points one after another, as a person would.
const sketch = (tool, ...clicks) => clicks.reduce((now, click) => addSketchPoint(tool, now.points, click), { points: [], shape: null });

describe("sketching", () => {
  it("waits for the second point of a line", () => {
    expect(sketch("line", p(0, 0))).toEqual({ points: [p(0, 0)], shape: null });
    expect(sketch("line", p(0, 0), p(5, 0))).toEqual({ points: [], shape: { type: "line", pts: [p(0, 0), p(5, 0)] } });
  });

  it("makes the same rectangle from either pair of opposite corners", () => {
    const shape = { type: "rect", x: 1, y: 2, w: 4, h: 6 };
    expect(sketch("rect", p(1, 2), p(5, 8)).shape).toEqual(shape);
    expect(sketch("rect", p(5, 8), p(1, 2)).shape).toEqual(shape);
  });

  it("takes a circle's radius from its edge", () => {
    expect(sketch("circle", p(0, 0), p(3, 4)).shape).toEqual({ type: "circle", cx: 0, cy: 0, r: 5 });
  });

  it("puts an arc through three points", () => {
    const { shape } = sketch("arc", p(5, 0), p(0, 5), p(-5, 0));
    expect(shape.cx).toBeCloseTo(0);
    expect(shape.cy).toBeCloseTo(0);
    expect(shape.r).toBeCloseTo(5);
    expect(shape.ccw).toBe(true);
    expect(arcThrough(p(5, 0), p(0, -5), p(-5, 0)).ccw).toBe(false);
  });

  it("starts again when an arc's points are on one line", () => {
    expect(sketch("arc", p(0, 0), p(1, 1), p(2, 2))).toEqual({ points: [], shape: null });
  });

  it("keeps adding to a contour", () => {
    expect(sketch("contour", p(0, 0), p(1, 0), p(1, 1)).points).toHaveLength(3);
  });
});

describe("snapping", () => {
  const all = { grid: true, points: true };
  const nothing = { shapes: [], drawn: [], scale: 1 };

  it("goes to the 10 mm grid, or nowhere with both snaps off", () => {
    expect(snapPoint(p(12, 27), all, nothing)).toEqual(p(10, 30));
    expect(snapPoint(p(12, 27), { grid: false, points: false }, nothing)).toEqual(p(12, 27));
  });

  it("prefers a corner of a shape to the grid", () => {
    const rect = { type: "rect", x: 3, y: 3, w: 20, h: 20 };
    expect(snapPoint(p(22, 4), all, { ...nothing, shapes: [rect] })).toEqual(p(23, 3));
  });

  it("snaps to a drawn point only within 15 pixels of it", () => {
    const drawn = [p(3, 3)];
    expect(snapPoint(p(5, 3), all, { ...nothing, drawn, scale: 1 })).toEqual(p(3, 3));
    expect(snapPoint(p(5, 3), all, { ...nothing, drawn, scale: 100 })).toEqual(p(10, 0));
  });
});
