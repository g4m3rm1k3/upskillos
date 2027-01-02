import { useEffect, useMemo, useRef } from "react";
import { coordinateSystemsToBackplotFrames } from "../../../../engines/cnc/core/coordinateSystems.js";
import { mmPer } from "../sim/units.js";

// What the 3D view is given: the path, the tool, the stock and the coordinate frames, in the scene's axes.
export function useBackplot(machine, setup, run, coordinates, viewport) {
  const { mach } = machine;
  const { stock, stockUnits } = setup;
  const { activeTool, curPt, isPlaying, ms, pStats, pathPts, setToolPathStep } = run;
  const { activeCoordinateSystemId, coordinateSystems } = coordinates;
  const { vpView } = viewport;

  const toolPathAnimRef = useRef(null);

  const stockUnitScale = mmPer(stockUnits);

  const backplotIs3D = vpView === "iso";

  // Z offset to lift path and tool so stock sits on the grid.
  // G-code Z=0 (part top) → scene Z = stockDepth; Z=-5 (cut) → scene Z = stockDepth-5.
  // Use ms.units (G-code execution units) to match path-point coordinate space.
  const backplotZOffset = mach.isLathe
    ? 0
    : (stock.depth ?? 40) / mmPer(pStats.units || ms.units);

  const backplotPathPoints = useMemo(
    () =>
      pathPts.map((p) => ({
        machineX: mach.isLathe ? (p.z ?? 0) : (p.x ?? 0),
        machineY: mach.isLathe ? 0 : (p.y ?? 0),
        machineZ: mach.isLathe ? (p.x ?? 0) / 2 : (p.z ?? 0) + backplotZOffset,
        motionMode: p.m ?? p.motionMode ?? "G00",
        channelId: p.channelId ?? 0,
      })),
    [pathPts, mach.isLathe, backplotZOffset],
  );

  const backplotCurrentStep = useMemo(() => {
    if (!pathPts.length) return 0;
    let idx = 0;
    for (let i = 0; i < pathPts.length; i++) {
      if ((pathPts[i]?.bi ?? 0) <= curPt) idx = i;
      else break;
    }
    return idx;
  }, [pathPts, curPt]);

  useEffect(() => {
    cancelAnimationFrame(toolPathAnimRef.current);
    if (!pathPts.length) {
      setToolPathStep(0);
      return;
    }
    const target = Math.max(
      0,
      Math.min(backplotCurrentStep, pathPts.length - 1),
    );
    if (!isPlaying) {
      setToolPathStep(target);
      return;
    }
    const tick = () => {
      let shouldContinue = false;
      setToolPathStep((prev) => {
        if (prev === target) return prev;
        shouldContinue = true;
        const delta = target - prev;
        const stride = Math.max(1, Math.ceil(Math.abs(delta) / 8));
        return delta > 0
          ? Math.min(target, prev + stride)
          : Math.max(target, prev - stride);
      });
      if (shouldContinue) {
        toolPathAnimRef.current = requestAnimationFrame(tick);
      }
    };
    toolPathAnimRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(toolPathAnimRef.current);
  }, [backplotCurrentStep, pathPts.length, isPlaying]);

  // ms.pos is the single source of truth — updated by both step() and jog().
  // The path polylines (backplotPathPoints) are the trace lines; the tool
  // indicator always tracks live machine position so jogging moves it.
  const backplotToolPosition = useMemo(() => {
    // Compute live tool axis from B/C rotary angles (5-axis tilt)
    const _bRad = ((ms.pos.B || 0) * Math.PI) / 180;
    const _cRad = ((ms.pos.C || 0) * Math.PI) / 180;
    const _cosB = Math.cos(_bRad), _sinB = Math.sin(_bRad);
    const _cosC = Math.cos(_cRad), _sinC = Math.sin(_cRad);
    // WCS offset for current work coordinate system
    const _wcsOff = ms.offsets?.[ms.wcs] || {};
    if (mach.isLathe) {
      return {
        machineX: (ms.pos.Z ?? 0) + (_wcsOff.Z || 0),
        machineY: 0,
        machineZ: ((ms.pos.X ?? 0) + (_wcsOff.X || 0)) / 2,
        toolAxisX: 0, toolAxisY: 0, toolAxisZ: 1,
        b: 0, c: 0,
      };
    }
    return {
      machineX: (ms.pos.X ?? 0) + (_wcsOff.X || 0),
      machineY: (ms.pos.Y ?? 0) + (_wcsOff.Y || 0),
      machineZ: (ms.pos.Z ?? 0) + (_wcsOff.Z || 0) + backplotZOffset,
      toolAxisX: -_sinB * _cosC,
      toolAxisY: -_sinB * _sinC,
      toolAxisZ: _cosB,
      b: ms.pos.B || 0,
      c: ms.pos.C || 0,
    };
  }, [mach.isLathe, ms.pos.X, ms.pos.Y, ms.pos.Z, ms.pos.B, ms.pos.C, ms.wcs, ms.offsets, backplotZOffset]);

  const backplotCoordinateFrames = useMemo(
    () =>
      coordinateSystemsToBackplotFrames(coordinateSystems, {
        activeId: activeCoordinateSystemId,
        activeWCS: ms.wcs,
        zOffset: backplotZOffset,
        machineClass: mach.isLathe ? "lathe" : "mill",
      }),
    [
      coordinateSystems,
      activeCoordinateSystemId,
      ms.wcs,
      backplotZOffset,
      mach.isLathe,
    ],
  );

  const unitScale = mmPer(ms.units);

  const backplotToolDiameter =
    ((activeTool?.dia ?? 10) + (activeTool?.wearR ?? 0) * 2) / unitScale;

  const backplotToolLength =
    ((activeTool?.tlo ?? activeTool?.lt ?? activeTool?.hlen ?? 75) +
      (activeTool?.wearL ?? 0)) /
    unitScale;

  const backplotToolLenCut =
    activeTool && (activeTool?.lc ?? activeTool?.lt) != null
      ? ((activeTool?.lc ?? activeTool?.lt) || null) / unitScale
      : null;

  const backplotStockDimensions = useMemo(
    () =>
      stock.shape === "cyl"
        ? {
            length: (stock.length ?? 150) / stockUnitScale,
            diameter: (stock.diameter ?? 80) / stockUnitScale,
          }
        : {
            width: (stock.width ?? 100) / stockUnitScale,
            height: (stock.height ?? 80) / stockUnitScale,
            depth: (stock.depth ?? 40) / stockUnitScale,
          },
    [
      stock.shape,
      stock.length,
      stock.diameter,
      stock.width,
      stock.height,
      stock.depth,
      stockUnitScale,
    ],
  );

  const backplotStockOrigin = useMemo(
    () =>
      stock.shape === "cyl"
        ? {
            x: (stock.z ?? 0) / stockUnitScale,
            y: 0,
            z: (stock.x ?? 0) / stockUnitScale,
          }
        : {
            x: (stock.x ?? 0) / stockUnitScale,
            y: (stock.y ?? 0) / stockUnitScale,
            z: (stock.z ?? 0) / stockUnitScale,
          },
    [stock.shape, stock.x, stock.y, stock.z, stock.depth, stockUnitScale],
  );

  return {
    backplotIs3D, backplotPathPoints, backplotToolPosition, backplotCoordinateFrames,
    backplotToolDiameter, backplotToolLength, backplotToolLenCut, backplotStockDimensions,
    backplotStockOrigin,
  };
}
