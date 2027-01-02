import { MACHINE_DEFINITIONS } from "../../../../engines/cnc/CNCEngine.js";
import { normalizeCoordinateSystems } from "../../../../engines/cnc/core/coordinateSystems.js";
import { downloadText } from "../../../../utils/download.js";
import { buildProjectSources, createProjectFile } from "../sim/projectFiles.js";
import { normalizeToolTable } from "../sim/toolTable.js";

// Saving the whole setup to a .cncsetup file, and loading one.
export function useSetupFiles(machine, toolTable, setup, project, run, coordinates, sketch) {
  const { mach, machDef, machDefId, setMachDefId } = machine;
  const { setToolLibraries, setTools, toolLibraries } = toolTable;
  const { fixtures, setFixtures, setStock, stock } = setup;
  const { activeFileId, code, loadProjectFiles, projectFiles, savedProgs, setSavedProgs } = project;
  const { ms, msRef, reload, setMs } = run;
  const {
    activeCoordinateSystemId, coordinateSystems, setActiveCoordinateSystemId, setCoordinateSystems,
  } = coordinates;
  const { geomDepth, geomFeed, geoms, setGeomDepth, setGeomFeed, setGeoms } = sketch;

  const exportSetup = () => {
    const d = {
      version: 5,
      ts: new Date().toISOString(),
      machDefId,
      mach,
      code,
      projectFiles,
      activeFileId,
      toolLibraries,
      stock,
      fixtures,
      coordinateSystems,
      activeCoordinateSystemId,
      geoms,
      offsets: ms.offsets,
      wcs: ms.wcs,
      home: ms.home,
      savedProgs,
      geomDepth,
      geomFeed,
    };
    downloadText(`cnc_${new Date().toISOString().slice(0, 10)}.cncsetup`, JSON.stringify(d, null, 2), "application/json");
  };

  const importSetup = (f) => {
    if (!f) return;
    const r = new FileReader();
    r.onload = (e) => {
      try {
        const d = JSON.parse(e.target.result);
        if (d.machDefId) setMachDefId(d.machDefId);
        if (Array.isArray(d.projectFiles) && d.projectFiles.length) {
          loadProjectFiles(d.projectFiles, {
            activeId: d.activeFileId || d.projectFiles[0]?.id,
          });
        } else if (d.code) {
          const nextFiles = [
            createProjectFile({
              name: "MAIN.nc",
              content: d.code,
              bucket: "main",
            }),
          ];
          loadProjectFiles(nextFiles);
        }
        if (d.toolLibraries) {
          setToolLibraries({
            mill: normalizeToolTable(d.toolLibraries.mill || {}, "mill"),
            lathe: normalizeToolTable(d.toolLibraries.lathe || {}, "lathe"),
          });
        }
        if (d.tools) {
          const importedDef = MACHINE_DEFINITIONS[d.machDefId] || machDef;
          const importedClass = importedDef.class === "lathe" ? "lathe" : "mill";
          setTools(d.tools, importedClass);
        }
        if (d.stock) setStock(d.stock);
        if (d.fixtures) setFixtures(d.fixtures);
        if (d.offsets || d.wcs || d.home) {
          setMs((m) => ({
            ...m,
            offsets: d.offsets || m.offsets,
            wcs: d.wcs || m.wcs,
            home: d.home || m.home,
          }));
        }
        if (d.coordinateSystems) {
          setCoordinateSystems(
            normalizeCoordinateSystems(d.coordinateSystems, d.offsets || {}),
          );
        }
        if (d.activeCoordinateSystemId) {
          setActiveCoordinateSystemId(d.activeCoordinateSystemId);
        }
        if (d.geoms) setGeoms(d.geoms);
        if (d.savedProgs) setSavedProgs(d.savedProgs);
        if (d.geomDepth) setGeomDepth(d.geomDepth);
        if (d.geomFeed) setGeomFeed(d.geomFeed);
        const importedOffsets = d.offsets || msRef.current.offsets;
        setTimeout(() => reload(
          Array.isArray(d.projectFiles) && d.projectFiles.length
            ? buildProjectSources(d.projectFiles)
            : d.code,
          { machDefId: d.machDefId || machDefId, offsets: importedOffsets },
        ), 0);
      } catch (err) {
        alert("Import error: " + err.message);
      }
    };
    r.readAsText(f);
  };

  return { exportSetup, importSetup };
}
