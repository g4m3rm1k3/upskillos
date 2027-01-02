import { useCallback, useEffect, useRef, useState } from "react";
import { useGrapher } from "../../../context/GrapherContext.jsx";
import { useLocalStorage } from "../../../hooks/useLocalStorage.js";
import { clampValue } from "../workspace/values.js";
import { usePaneDrag } from "./usePaneDrag.js";

// Which mode, tabs, panes and windows are showing, and how wide the panes are.
export function useStudioLayout() {
  const { openGrapher } = useGrapher();
  const [rightPaneWidth, setRightPaneWidth] = useLocalStorage("openmat-right-pane-width", 390);
  const [browserPaneWidth, setBrowserPaneWidth] = useLocalStorage("openmat-browser-pane-width", 340);
  const [plotPanelMode, setPlotPanelMode] = useLocalStorage("openmat-plot-panel-mode", "pane");
  const [workspaceTab, setWorkspaceTab] = useLocalStorage("openmat-workspace-tab", "plot");
  const [browserTab, setBrowserTab] = useLocalStorage("openmat-browser-tab", "examples");
  const [workspaceMode, setWorkspaceMode] = useLocalStorage("openmat-workspace-mode", "script");
  const [interfaceLevel, setInterfaceLevel] = useLocalStorage("openmat-interface-level", "guided");
  const [functionQuery, setFunctionQuery] = useState("");
  const [simLeftTab, setSimLeftTab] = useLocalStorage("openmat-sim-left-tab", "models");
  const [simRightTab, setSimRightTab] = useLocalStorage("openmat-sim-right-tab", "params");
  const [simEditorWidth, setSimEditorWidth] = useLocalStorage("openmat-sim-editor-width", 40);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [helpOpen, setHelpOpen] = useState(false);
  const [exampleLibraryOpen, setExampleLibraryOpen] = useState(false);
  const [exampleLibraryInitialId, setExampleLibraryInitialId] = useState("matlab-first-plot");
  const shellRef = useRef(null);

  useEffect(() => {
    if (interfaceLevel !== "guided") return;
    if (browserTab === "benchmarks" || browserTab === "notes") setBrowserTab("examples");
    if (workspaceTab === "reference" || workspaceTab === "normalized") setWorkspaceTab("plot");
  }, [browserTab, interfaceLevel, setBrowserTab, setWorkspaceTab, workspaceTab]);

  const openExampleLibrary = useCallback((exampleId = "matlab-first-plot") => {
    setExampleLibraryInitialId(exampleId);
    setExampleLibraryOpen(true);
  }, []);

  const startBrowserPaneDrag = usePaneDrag(shellRef, useCallback(
    (x, shell) => setBrowserPaneWidth(Math.round(clampValue(x - shell.left, 280, 520))),
    [setBrowserPaneWidth],
  ));
  const startRightPaneDrag = usePaneDrag(shellRef, useCallback(
    (x, shell) => setRightPaneWidth(Math.round(clampValue(shell.right - x, 300, 820))),
    [setRightPaneWidth],
  ));
  const startSimEditorDrag = usePaneDrag(shellRef, useCallback(
    (x, shell) => setSimEditorWidth(Math.round(clampValue(((x - shell.left) / shell.width) * 100, 28, 62))),
    [setSimEditorWidth],
  ));

  const isPlotFocused = plotPanelMode === "focus";

  const togglePlotFocus = useCallback(() => {
    if (isPlotFocused) {
      setPlotPanelMode("pane");
      setSidebarOpen(true);
      return;
    }
    setPlotPanelMode("focus");
    setSidebarOpen(false);
  }, [isPlotFocused, setPlotPanelMode]);

  const rightPaneCssWidth = isPlotFocused
    ? "min(100%, max(56vw, 760px))"
    : `min(100%, ${rightPaneWidth}px)`;

  const browserPaneCssWidth = `clamp(280px, ${browserPaneWidth}px, 520px)`;

  return {
    openGrapher, workspaceTab, setWorkspaceTab, browserTab, setBrowserTab, workspaceMode,
    setWorkspaceMode, interfaceLevel, setInterfaceLevel, functionQuery, setFunctionQuery, simLeftTab,
    setSimLeftTab, simRightTab, setSimRightTab, simEditorWidth, sidebarOpen, setSidebarOpen,
    startRightPaneDrag, startBrowserPaneDrag, startSimEditorDrag, helpOpen, setHelpOpen,
    exampleLibraryOpen, setExampleLibraryOpen, exampleLibraryInitialId, shellRef, openExampleLibrary,
    isPlotFocused, togglePlotFocus, rightPaneCssWidth, browserPaneCssWidth,
  };
}
