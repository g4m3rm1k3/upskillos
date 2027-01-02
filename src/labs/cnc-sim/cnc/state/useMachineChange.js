import { useEffect } from "react";
import { MACHINE_DEFINITIONS } from "../../../../engines/cnc/CNCEngine.js";
import { createDefaultCoordinateSystems } from "../../../../engines/cnc/core/coordinateSystems.js";
import { engineDefToMachCfg } from "../sim/engineBridge.js";
import { buildMachCfg, initMS } from "../sim/machinePresets.js";
import { buildProjectSources } from "../sim/projectFiles.js";
import { filesFor, useKeepProject } from "../sim/savedProjects.js";

// Picking another machine: fresh stock, offsets and, where there is one, its example program.
export function useMachineChange(machine, setup, project, run, coordinates, { keepsWork }) {
  const { customMach, machDef, machDefId, setCustomMach, setMach } = machine;
  const { setStock } = setup;
  const { loadProjectFiles, projectFiles } = project;
  const { msRef, reload, setActiveChannel, setMs } = run;
  const { setActiveCoordinateSystemId, setCoordinateSystems } = coordinates;

  useKeepProject(keepsWork, machDefId, machDef, projectFiles);

  // Each machine starts with its own configuration and fresh stock.
  useEffect(() => {
    const def = MACHINE_DEFINITIONS[machDefId];
    if (!def) return;
    const m = engineDefToMachCfg(def);
    setMach(m);
    setCustomMach({ ...m });
    setActiveChannel(0);
    if (m.isLathe) {
      setStock({ shape: "cyl", diameter: 80, length: 150, x: 0, y: 0, z: 0 });
    } else {
      setStock({
        shape: "rect",
        width: 100,
        height: 80,
        depth: 40,
        x: 0,
        y: 0,
        z: 0,
      });
    }
    const initialState = initMS();
    setMs(initialState);
    msRef.current = initialState;
    setCoordinateSystems(createDefaultCoordinateSystems(initialState.offsets));
    setActiveCoordinateSystemId("wcs_G54");
    const nextFiles = filesFor(keepsWork, machDefId, def);
    if (nextFiles) {
      loadProjectFiles(nextFiles);
      setTimeout(() => reload(buildProjectSources(nextFiles), { machDefId, offsets: initialState.offsets }), 0);
    }
  }, [machDefId, reload, loadProjectFiles, keepsWork]);

  const applyCustomMach = () => {
    const built = buildMachCfg(customMach);
    setMach(built);
    if (built.isLathe) setStock((s) => ({ ...s, shape: "cyl" }));
    else setStock((s) => ({ ...s, shape: "rect" }));
  };

  return { applyCustomMach };
}
