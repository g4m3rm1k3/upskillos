import { useCallback, useState } from "react";
import { geomToGCode } from "../sim/geomToGCode.js";
import { buildProjectSources, createProjectFile, inferProgramId } from "../sim/projectFiles.js";
import { addSketchPoint } from "../sim/sketch.js";

// Shapes drawn in the viewport, and the G-code made from them.
export function useSketch(layout, machine, toolTable, project, run) {
  const { setRightTab } = layout;
  const { mach } = machine;
  const { tools } = toolTable;
  const { activeFileId, currentProjectFile, loadProjectFiles, projectFiles } = project;
  const { ms, reload } = run;

  const [geoms, setGeoms] = useState([]);
  const [drawTool, setDrawTool] = useState("select");
  const [drawPts, setDrawPts] = useState([]);
  const [drawActive, setDrawActive] = useState(false);
  const [selGeom, setSelGeom] = useState(null);
  const [snapMode, setSnapMode] = useState({ grid: true, points: true });
  const [geomDepth, setGeomDepth] = useState(2);
  const [geomFeed, setGeomFeed] = useState(200);

  const addPoint = useCallback(
    (point) => {
      const { points, shape } = addSketchPoint(drawTool, drawPts, point);
      if (shape) setGeoms((g) => [...g, shape]);
      setDrawPts(points);
      setDrawActive(points.length > 0);
    },
    [drawTool, drawPts],
  );

  const cancelSketch = useCallback(() => {
    setDrawPts([]);
    setDrawActive(false);
  }, []);

  // A right click closes a contour and drops anything else unfinished.
  const finishSketch = useCallback(() => {
    if (drawTool === "contour" && drawActive && drawPts.length > 1) {
      setGeoms((g) => [...g, { type: "line", pts: [...drawPts], closed: true }]);
    }
    cancelSketch();
  }, [drawTool, drawActive, drawPts, cancelSketch]);

  const genFromGeom = () => {
    if (!geoms.length) return;
    const t = tools[ms.activeT] || { dia: 10 };
    const g = geomToGCode(geoms, mach, t.dia, geomDepth, geomFeed, 1500);
    const nextFiles = projectFiles.length
      ? projectFiles.map((file) =>
          file.id === (activeFileId || currentProjectFile?.id)
            ? { ...file, content: g, programId: inferProgramId(g, file.name) }
            : file,
        )
      : [createProjectFile({ name: "MAIN.nc", content: g, bucket: "main" })];
    loadProjectFiles(nextFiles, {
      activeId: activeFileId || nextFiles[0]?.id,
      switchTo: "code",
    });
    setTimeout(() => reload(buildProjectSources(nextFiles)), 50);
    setRightTab("code");
  };

  return {
    geoms, setGeoms, drawTool, setDrawTool, drawPts, drawActive, selGeom, setSelGeom, snapMode,
    setSnapMode, geomDepth, setGeomDepth, geomFeed, setGeomFeed, addPoint, cancelSketch, finishSketch,
    genFromGeom,
  };
}
