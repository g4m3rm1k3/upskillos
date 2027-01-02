import { useCallback, useEffect, useState } from "react";
import {
  applyCoordinateSystemToOffsets,
  createDefaultCoordinateSystems,
  makeCoordinateSystem,
  syncCoordinateSystemsFromOffsets,
} from "../../../../engines/cnc/core/coordinateSystems.js";
import { initMS } from "../sim/machinePresets.js";

// The work offsets and the learner's own coordinate systems.
export function useCoordinateSystems(setup, run) {
  const { stock } = setup;
  const { ms, msRef, reload, setMs } = run;

  const [coordinateSystems, setCoordinateSystems] = useState(() =>
    createDefaultCoordinateSystems(initMS().offsets),
  );

  const [activeCoordinateSystemId, setActiveCoordinateSystemId] =
    useState("wcs_G54");

  useEffect(() => {
    setCoordinateSystems((prev) => {
      const next = syncCoordinateSystemsFromOffsets(prev, ms.offsets);
      return JSON.stringify(prev) === JSON.stringify(next) ? prev : next;
    });
  }, [ms.offsets]);

  const updateCoordinateSystem = useCallback((id, patch) => {
    const current = coordinateSystems.find((frame) => frame.id === id);
    if (!current) return;
    const updatedFrame = makeCoordinateSystem({
      ...current,
      ...patch,
      origin: { ...current.origin, ...(patch.origin || {}) },
      rotation: { ...current.rotation, ...(patch.rotation || {}) },
    });
    setCoordinateSystems((prev) => prev.map((frame) => frame.id === id ? updatedFrame : frame));
    if (updatedFrame.id.startsWith("wcs_")) {
      const nextOffsets = applyCoordinateSystemToOffsets(msRef.current.offsets, updatedFrame);
      msRef.current = { ...msRef.current, offsets: nextOffsets };
      setMs(msRef.current);
      reload(undefined, { offsets: nextOffsets });
    }
  }, [coordinateSystems, reload]);

  const addCoordinateSystem = useCallback(() => {
    const nextIndex =
      coordinateSystems.filter((frame) => frame.type === "user").length + 1;
    const frame = makeCoordinateSystem({
      name: `CS${nextIndex}`,
      type: "user",
      parentId: "setup",
      origin: { X: stock.x || 0, Y: stock.y || 0, Z: stock.z || 0 },
    });
    setCoordinateSystems((prev) => [...prev, frame]);
    setActiveCoordinateSystemId(frame.id);
  }, [coordinateSystems, stock.x, stock.y, stock.z]);

  const activeCoordinateSystem =
    coordinateSystems.find((frame) => frame.id === activeCoordinateSystemId) ||
    coordinateSystems.find((frame) => frame.id === `wcs_${ms.wcs}`) ||
    coordinateSystems[0] ||
    null;

  return {
    coordinateSystems, setCoordinateSystems, activeCoordinateSystemId, setActiveCoordinateSystemId,
    updateCoordinateSystem, addCoordinateSystem, activeCoordinateSystem,
  };
}
