import { useEffect, useMemo, useRef, useState } from "react";
import { downloadText } from "../../../../utils/download.js";
import { TOOL_SCHEMA_VERSION, normalizeImportedToolPayload, normalizeToolTable } from "../sim/toolTable.js";
import { drawToolPreview } from "../viewport/toolPreview.js";
import { useToolLibraries } from "./useToolLibraries.js";

// The tools of the machine in use, the tool in the form, and tool files.
export function useToolTable(styles, machine) {
  const { theme } = styles;
  const { activeToolClass, mach } = machine;

  const { toolLibraries, setToolLibraries, tools, setTools } = useToolLibraries(activeToolClass);
  const [toolUnits, setToolUnits] = useState("mm");

  const [editTool, setEditTool] = useState({
    schema: TOOL_SCHEMA_VERSION,
    n: 7,
    cls: "lathe",
    type: "OD Turning",
    desc: "",
    units: "mm",
    dia: 0,
    cr: 0.8,
    tlo: 30,
    lc: 0,
    lt: 30,
    shank: 16,
    fl: 1,
    mat: "Carbide",
    hdia: 16,
    hlen: 80,
    neckDia: 8,
    neckLen: 12,
    wearR: 0,
    wearL: 0,
    iAngle: 80,
    relief: 5,
  });

  // Keep tools in a ref so `reload` doesn't list `tools` as a dep.
  // If it did, every tool edit would recreate `reload`, re-fire the
  // machDefId effect (which also depends on `reload`), and reset stock.
  const toolsRef = useRef(tools);

  toolsRef.current = tools;
  const toolUnitsRef = useRef(toolUnits);
  toolUnitsRef.current = toolUnits;

  const toolCvsRef = useRef(null);

  useEffect(() => {
    if (toolCvsRef.current) drawToolPreview(toolCvsRef.current, editTool);
  }, [editTool, theme]);

  const exportToolLibrary = () => {
    const payload = {
      version: TOOL_SCHEMA_VERSION,
      ts: new Date().toISOString(),
      class: activeToolClass,
      units: "mixed",
      schema: "cncsim-tool-library",
      tools: normalizeToolTable(tools, activeToolClass),
    };
    downloadText(`cnc-tools-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(payload, null, 2), "application/json");
  };

  const importToolLibrary = (f) => {
    if (!f) return;
    const r = new FileReader();
    r.onload = (e) => {
      try {
        const d = JSON.parse(String(e.target?.result || "{}"));
        const tbl = normalizeImportedToolPayload(d, activeToolClass);
        if (!Object.keys(tbl).length) {
          throw new Error("Invalid tool library payload");
        }
        setTools((prev) =>
          normalizeToolTable({ ...prev, ...tbl }, activeToolClass),
        );
      } catch (err) {
        alert("Tool library import error: " + err.message);
      }
    };
    r.readAsText(f);
  };

  const visibleTools = useMemo(() => {
    return Object.entries(tools).filter(([, t]) => {
      if (mach.isLathe && !mach.isMill)
        return t.cls === "lathe" || (t.cls === "live" && mach.liveTools);
      if (!mach.isLathe)
        return t.cls === "mill" || (t.cls === "live" && mach.liveTools);
      return true; // millturn shows all
    });
  }, [tools, mach]);

  return {
    toolLibraries, setToolLibraries, tools, setTools, toolUnits, setToolUnits, editTool, setEditTool,
    toolsRef, toolUnitsRef, toolCvsRef, exportToolLibrary, importToolLibrary, visibleTools,
  };
}
