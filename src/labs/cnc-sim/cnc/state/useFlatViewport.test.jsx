// @vitest-environment happy-dom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as millView from "../viewport/millView.js";
import { useFlatViewport } from "./useFlatViewport.js";

describe("the 2D viewport", () => {
  beforeEach(() => {
    vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
    vi.spyOn(millView, "drawMillView").mockImplementation(() => {});
  });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it("draws again when the path arrives after the program", () => {
    const styles = { theme: {} }, machine = { mach: { isLathe: false } }, toolTable = { tools: {} };
    const setup = { stock: {}, fixtures: [] };
    const sketch = { geoms: [], drawPts: [], drawActive: false, drawTool: "select", selGeom: null, snapMode: {} };
    const msRef = { current: {} };
    const fixedRun = { ms: {}, msRef, matRemoval: [], curPt: 0, activeChannel: 0 };
    const { result, rerender } = renderHook(
      ({ path }) =>
        useFlatViewport(styles, machine, toolTable, setup, { ...fixedRun, pathPts: path }, sketch),
      { initialProps: { path: [] } },
    );
    const canvas = document.createElement("canvas");
    canvas.getContext = () => ({ fillRect() {} });
    result.current.cvsRef.current = canvas;
    act(() => result.current.setVPView("top"));
    millView.drawMillView.mockClear();

    const path = [{ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: -5 }];
    rerender({ path });
    expect(millView.drawMillView).toHaveBeenCalled();
    expect(millView.drawMillView.mock.lastCall[2].path).toBe(path);
  });
});
