import { useCallback, useEffect, useMemo, useState } from "react";
import { initTools, normalizeToolTable } from "../sim/toolTable.js";

const STORAGE_KEY = "cnc_tool_libraries_v1";

function savedLibraries() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved && typeof saved === "object" && saved.mill && saved.lathe) {
      return {
        mill: normalizeToolTable(saved.mill, "mill"),
        lathe: normalizeToolTable(saved.lathe, "lathe"),
      };
    }
  } catch {
    // ignore corrupt local storage payloads
  }
  return { mill: initTools("mill"), lathe: initTools("lathe") };
}

// A library of tools for mills and one for lathes, kept in the browser. `tools` is the library of the open
// machine: it is read from the libraries, never stored beside them, so the two cannot disagree.
export function useToolLibraries(activeToolClass) {
  const [toolLibraries, setToolLibraries] = useState(savedLibraries);

  const tools = useMemo(
    () => normalizeToolTable(toolLibraries[activeToolClass] || initTools(activeToolClass), activeToolClass),
    [activeToolClass, toolLibraries],
  );

  // Takes a new table, or a function from the present one; `toolClass` is for filling the other machine's library.
  const setTools = useCallback((change, toolClass = activeToolClass) => {
    setToolLibraries((libraries) => {
      const present = normalizeToolTable(libraries[toolClass] || initTools(toolClass), toolClass);
      const next = typeof change === "function" ? change(present) : change;
      return { ...libraries, [toolClass]: normalizeToolTable(next, toolClass) };
    });
  }, [activeToolClass]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toolLibraries));
    } catch {
      // ignore storage failures
    }
  }, [toolLibraries]);

  return { toolLibraries, setToolLibraries, tools, setTools };
}
