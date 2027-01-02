import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Editor from "@monaco-editor/react";
import { useNavigate } from "react-router-dom";
import MarkdownProse from "../../components/math/MarkdownProse.jsx";
import TutorPanel from "../../components/tutor/TutorPanel.jsx";
import {
  AlertCircle,
  BookOpen,
  CircleHelp,
  Cpu,
  Download,
  FolderOpen,
  Grid3X3,
  LineChart,
  Maximize2,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Rows3,
  Scan,
  Sigma,
  Square,
  Upload,
  Waves,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import OpenMatGrapher3D from "./OpenMatGrapher3D.jsx";
import { useLocalStorage } from "../../hooks/useLocalStorage.js";
import { useGrapher } from "../../context/GrapherContext.jsx";
import { setupOpenCalcMonaco } from "../../utils/monacoThemes.js";
import openMatGuide from "../../../docs/guides/openmat.md?raw";
import { executeScript, normalizeLine as normalizeOpenMatLine } from "../../engines/openmat/openmatEngine.js";
import { createBackgroundRunner } from "./backgroundRun.js";
import { useThemeColors } from "../../hooks/useThemeColors";
import { useGlobalTheme } from "../../context/ThemeContext.jsx";
import { DEFAULT_CODE, EXAMPLES, SIMULATION_WORKSPACES } from "./data/examples.js";
import { guessMain, isDataFile, projectFilesFor, readPickedFiles, upsertDocuments } from "./projectFiles.js";
import { OpenMatExampleLibraryModal } from "./components/OpenMatExampleLibraryModal.jsx";
import { OpenMatTooltip } from "./components/OpenMatTooltip.jsx";
import { MATLAB_COMPATIBILITY, OPENMAT_SHOWCASE_EXAMPLE_IDS, OPENMAT_TUTORIAL_CARDS } from "./data/catalog.js";
import { formatUnit, getControlUnit, getPropertyFieldUnit, getWorkbenchEnrichment, getWorkspaceUnit } from "./data/enrichments.js";
import { OPENMAT_HELP_SECTIONS } from "./data/helpSections.js";
import { OPENMAT_INTERACTIVE_TOURS } from "./data/tours.js";
import { augmentSpringMassFigure, extractFigureMeta, scaleFigureBounds, toggleFigureGrid } from "./figures/figureJson.js";
import { OpenMatPlotWindow } from "./figures/OpenMatPlotWindow.jsx";
import { renderOpenMatFigure } from "./figures/renderOpenMatFigure.jsx";
import {
  buildRecoverySnapshot,
  compactDocumentLabel,
  createOpenMatDocument,
  getInitialActiveDocumentId,
  getInitialOpenMatDocuments,
  getNextUntitledName,
  normalizeImportedDocuments,
} from "./session/documents.js";
import { listOpenMatExtensions, registerOpenMatExtension, unregisterOpenMatExtension } from "./session/extensions.js";
import { detectMatlabCompatibilityWarnings, normalizeMatlabPaste, withStoppedNote } from "./session/matlabPaste.js";
import { downloadTextFile, parseDelimitedRows, tableToMatlabLiteral, valueToCsv } from "./session/tabularFiles.js";
import { getSimElementAttachmentPoints, updateElementFromAttachmentDrag } from "./simulation/attachments.js";
import { createMateConstraint, describeConstraint } from "./simulation/constraints.js";
import { getSimulationPropertySchema, getSimulationPropertyValue, getSimulationRoleMeta } from "./simulation/elementProperties.js";
import {
  alignSimulationElementToTarget,
  centerSimulationElements,
  convertScratchShapeToSimElement,
  convertSimElementToScratchShape,
  createSimElement,
  simulationElementsEqual,
} from "./simulation/elements.js";
import { buildGuidedSceneElements, getSimulationQuickStart, resolveLinkedSimulationElements } from "./simulation/guidedScenes.js";
import { deriveMechanicalModel } from "./simulation/mechanicalModel.js";
import { OpenMatGuidedSimulation } from "./simulation/OpenMatGuidedSimulation.jsx";
import { OpenMatSimulationViewport } from "./simulation/OpenMatSimulationViewport.jsx";
import { applyConstraintDrivenSpringMassPose, deriveConstraintDrivenSpringMassModel } from "./simulation/springMassAssembly.js";
import { summarizeMatrix } from "./workspace/matrixSummary.js";
import { clampValue, extractNumericValue, findWorkspaceValue, formatValue, makeWorkspaceItem } from "./workspace/values.js";

export default function OpenMatStudio() {
  const navigate = useNavigate();
  const themeColors = useThemeColors();
  // the scenes paint their backdrop with surface3, which the shared theme does not define
  // (it fell back to black in both themes); use the page's backdrop colour
  const C = useMemo(() => ({ surface3: themeColors.bg, ...themeColors }), [themeColors]);
  const { themeStyles } = useGlobalTheme();
  const monacoTheme = themeStyles?.monaco || (C.isDark ? "openmat-dark" : "openmat-light");
  const { openGrapher } = useGrapher();
  const [documents, setDocuments] = useLocalStorage("openmat-documents", getInitialOpenMatDocuments());
  const [activeDocumentId, setActiveDocumentId] = useLocalStorage(
    "openmat-active-document-id",
    getInitialActiveDocumentId(getInitialOpenMatDocuments()),
  );
  const [rightPaneWidth, setRightPaneWidth] = useLocalStorage("openmat-right-pane-width", 390);
  const [browserPaneWidth, setBrowserPaneWidth] = useLocalStorage("openmat-browser-pane-width", 340);
  const [running, setRunning] = useState(false);
  // Scripts and console commands run in a Web Worker so a slow script cannot freeze the page;
  // while one runs, the Run button becomes Stop (backgroundRun.js).
  const backgroundRunner = useMemo(() => createBackgroundRunner({ onBusyChange: setRunning }), []);
  useEffect(() => () => backgroundRunner.dispose(), [backgroundRunner]);
  const [output, setOutput] = useState("");
  const [lastRunReport, setLastRunReport] = useState(null);
  const [figureJson, setFigureJson] = useState(null);
  const [baseFigureJson, setBaseFigureJson] = useState(null);
  const [isPlotWindowOpen, setIsPlotWindowOpen] = useState(false);
  const [plotPanelMode, setPlotPanelMode] = useLocalStorage("openmat-plot-panel-mode", "pane");
  const [surfaceConfig, setSurfaceConfig] = useState(null);
  const [plotKind, setPlotKind] = useState("2d");
  const [controlSpecs, setControlSpecs] = useState([]);
  const [controlValues, setControlValues] = useLocalStorage("openmat-control-values", {});
  const [controlPlayback, setControlPlayback] = useLocalStorage("openmat-control-playback", {});
  const [recoverySnapshot, setRecoverySnapshot] = useLocalStorage("openmat-recovery-snapshot", null);
  const [normalizedPreview, setNormalizedPreview] = useState("");
  const [workspaceItems, setWorkspaceItems] = useState([]);
  const [selectedVariable, setSelectedVariable] = useState(null);
  const [workspaceTab, setWorkspaceTab] = useLocalStorage("openmat-workspace-tab", "plot");
  const [browserTab, setBrowserTab] = useLocalStorage("openmat-browser-tab", "examples");
  const [workspaceMode, setWorkspaceMode] = useLocalStorage("openmat-workspace-mode", "script");
  const [interfaceLevel, setInterfaceLevel] = useLocalStorage("openmat-interface-level", "guided");
  const [functionQuery, setFunctionQuery] = useState("");
  const [activeSimulationId, setActiveSimulationId] = useLocalStorage("openmat-active-simulation", "pendulum-lab");
  const [simBridgeTab, setSimBridgeTab] = useLocalStorage("openmat-sim-bridge-tab", "script");
  const [simLeftTab, setSimLeftTab] = useLocalStorage("openmat-sim-left-tab", "models");
  const [simRightTab, setSimRightTab] = useLocalStorage("openmat-sim-right-tab", "params");
  const [simEditorWidth, setSimEditorWidth] = useLocalStorage("openmat-sim-editor-width", 40);
  const [simGeometryStore, setSimGeometryStore] = useLocalStorage("openmat-sim-geometry-store", {});
  const [simConstraintStore, setSimConstraintStore] = useLocalStorage("openmat-sim-constraint-store", {});
  const [workbenchLessonProgress, setWorkbenchLessonProgress] = useLocalStorage("openmat-workbench-lesson-progress", {});
  const [interactiveTour, setInteractiveTour] = useLocalStorage("openmat-interactive-tour", {
    active: false,
    id: "",
    stepIndex: 0,
    lastAction: "",
  });
  const [commandHistory, setCommandHistory] = useLocalStorage("openmat-command-history", []);
  const [workbenchPresetStore, setWorkbenchPresetStore] = useLocalStorage("openmat-workbench-presets", {});
  const [parameterStudyStore, setParameterStudyStore] = useLocalStorage("openmat-parameter-study-store", {});
  const [benchmarkResults, setBenchmarkResults] = useState([]);
  const [parameterStudyResults, setParameterStudyResults] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isResizingRightPane, setIsResizingRightPane] = useState(false);
  const [isResizingBrowserPane, setIsResizingBrowserPane] = useState(false);
  const [isResizingSimCenter, setIsResizingSimCenter] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [exampleLibraryOpen, setExampleLibraryOpen] = useState(false);
  const [exampleLibraryInitialId, setExampleLibraryInitialId] = useState("matlab-first-plot");
  const [commandInput, setCommandInput] = useState("");
  const [commandHistoryIndex, setCommandHistoryIndex] = useState(-1);
  const [lastConsoleCommand, setLastConsoleCommand] = useState("");
  const [selectedSimElementId, setSelectedSimElementId] = useState("");
  const [selectedAttachmentId, setSelectedAttachmentId] = useState("");
  const [pendingMateSource, setPendingMateSource] = useState(null);
  const outputRef = useRef(null);
  const consoleInputRef = useRef(null);
  const importRef = useRef(null);
  const dataImportRef = useRef(null);
  const folderImportRef = useRef(null);
  const shellRef = useRef(null);
  const stateRef = useRef({});
  const controlValuesRef = useRef(controlValues);
  const monacoRef = useRef(null);
  const pendingAutoRunDocumentIdRef = useRef(null);

  const activeDocument = useMemo(
    () => documents.find((doc) => doc.id === activeDocumentId) || documents[0] || null,
    [activeDocumentId, documents],
  );
  const code = activeDocument?.code ?? "";

  useEffect(() => {
    controlValuesRef.current = controlValues;
  }, [controlValues]);

  useEffect(() => {
    if (!monacoRef.current) return;
    monacoRef.current.editor.setTheme(monacoTheme);
  }, [monacoTheme]);

  useEffect(() => {
    if (!documents.length) {
      const fallback = createOpenMatDocument("untitled.m", DEFAULT_CODE);
      setDocuments([fallback]);
      setActiveDocumentId(fallback.id);
      return;
    }
    if (!documents.some((doc) => doc.id === activeDocumentId)) {
      setActiveDocumentId(documents[0].id);
    }
  }, [activeDocumentId, documents, setActiveDocumentId, setDocuments]);

  const exampleMap = useMemo(
    () => Object.fromEntries(EXAMPLES.map((example) => [example.id, example])),
    [],
  );
  const simulationMap = useMemo(
    () => Object.fromEntries(SIMULATION_WORKSPACES.map((workspace) => [workspace.id, workspace])),
    [],
  );
  const activeSimulation = simulationMap[activeSimulationId] || SIMULATION_WORKSPACES[0];
  const activeSimulationTour = useMemo(
    () => Object.values(OPENMAT_INTERACTIVE_TOURS).find((tour) => tour.simulationId === activeSimulationId) || null,
    [activeSimulationId],
  );
  const activeInteractiveTour = interactiveTour?.id ? OPENMAT_INTERACTIVE_TOURS[interactiveTour.id] || null : null;
  const activeInteractiveTourStep = activeInteractiveTour?.steps?.[interactiveTour.stepIndex] || null;
  const interactiveTourProgressLabel = activeInteractiveTour
    ? `${Math.min((interactiveTour.stepIndex || 0) + 1, activeInteractiveTour.steps.length)} / ${activeInteractiveTour.steps.length}`
    : "";
  const activeInteractiveTourTarget = useMemo(() => {
    if (!interactiveTour?.active || !activeInteractiveTourStep) return "";
    switch (activeInteractiveTourStep.id) {
      case "run-workbench":
        return "tour-run";
      case "play-animation":
        return "tour-play";
      case "select-part":
        return "tour-viewport";
      case "edit-part":
        return "tour-params";
      case "reload-lab":
        return "tour-reload";
      default:
        return "";
    }
  }, [activeInteractiveTourStep, interactiveTour?.active]);
  const getInteractiveTourHighlight = useCallback((targetId) => {
    if (activeInteractiveTourTarget !== targetId) {
      return { className: "", style: {} };
    }
    return {
      className: "animate-pulse",
      style: {
        borderColor: C.blue,
        boxShadow: `0 0 0 2px rgba(99, 184, 255, 0.45), 0 0 28px rgba(99, 184, 255, 0.2)`,
      },
    };
  }, [C.blue, activeInteractiveTourTarget]);
  const interactiveTourOverlayPosition = useMemo(() => {
    switch (activeInteractiveTourTarget) {
      case "tour-run":
      case "tour-reload":
        return { left: 16, bottom: 16 };
      case "tour-play":
      case "tour-params":
        return { left: 16, top: 16 };
      case "tour-viewport":
        return { left: 16, top: 16 };
      default:
        return { right: 16, top: 16 };
    }
  }, [activeInteractiveTourTarget]);
  const activeLesson = activeSimulation?.lesson || null;
  const activeWorkbenchEnrichment = useMemo(
    () => getWorkbenchEnrichment(activeSimulationId),
    [activeSimulationId],
  );
  const activeLessonStepIndex = Math.min(
    Math.max(Number(workbenchLessonProgress?.[activeSimulationId] ?? 0), 0),
    Math.max((activeLesson?.steps?.length || 1) - 1, 0),
  );
  const activeLessonStep = activeLesson?.steps?.[activeLessonStepIndex] || null;
  const authoredSimElements = useMemo(
    () => simGeometryStore[activeSimulationId] || [],
    [activeSimulationId, simGeometryStore],
  );
  const hasInitializedSimGeometry = useMemo(
    () => Object.prototype.hasOwnProperty.call(simGeometryStore || {}, activeSimulationId),
    [activeSimulationId, simGeometryStore],
  );
  const activeConstraints = useMemo(
    () => simConstraintStore[activeSimulationId] || [],
    [activeSimulationId, simConstraintStore],
  );
  const liveSimElements = useMemo(
    () => resolveLinkedSimulationElements(authoredSimElements, activeSimulation, workspaceItems, C),
    [C, activeSimulation, authoredSimElements, workspaceItems],
  );
  const hasCustomSpringMassAssembly = useMemo(
    () => activeSimulationId === "spring-mass-lab" && (
      activeConstraints.length > 0 ||
      liveSimElements.some((element) => element?.source?.kind !== "guided")
    ),
    [activeConstraints.length, activeSimulationId, liveSimElements],
  );
  const customSpringMassModel = useMemo(
    () => hasCustomSpringMassAssembly
      ? deriveConstraintDrivenSpringMassModel(liveSimElements, activeConstraints, workspaceItems)
      : { active: false, semantics: { fixed: [], springConnections: [], massBodies: [], drivenInputs: [] } },
    [activeConstraints, hasCustomSpringMassAssembly, liveSimElements, workspaceItems],
  );
  const displayedSimElements = useMemo(
    () => activeSimulationId === "spring-mass-lab"
      ? applyConstraintDrivenSpringMassPose(liveSimElements, customSpringMassModel)
      : liveSimElements,
    [activeSimulationId, customSpringMassModel, liveSimElements],
  );
  const generatedWorkspaceItems = useMemo(() => {
    if (!customSpringMassModel?.active) return [];
    return [
      makeWorkspaceItem("asm_k", Number(customSpringMassModel.k.toFixed(4))),
      makeWorkspaceItem("asm_m", Number(customSpringMassModel.m.toFixed(4))),
      makeWorkspaceItem("asm_c", Number(customSpringMassModel.c.toFixed(4))),
      makeWorkspaceItem("asm_omega_n", Number(customSpringMassModel.omegaN.toFixed(4))),
      makeWorkspaceItem("asm_zeta", Number(customSpringMassModel.dampingRatio.toFixed(4))),
      makeWorkspaceItem("asm_x", Number(customSpringMassModel.displacement.toFixed(6))),
    ];
  }, [customSpringMassModel]);
  const displayWorkspaceItems = useMemo(() => {
    if (!generatedWorkspaceItems.length) return workspaceItems;
    const reserved = new Set(generatedWorkspaceItems.map((item) => item.name));
    return [...workspaceItems.filter((item) => !reserved.has(item.name)), ...generatedWorkspaceItems];
  }, [generatedWorkspaceItems, workspaceItems]);
  const selectedSimElement = useMemo(
    () => displayedSimElements.find((element) => element.id === selectedSimElementId) || null,
    [displayedSimElements, selectedSimElementId],
  );
  const selectedSimElementPropertySchema = useMemo(
    () => getSimulationPropertySchema(selectedSimElement),
    [selectedSimElement],
  );
  const activeCustomPresets = useMemo(
    () => Array.isArray(workbenchPresetStore?.[activeSimulationId]) ? workbenchPresetStore[activeSimulationId] : [],
    [activeSimulationId, workbenchPresetStore],
  );
  const activeWorkbenchPresets = useMemo(
    () => [...(activeWorkbenchEnrichment?.materials || []), ...activeCustomPresets],
    [activeCustomPresets, activeWorkbenchEnrichment],
  );
  const selectedSimElementSliderControls = useMemo(
    () => selectedSimElementPropertySchema
      .filter((item) => item.slider && item.type === "number")
      .map((item) => ({
        ...item,
        name: `${selectedSimElement?.name || getSimulationRoleMeta(selectedSimElement?.role).label} · ${item.label}`,
        value: Number(getSimulationPropertyValue(selectedSimElement, item.field) || 0),
      })),
    [selectedSimElement, selectedSimElementPropertySchema],
  );
  const selectedAttachment = useMemo(
    () => getSimElementAttachmentPoints(selectedSimElement).find((point) => point.id === selectedAttachmentId) || null,
    [selectedAttachmentId, selectedSimElement],
  );
  const derivedMechanicalModel = useMemo(
    () => deriveMechanicalModel(liveSimElements, activeConstraints),
    [activeConstraints, liveSimElements],
  );
  const activeParameterStudy = useMemo(
    () => parameterStudyStore?.[activeSimulationId] || {},
    [activeSimulationId, parameterStudyStore],
  );
  const displayFigureJson = useMemo(
    () => activeSimulationId === "spring-mass-lab" ? augmentSpringMassFigure(figureJson, customSpringMassModel, C) : figureJson,
    [C, activeSimulationId, customSpringMassModel, figureJson],
  );
  const runButtonHighlight = getInteractiveTourHighlight("tour-run");
  const reloadLabHighlight = getInteractiveTourHighlight("tour-reload");
  const viewportHighlight = getInteractiveTourHighlight("tour-viewport");
  const selectedControlsHighlight = getInteractiveTourHighlight("tour-params");
  const markInteractiveTourAction = useCallback((action) => {
    if (!action) return;
    setInteractiveTour((current) => {
      if (!current?.active) return current;
      return { ...current, lastAction: action };
    });
  }, [setInteractiveTour]);

  const closeInteractiveTour = useCallback(() => {
    setInteractiveTour({
      active: false,
      id: "",
      stepIndex: 0,
      lastAction: "",
    });
  }, [setInteractiveTour]);

  useEffect(() => {
    if (!interactiveTour?.active || !activeInteractiveTour || activeInteractiveTour.simulationId !== activeSimulationId) return;
    if (interactiveTour.stepIndex >= activeInteractiveTour.steps.length) return;
    const stepId = activeInteractiveTourStep?.id;
    let completed = false;
    if (stepId === "run-workbench") {
      completed = controlSpecs.length > 0 && workspaceItems.length > 0;
    } else if (stepId === "play-animation") {
      completed = controlSpecs.some((control) => control.type === "animate" && controlPlayback[control.name]?.playing);
    } else if (stepId === "select-part") {
      completed = Boolean(selectedSimElementId);
    } else if (stepId === "edit-part") {
      completed = interactiveTour.lastAction === "edit-part";
    } else if (stepId === "reload-lab") {
      completed = interactiveTour.lastAction === "reload-lab";
    }
    if (!completed) return;
    setInteractiveTour((current) => {
      if (!current?.active || current.id !== interactiveTour.id) return current;
      return {
        ...current,
        stepIndex: Math.min((current.stepIndex || 0) + 1, activeInteractiveTour.steps.length),
        lastAction: "",
      };
    });
  }, [
    activeInteractiveTour,
    activeInteractiveTourStep,
    activeSimulationId,
    controlPlayback,
    controlSpecs,
    interactiveTour,
    selectedSimElementId,
    setInteractiveTour,
    workspaceItems.length,
  ]);
  useEffect(() => {
    if (!interactiveTour?.active) return;
    if (activeInteractiveTourStep?.id !== "edit-part") return;
    if (simRightTab === "params") return;
    setSimRightTab("params");
  }, [activeInteractiveTourStep?.id, interactiveTour?.active, setSimRightTab, simRightTab]);
  const setActiveLessonStep = useCallback((nextIndex) => {
    setWorkbenchLessonProgress((current) => ({
      ...(current && typeof current === "object" ? current : {}),
      [activeSimulationId]: Math.max(0, Number(nextIndex) || 0),
    }));
  }, [activeSimulationId, setWorkbenchLessonProgress]);
  const simulationTreeItems = useMemo(() => ([
    {
      id: "model",
      title: "Model",
      detail: activeSimulation?.title || "Simulation model",
      lines: [
        "Shared OpenMAT session",
        surfaceConfig ? "3D surface attached" : "Scene viewport active",
        `${liveSimElements.length} authored element${liveSimElements.length === 1 ? "" : "s"}`,
        `${activeConstraints.length} assembly constraint${activeConstraints.length === 1 ? "" : "s"}`,
        `${derivedMechanicalModel.summary.bodyCount} bodies • ${derivedMechanicalModel.summary.springCount} springs`,
      ],
    },
    {
      id: "inputs",
      title: "Inputs",
      detail: `${controlSpecs.length} interactive parameter${controlSpecs.length === 1 ? "" : "s"}`,
      lines: controlSpecs.length
        ? controlSpecs.slice(0, 4).map((control) => `${control.name}: ${control.type}`)
        : ["Run the lab to populate control inputs"],
    },
    {
      id: "solver",
      title: "Solver",
      detail: "Local browser engine",
      lines: [
        "MATLAB-like preprocessing",
        "Numerics + plotting on the same run cycle",
      ],
    },
    {
      id: "results",
      title: "Results",
      detail: `${displayWorkspaceItems.length} workspace variable${displayWorkspaceItems.length === 1 ? "" : "s"}`,
      lines: displayWorkspaceItems.length
        ? displayWorkspaceItems.slice(0, 4).map((item) => `${item.name}: ${item.preview}`)
        : derivedMechanicalModel.workspace.length
          ? derivedMechanicalModel.workspace.slice(0, 4).map((item) => `${item.name}: ${item.value}`)
          : ["No results yet"],
    },
    {
      id: "bridge",
      title: "Bridge",
      detail: "Script + console workflow",
      lines: [
        "Use the lower bridge to edit code",
        "Promote console experiments back into the script",
      ],
    },
  ]), [activeConstraints.length, activeSimulation?.title, controlSpecs, derivedMechanicalModel, displayWorkspaceItems, liveSimElements.length, surfaceConfig]);

  useEffect(() => {
    if (!displayedSimElements.some((element) => element.id === selectedSimElementId)) {
      setSelectedSimElementId("");
      setSelectedAttachmentId("");
      setPendingMateSource(null);
    }
  }, [displayedSimElements, selectedSimElementId]);

  useEffect(() => {
    if (!displayWorkspaceItems.length) {
      setSelectedVariable(null);
      return;
    }
    setSelectedVariable((current) =>
      displayWorkspaceItems.find((item) => item.name === current?.name) || current || displayWorkspaceItems[0] || null,
    );
  }, [displayWorkspaceItems]);

  const updateSimulationElements = useCallback((updater) => {
    setSimGeometryStore((current) => {
      const currentItems = current[activeSimulationId] || [];
      const nextItems = updater(currentItems);
      if (nextItems === currentItems) {
        return current;
      }
      return { ...current, [activeSimulationId]: nextItems };
    });
  }, [activeSimulationId, setSimGeometryStore]);

  useEffect(() => {
    if (typeof window === "undefined" || workspaceMode !== "sim") return undefined;
    let lastRaw = window.localStorage.getItem("oc-pad-shapes") || "";
    const sync = () => {
      const nextRaw = window.localStorage.getItem("oc-pad-shapes") || "";
      if (nextRaw === lastRaw) return;
      lastRaw = nextRaw;
      try {
        const parsed = nextRaw ? JSON.parse(nextRaw) : [];
        if (!Array.isArray(parsed)) return;
        updateSimulationElements((items) =>
          items.map((element) => {
            const shapeId = element?.source?.kind === "scratch" && element?.source?.linked ? element.source.shapeId : null;
            if (!shapeId) return element;
            const shape = parsed.find((entry) => entry?.id === shapeId);
            return shape ? convertScratchShapeToSimElement(shape, element) : element;
          }),
        );
      } catch {
        // Ignore malformed scratch storage and leave the current scene intact.
      }
    };
    const interval = window.setInterval(sync, 1200);
    window.addEventListener("storage", sync);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("storage", sync);
    };
  }, [updateSimulationElements, workspaceMode]);

  useEffect(() => {
    if (workspaceMode !== "sim") return;
    if (hasInitializedSimGeometry) return;
    if (!workspaceItems.length) return;
    const guided = buildGuidedSceneElements(activeSimulation, workspaceItems, C);
    if (!guided.length) return;
    updateSimulationElements(() => guided);
  }, [C, activeSimulation, hasInitializedSimGeometry, updateSimulationElements, workspaceItems, workspaceMode]);

  useEffect(() => {
    if (workspaceMode !== "sim") return;
    if (!workspaceItems.length) return;
    const guided = buildGuidedSceneElements(activeSimulation, workspaceItems, C);
    if (!guided.length) return;
    const guidedById = new Map(guided.map((element) => [element.id, element]));
    updateSimulationElements((items) => {
      let changed = false;
      const nextItems = items.map((element) => {
        if (element?.source?.kind !== "guided" || !element?.source?.linked) return element;
        const nextGuided = guidedById.get(element.id);
        if (!nextGuided) return element;
        const merged = {
          ...nextGuided,
          name: element.name || nextGuided.name,
          role: element.role || nextGuided.role,
          source: element.source,
        };
        if (!simulationElementsEqual(element, merged)) {
          changed = true;
          return merged;
        }
        return element;
      });
      return changed ? nextItems : items;
    });
  }, [C, activeSimulation, updateSimulationElements, workspaceItems, workspaceMode]);

  const addSimulationElement = useCallback((type) => {
    const next = createSimElement(type);
    updateSimulationElements((items) => [...items, next]);
    setSelectedSimElementId(next.id);
    setSelectedAttachmentId("");
  }, [updateSimulationElements]);

  const updateSelectedSimulationElement = useCallback((field, value) => {
    if (!selectedSimElementId) return;
    const schemaField = selectedSimElementPropertySchema.find((item) => item.field === field);
    updateSimulationElements((items) =>
      items.map((element) => {
        if (element.id !== selectedSimElementId) return element;
        return { ...element, [field]: schemaField?.type === "number" ? Number(value) : value };
      }),
    );
    markInteractiveTourAction("edit-part");
  }, [markInteractiveTourAction, selectedSimElementId, selectedSimElementPropertySchema, updateSimulationElements]);

  const updateSelectedSimulationSliderValue = useCallback((field, nextValue, config) => {
    const min = Number(config?.min ?? nextValue);
    const max = Number(config?.max ?? nextValue);
    const step = Number(config?.step ?? 0);
    const clamped = clampValue(Number(nextValue), min, max);
    const snapped = step > 0
      ? Number((Math.round((clamped - min) / step) * step + min).toFixed(6))
      : clamped;
    updateSelectedSimulationElement(field, snapped);
  }, [updateSelectedSimulationElement]);

  const convertSelectedSimulationElement = useCallback((role) => {
    if (!selectedSimElementId) return;
    updateSimulationElements((items) =>
      items.map((element) => element.id === selectedSimElementId ? {
        ...element,
        role,
        name:
          role === "mass" ? "Mass" :
          role === "spring" ? "Spring" :
          role === "anchor" ? "Anchor" :
          role === "support" ? "Support" :
          role === "force" ? "Force" :
          "Rod",
      } : element),
    );
  }, [selectedSimElementId, updateSimulationElements]);

  const deleteSelectedSimulationElement = useCallback(() => {
    if (!selectedSimElementId) return;
    updateSimulationElements((items) => items.filter((element) => element.id !== selectedSimElementId));
    setSimConstraintStore((current) => {
      const nextConstraints = (current?.[activeSimulationId] || []).filter((constraint) =>
        constraint.sourceElementId !== selectedSimElementId && constraint.targetElementId !== selectedSimElementId,
      );
      if (nextConstraints.length === (current?.[activeSimulationId] || []).length) return current;
      return { ...(current && typeof current === "object" ? current : {}), [activeSimulationId]: nextConstraints };
    });
    setSelectedSimElementId("");
    setSelectedAttachmentId("");
  }, [activeSimulationId, selectedSimElementId, setSimConstraintStore, updateSimulationElements]);

  const createJointFromAttachment = useCallback(() => {
    if (!selectedAttachment) return;
    const next = {
      id: `sim-point-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: "point",
      role: "anchor",
      name: `${selectedAttachment.label} Joint`,
      x: selectedAttachment.x,
      y: selectedAttachment.y,
      fill: C.amber,
    };
    updateSimulationElements((items) => [...items, next]);
    setSelectedSimElementId(next.id);
    setSelectedAttachmentId("");
  }, [C.amber, selectedAttachment, updateSimulationElements]);

  const beginMateFromSelectedAttachment = useCallback(() => {
    if (!selectedSimElementId || !selectedAttachmentId) return;
    setPendingMateSource({ elementId: selectedSimElementId, attachmentId: selectedAttachmentId });
  }, [selectedAttachmentId, selectedSimElementId]);

  const cancelPendingMate = useCallback(() => {
    setPendingMateSource(null);
  }, []);

  const completeMateToAttachment = useCallback((targetElementId, targetAttachmentId) => {
    if (!pendingMateSource || !targetElementId || !targetAttachmentId) return;
    if (pendingMateSource.elementId === targetElementId) return;
    updateSimulationElements((items) => {
      const sourceElement = items.find((element) => element.id === pendingMateSource.elementId);
      const targetElement = items.find((element) => element.id === targetElementId);
      if (!sourceElement || !targetElement) return items;
      const targetPoint = getSimElementAttachmentPoints(targetElement).find((point) => point.id === targetAttachmentId);
      if (!targetPoint) return items;
      return items.map((element) =>
        element.id === pendingMateSource.elementId
          ? updateElementFromAttachmentDrag(element, pendingMateSource.attachmentId, targetPoint.x, targetPoint.y)
          : element,
      );
    });
    setSelectedSimElementId(pendingMateSource.elementId);
    setSelectedAttachmentId("");
    setPendingMateSource(null);
    setSimRightTab("properties");
    const nextConstraint = createMateConstraint(
      pendingMateSource.elementId,
      pendingMateSource.attachmentId,
      targetElementId,
      targetAttachmentId,
    );
    setSimConstraintStore((current) => {
      const next = [...(current?.[activeSimulationId] || []).filter((constraint) =>
        !(
          constraint.type === "mate"
          && constraint.sourceElementId === nextConstraint.sourceElementId
          && constraint.sourceAttachmentId === nextConstraint.sourceAttachmentId
        )
      ), nextConstraint];
      return { ...(current && typeof current === "object" ? current : {}), [activeSimulationId]: next };
    });
  }, [activeSimulationId, pendingMateSource, setSimConstraintStore, updateSimulationElements]);

  const deleteConstraint = useCallback((constraintId) => {
    setSimConstraintStore((current) => {
      const nextConstraints = (current?.[activeSimulationId] || []).filter((constraint) => constraint.id !== constraintId);
      if (nextConstraints.length === (current?.[activeSimulationId] || []).length) return current;
      return { ...(current && typeof current === "object" ? current : {}), [activeSimulationId]: nextConstraints };
    });
  }, [activeSimulationId, setSimConstraintStore]);

  const openScratchGeometryTool = useCallback(() => {
    if (typeof window === "undefined") return;
    window.dispatchEvent(new CustomEvent("oc-open-scratchpad", { detail: { mode: "geo", tool: "select" } }));
    setOutput("ScratchPad opened in Geo Select mode. Pick one shape, then click Send to OpenMAT.");
  }, []);

  const importScratchGeometry = useCallback(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem("oc-pad-shapes");
      const selectedShapeId = window.localStorage.getItem("oc-pad-selected-shape-id");
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed) || !parsed.length) {
        window.dispatchEvent(new CustomEvent("oc-open-scratchpad", { detail: { mode: "geo", tool: "select" } }));
        setOutput("No scratchpad geometry found yet. ScratchPad was opened so you can draw or select a shape.");
        return;
      }
      if (!selectedShapeId) {
        window.dispatchEvent(new CustomEvent("oc-open-scratchpad", { detail: { mode: "geo", tool: "select" } }));
        setOutput("No ScratchPad geometry is selected. ScratchPad was opened so you can select one shape in Geo mode, then import it here.");
        return;
      }
      const selectedShape = parsed.find((shape) => String(shape?.id) === String(selectedShapeId));
      if (!selectedShape) {
        window.dispatchEvent(new CustomEvent("oc-open-scratchpad", { detail: { mode: "geo", tool: "select" } }));
        setOutput("The selected ScratchPad shape was not found. ScratchPad was opened so you can re-select it and try again.");
        return;
      }
      let importedElement = convertScratchShapeToSimElement(selectedShape);
      if (!importedElement) {
        setOutput("The selected ScratchPad shape could not be converted into simulation geometry.");
        return;
      }
      const targetElement = selectedSimElementId
        ? authoredSimElements.find((element) => element.id === selectedSimElementId) || null
        : null;
      if (targetElement) {
        importedElement = alignSimulationElementToTarget(
          convertScratchShapeToSimElement(selectedShape, targetElement),
          targetElement,
        );
        updateSimulationElements((items) =>
          items.map((element) => (element.id === targetElement.id ? importedElement : element)),
        );
      } else {
        importedElement = centerSimulationElements([importedElement])[0];
        updateSimulationElements((items) => [...items, importedElement]);
      }
      setSelectedSimElementId(importedElement.id);
      setSelectedAttachmentId("");
      setSimLeftTab("geometry");
      setSimRightTab("properties");
      setOutput(
        targetElement
          ? `Replaced "${targetElement.name}" with the selected ScratchPad geometry.`
          : "Imported the selected ScratchPad shape into the center of the simulation scene.",
      );
    } catch (error) {
      setOutput(`Error: ${error.message}`);
    }
  }, [authoredSimElements, selectedSimElementId, updateSimulationElements]);

  const syncScratchGeometry = useCallback(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem("oc-pad-shapes");
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) {
        setOutput("Scratch geometry store is not available.");
        return;
      }
      let synced = 0;
      updateSimulationElements((items) =>
        items.map((element) => {
          const shapeId = element?.source?.kind === "scratch" && element?.source?.linked ? element.source.shapeId : null;
          if (!shapeId) return element;
          const shape = parsed.find((entry) => entry?.id === shapeId);
          if (!shape) return element;
          synced += 1;
          return convertScratchShapeToSimElement(shape, element);
        }),
      );
      setOutput(
        synced
          ? `Synced ${synced} linked scratch shape${synced === 1 ? "" : "s"} into the current simulation scene.`
          : "No linked scratch geometry was found in the current scene.",
      );
    } catch (error) {
      setOutput(`Error: ${error.message}`);
    }
  }, [updateSimulationElements]);

  useEffect(() => {
    const handleExport = () => {
      importScratchGeometry();
    };
    window.addEventListener("oc-export-scratch-geometry", handleExport);
    return () => window.removeEventListener("oc-export-scratch-geometry", handleExport);
  }, [importScratchGeometry]);

  const loadGuidedScenePrimitives = useCallback(() => {
    const guided = buildGuidedSceneElements(activeSimulation, workspaceItems, C);
    if (!guided.length) {
      setOutput("No guided scene primitives are available for this simulation yet.");
      return;
    }
    updateSimulationElements(() => guided);
    setSelectedSimElementId(guided[0].id);
    setSelectedAttachmentId("");
    setSimLeftTab("geometry");
    setSimRightTab("properties");
    setOutput(`Loaded ${guided.length} guided scene primitive${guided.length === 1 ? "" : "s"} for ${activeSimulation.title}.`);
  }, [C, activeSimulation, updateSimulationElements, workspaceItems]);

  const revertSimulationScene = useCallback(() => {
    const guided = buildGuidedSceneElements(activeSimulation, workspaceItems, C);
    if (!guided.length) {
      setOutput("No default guided scene is available to reload for this workbench.");
      return;
    }
    updateSimulationElements(() => guided);
    setSelectedSimElementId(guided[0]?.id || "");
    setSelectedAttachmentId("");
    setPendingMateSource(null);
    setSimLeftTab("geometry");
    setSimRightTab("properties");
    setOutput(`Reloaded the default ${activeSimulation.title} scene and cleared custom edits to this workbench geometry.`);
    markInteractiveTourAction("reload-lab");
  }, [C, activeSimulation, markInteractiveTourAction, updateSimulationElements, workspaceItems]);

  const openSelectedElementInScratchPad = useCallback((elementId) => {
    if (typeof window === "undefined") return;
    const element = authoredSimElements.find((entry) => entry.id === elementId);
    if (!element) return;
    const scratchShape = convertSimElementToScratchShape(element);
    if (!scratchShape) {
      setOutput("This scene object cannot be edited in ScratchPad yet. Try lines, rectangles, circles, polygons, or points.");
      return;
    }
    try {
      const raw = window.localStorage.getItem("oc-pad-shapes");
      const existing = raw ? JSON.parse(raw) : [];
      const nextShapes = Array.isArray(existing) ? [...existing, scratchShape] : [scratchShape];
      window.localStorage.setItem("oc-pad-shapes", JSON.stringify(nextShapes));
      window.localStorage.setItem("oc-pad-selected-shape-id", String(scratchShape.id));
      window.dispatchEvent(new CustomEvent("oc-open-scratchpad", { detail: { mode: "geo", tool: "select" } }));
      setOutput(`Opened ${element.name} in ScratchPad. Edit it there, then Send to OpenMAT to replace or import it back.`);
    } catch {
      setOutput("Could not open this scene object in ScratchPad.");
    }
  }, [authoredSimElements]);

  const dragSimulationAttachment = useCallback((attachmentId, x, y) => {
    const ownerId = authoredSimElements.find((element) => attachmentId.startsWith(`${element.id}-`))?.id;
    if (!ownerId) return;
    updateSimulationElements((items) =>
      items.map((element) => element.id === ownerId ? updateElementFromAttachmentDrag(element, attachmentId, x, y) : element),
    );
  }, [authoredSimElements, updateSimulationElements]);
  const simulationMetricCards = useMemo(() => {
    const workspaceCards = displayWorkspaceItems
      .filter((item) => typeof item.value === "number" || (Array.isArray(item.value) && item.value.length <= 4))
      .slice(0, 4);
    if (workspaceCards.length) return workspaceCards;
    return [
      {
        name: "Bodies",
        preview: String(derivedMechanicalModel.summary.bodyCount),
        className: "model",
        size: [1, 1],
        bytes: 0,
      },
      {
        name: "Springs",
        preview: String(derivedMechanicalModel.summary.springCount),
        className: "model",
        size: [1, 1],
        bytes: 0,
      },
      {
        name: "Total Mass",
        preview: String(derivedMechanicalModel.summary.totalMass),
        className: "model",
        size: [1, 1],
        bytes: 0,
      },
      {
        name: "Total Force",
        preview: String(derivedMechanicalModel.summary.totalForceMagnitude),
        className: "model",
        size: [1, 1],
        bytes: 0,
      },
    ];
  }, [derivedMechanicalModel, displayWorkspaceItems]);
  const parameterStudyControls = useMemo(
    () => controlSpecs.filter((control) => typeof control.min === "number" && typeof control.max === "number" && control.type !== "animate"),
    [controlSpecs],
  );
  const numericWorkspaceOutputs = useMemo(
    () => displayWorkspaceItems.filter((item) => typeof extractNumericValue(item.value) === "number"),
    [displayWorkspaceItems],
  );
  const parameterStudyReady = parameterStudyControls.length > 0 && numericWorkspaceOutputs.length > 0;

  const captureRecoverySnapshot = useCallback((reason) => {
    setRecoverySnapshot(
      buildRecoverySnapshot({
        documents,
        activeDocumentId,
        browserTab,
        workspaceTab,
        controlValues,
        reason,
      }),
    );
  }, [activeDocumentId, browserTab, controlValues, documents, setRecoverySnapshot, workspaceTab]);

  const setCode = useCallback((value) => {
    if (!activeDocument) return;
    setDocuments((current) =>
      current.map((doc) => {
        if (doc.id !== activeDocument.id) return doc;
        const nextCode = value instanceof Function ? value(doc.code) : value;
        return { ...doc, code: String(nextCode ?? "") };
      }),
    );
  }, [activeDocument, setDocuments]);


  const workspaceTabs = [
    { id: "plot", label: "Figure", icon: LineChart },
    { id: "console", label: "Console", icon: Rows3 },
    { id: "workspace", label: "Workspace", icon: Waves },
    ...(interfaceLevel === "advanced" ? [
      { id: "reference", label: "Reference", icon: Sigma },
      { id: "normalized", label: "Normalized", icon: Cpu },
    ] : []),
  ];
  const browserTabs = [
    { id: "examples", label: interfaceLevel === "guided" ? "Learn" : "Examples" },
    { id: "functions", label: "Functions" },
    ...(interfaceLevel === "advanced" ? [
      { id: "benchmarks", label: "Benchmarks" },
      { id: "notes", label: "Notes" },
    ] : []),
  ];
  const filteredHelpSections = useMemo(() => {
    const query = functionQuery.trim().toLowerCase();
    if (!query) return OPENMAT_HELP_SECTIONS;
    return OPENMAT_HELP_SECTIONS
      .map((section) => ({
        ...section,
        lines: section.lines.filter((line) => `${section.title} ${line}`.toLowerCase().includes(query)),
      }))
      .filter((section) => section.lines.length > 0);
  }, [functionQuery]);

  useEffect(() => {
    if (interfaceLevel !== "guided") return;
    if (browserTab === "benchmarks" || browserTab === "notes") setBrowserTab("examples");
    if (workspaceTab === "reference" || workspaceTab === "normalized") setWorkspaceTab("plot");
  }, [browserTab, interfaceLevel, setBrowserTab, setWorkspaceTab, workspaceTab]);
  const workspaceOverview = useMemo(() => {
    const bytes = displayWorkspaceItems.reduce((sum, item) => sum + Number(item.bytes || 0), 0);
    const matrixCount = displayWorkspaceItems.filter((item) => Array.isArray(item.value)).length;
    const scalarCount = displayWorkspaceItems.filter((item) => !Array.isArray(item.value)).length;
    return {
      variableCount: displayWorkspaceItems.length,
      matrixCount,
      scalarCount,
      bytes,
    };
  }, [displayWorkspaceItems]);
  const selectedVariableMatrixSummary = useMemo(() => {
    if (!selectedVariable || !Array.isArray(selectedVariable.value)) return null;
    try {
      return summarizeMatrix(selectedVariable.value);
    } catch {
      return null;
    }
  }, [selectedVariable]);
  const benchmarkShowcases = useMemo(
    () =>
      SIMULATION_WORKSPACES
        .filter((workspace) => getWorkbenchEnrichment(workspace.id)?.benchmarks?.length)
        .map((workspace) => ({
          id: workspace.id,
          title: workspace.title,
          summary: workspace.summary,
          benchmarkCount: getWorkbenchEnrichment(workspace.id)?.benchmarks?.length || 0,
          solverLabel: getWorkbenchEnrichment(workspace.id)?.solver?.label || "Guided workbench",
        })),
    [],
  );
  const featuredExampleShowcase = useMemo(
    () => OPENMAT_SHOWCASE_EXAMPLE_IDS.map((id) => exampleMap[id]).filter(Boolean),
    [exampleMap],
  );
  const featuredExampleIds = useMemo(
    () => new Set(OPENMAT_SHOWCASE_EXAMPLE_IDS),
    [],
  );
  const browserExampleList = useMemo(
    () => EXAMPLES.filter((example) => !featuredExampleIds.has(example.id)),
    [featuredExampleIds],
  );
  const crowdedTabs = documents.length >= 6;
  const interactionModelItems = [
    "Editor tabs store saved scripts, examples, and labs.",
    "Run executes the active script and refreshes Figure, Workspace, and Console together.",
    "Console is for one-line experiments against the current workspace, not for editing files.",
    "Promote to Script copies the last useful console command into the active script tab.",
    "Workspace shows the current live variables that simulation and plotting tools build on.",
    "Simulation Mode wraps the same session with guided models, prompts, and lab workflow.",
  ];
  const hasWorkspaceContext = displayWorkspaceItems.length > 0;
  const sessionSummary = [
    `${documents.length} script tab${documents.length === 1 ? "" : "s"}`,
    `${displayWorkspaceItems.length} workspace variable${displayWorkspaceItems.length === 1 ? "" : "s"}`,
    `${commandHistory.length} console command${commandHistory.length === 1 ? "" : "s"} saved`,
  ];
  const helpMarkdown = openMatGuide;

  const clearRunState = useCallback(() => {
    setOutput("");
    setLastRunReport(null);
    setFigureJson(null);
    setBaseFigureJson(null);
    setSurfaceConfig(null);
    setPlotKind("2d");
    setControlSpecs([]);
    setControlValues({});
    setControlPlayback({});
    setLastConsoleCommand("");
    setIsPlotWindowOpen(false);
    setNormalizedPreview("");
    setWorkspaceItems([]);
    setSelectedVariable(null);
  }, [setControlPlayback, setControlValues]);

  const restoreRecoverySnapshot = useCallback(() => {
    const importedDocuments = normalizeImportedDocuments(recoverySnapshot?.documents);
    if (!importedDocuments) return;
    setDocuments(importedDocuments);
    const importedActiveId =
      typeof recoverySnapshot?.activeDocumentId === "string"
      && importedDocuments.some((doc) => doc.id === recoverySnapshot.activeDocumentId)
        ? recoverySnapshot.activeDocumentId
        : importedDocuments[0].id;
    setActiveDocumentId(importedActiveId);
    if (typeof recoverySnapshot?.browserTab === "string") setBrowserTab(recoverySnapshot.browserTab);
    if (typeof recoverySnapshot?.workspaceTab === "string") setWorkspaceTab(recoverySnapshot.workspaceTab);
    clearRunState();
    setControlValues(
      recoverySnapshot?.controlValues && typeof recoverySnapshot.controlValues === "object"
        ? recoverySnapshot.controlValues
        : {},
    );
  }, [
    clearRunState,
    recoverySnapshot,
    setActiveDocumentId,
    setBrowserTab,
    setControlValues,
    setDocuments,
    setWorkspaceTab,
  ]);

  const applyExecutionResult = useCallback((result, source, nextControlValues, commandLabel = "") => {
      const normalized = source
        .split(/\r?\n/)
        .map((line) => normalizeOpenMatLine(line.replace(/;\s*$/, ""), new Set()))
        .filter(Boolean)
        .join("\n");
      setNormalizedPreview(normalized);
      const consoleOutput = commandLabel
        ? `>> ${commandLabel}\n${result.output || "No output."}`
        : result.output;
      setOutput(consoleOutput);
      setFigureJson(result.figureJson);
      setBaseFigureJson(result.figureJson);
      setSurfaceConfig(result.plot3DRequest || null);
      setControlSpecs((current) => {
        const incoming = result.controls || [];
        if (
          current.length === incoming.length &&
          current.every((c, i) => c.name === incoming[i].name && c.type === incoming[i].type)
        ) {
          return current;
        }
        return incoming;
      });
      setControlValues((current) => {
        const merged = { ...current };
        (result.controls || []).forEach((control) => {
          merged[control.name] = Object.prototype.hasOwnProperty.call(nextControlValues, control.name)
            ? nextControlValues[control.name]
            : control.value;
        });
        return merged;
      });
      setControlPlayback((current) => {
        const incoming = result.controls || [];
        const animateControls = incoming.filter((c) => c.type === "animate");
        const allMatch =
          Object.keys(current).length === animateControls.length &&
          animateControls.every((c) => c.name in current);
        if (allMatch) return current;
        const next = {};
        animateControls.forEach((control) => {
          next[control.name] = {
            playing: current[control.name]?.playing ?? false,
          };
        });
        return next;
      });
      if (result.plot3DRequest) {
        setPlotKind("3d");
      } else if (result.figureJson) {
        setPlotKind("2d");
      } else {
        setPlotKind("2d");
      }
      setWorkspaceItems(result.workspace || []);
      setSelectedVariable((current) =>
        result.workspace?.find((item) => item.name === current?.name) ||
        result.workspace?.[0] ||
        null,
      );
      setLastRunReport({
        status: "ok",
        source: commandLabel ? "console" : "script",
        executedAt: new Date().toISOString(),
        variableCount: result.workspace?.length || 0,
        controlCount: result.controls?.length || 0,
        figureKind: result.plot3DRequest ? "3d" : result.figureJson ? "2d" : "none",
        outputPreview: String(result.output || "No output.").slice(0, 240),
        compatibilityWarnings: result.compatibilityWarnings || [],
      });
      setWorkspaceTab((current) => {
        const hasFigureOutput = Boolean(result.figureJson || result.plot3DRequest);
        const desired = hasFigureOutput ? "plot" : result.workspace?.length ? "workspace" : "console";
        return current === desired ? current : desired;
      });
      setLastConsoleCommand(commandLabel);
      window.dispatchEvent(new CustomEvent("openmat:run", { detail: result }));
    }, [setControlPlayback, setControlValues, setWorkspaceTab]);

  // Files a script wrote (writematrix, save, fprintf to a file) become tabs, like files on disk:
  // the next run can read them, and Export downloads them.
  const keepWrittenFiles = useCallback((result) => {
    const written = result?.files && typeof result.files === "object" ? result.files : {};
    const names = Object.keys(written);
    if (!names.length) return;
    setDocuments((current) => upsertDocuments(current, written, createOpenMatDocument));
    setOutput((current) => `${current ? `${current}\n\n` : ""}Wrote ${names.join(", ")} (open as ${names.length === 1 ? "a tab" : "tabs"}).`);
  }, [setDocuments]);

  const runCode = useCallback((requestedControlValues) => {
    // a data tab (loads.csv) is read by scripts, not run
    if (isDataFile(activeDocument?.name || "")) {
      setOutput(`${activeDocument.name} is a data file: scripts read it (for example readmatrix('${activeDocument.name}')). Pick a .m tab to run.`);
      setWorkspaceTab("console");
      return;
    }
    // onClick={runCode} hands over a click event, not control values
    const nextControlValues =
      requestedControlValues && typeof requestedControlValues === "object" && !("nativeEvent" in requestedControlValues)
        ? requestedControlValues
        : controlValues;
    const options = {
      extensions: listOpenMatExtensions(),
      controlValues: nextControlValues,
      // the other tabs are the project: function files found by name, data files by path
      files: projectFilesFor(documents, activeDocument?.id),
      fileName: activeDocument?.name || "untitled.m",
    };
    const succeed = (result) => {
      applyExecutionResult(result, code, nextControlValues, "");
      keepWrittenFiles(result);
      markInteractiveTourAction("run-workbench");
    };
    const scrollToOutput = () => requestAnimationFrame(() => {
      outputRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    if (backgroundRunner.usesWorker(options)) {
      // "script" key: while a run is going, only the newest slider position waits for its turn
      backgroundRunner.run(code, options, "script")
        .then(succeed, (error) => {
          if (error.superseded) return;
          if (error.stopped) { setOutput(withStoppedNote(error.output)); setWorkspaceTab("console"); return; }
          fail(error);
        })
        .finally(scrollToOutput);
      return;
    }
    setRunning(true);
    try {
      succeed(executeScript(code, options));
    } catch (error) {
      fail(error);
    } finally {
      setRunning(false);
      scrollToOutput();
    }

    function fail(error) {
      setOutput(`Error: ${error.message}`);
      setLastRunReport({
        status: "error",
        source: "script",
        executedAt: new Date().toISOString(),
        variableCount: 0,
        controlCount: 0,
        figureKind: "none",
        outputPreview: String(error.message || "Unknown error"),
        compatibilityWarnings: detectMatlabCompatibilityWarnings(code),
      });
      setFigureJson(null);
      setBaseFigureJson(null);
      setIsPlotWindowOpen(false);
      setSurfaceConfig(null);
      setPlotKind("2d");
      setControlSpecs([]);
      setControlPlayback({});
      setLastConsoleCommand("");
      setWorkspaceItems([]);
      setSelectedVariable(null);
      setWorkspaceTab("console");
    }
  }, [activeDocument, applyExecutionResult, backgroundRunner, code, controlValues, documents, keepWrittenFiles, markInteractiveTourAction, setControlPlayback, setControlValues, setWorkspaceTab]);

  useEffect(() => {
    if (pendingAutoRunDocumentIdRef.current !== activeDocumentId) return;
    pendingAutoRunDocumentIdRef.current = null;
    runCode();
  }, [activeDocumentId, runCode]);

  useEffect(() => {
    setBenchmarkResults([]);
    setParameterStudyResults([]);
  }, [activeSimulationId]);

  const refreshSimulationModel = useCallback(() => {
    runCode();
    setOutput(`Refreshed ${activeSimulation.title} from the current script, sliders, and scene state.`);
  }, [activeSimulation.title, runCode]);

  const applyWorkbenchPreset = useCallback((preset) => {
    if (!preset?.controlOverrides) return;
    const nextValues = { ...controlValuesRef.current, ...preset.controlOverrides };
    setControlValues(nextValues);
    setSimRightTab("params");
    runCode(nextValues);
    setOutput(`Applied ${preset.label} to ${activeSimulation.title}.`);
  }, [activeSimulation.title, runCode, setControlValues, setSimRightTab]);

  const saveCurrentWorkbenchPreset = useCallback(() => {
    const snapshot = {};
    controlSpecs.forEach((control) => {
      snapshot[control.name] = Object.prototype.hasOwnProperty.call(controlValuesRef.current, control.name)
        ? Number(controlValuesRef.current[control.name])
        : control.value;
    });
    const nextPreset = {
      id: `custom-${Date.now()}`,
      label: `Custom ${activeCustomPresets.length + 1}`,
      description: `Saved from the current ${activeSimulation.title} control state.`,
      controlOverrides: snapshot,
    };
    setWorkbenchPresetStore((current) => ({
      ...(current && typeof current === "object" ? current : {}),
      [activeSimulationId]: [...activeCustomPresets, nextPreset],
    }));
    setOutput(`Saved a custom preset for ${activeSimulation.title}.`);
  }, [activeCustomPresets, activeSimulation.title, activeSimulationId, controlSpecs, setWorkbenchPresetStore]);

  const removeWorkbenchPreset = useCallback((presetId) => {
    setWorkbenchPresetStore((current) => ({
      ...(current && typeof current === "object" ? current : {}),
      [activeSimulationId]: activeCustomPresets.filter((preset) => preset.id !== presetId),
    }));
    setOutput("Removed the custom preset.");
  }, [activeCustomPresets, activeSimulationId, setWorkbenchPresetStore]);

  const runBenchmarkSuite = useCallback(() => {
    const benchmarks = activeWorkbenchEnrichment?.benchmarks || [];
    if (!benchmarks.length) {
      setBenchmarkResults([]);
      setOutput(`No benchmark checks are defined yet for ${activeSimulation.title}.`);
      return;
    }
    const results = benchmarks.map((benchmark) => {
      try {
        const result = executeScript(code, {
          extensions: listOpenMatExtensions(),
          controlValues: { ...controlValuesRef.current, ...(benchmark.controlOverrides || {}) },
        });
        const checks = (benchmark.workspaceExpectations || []).map((expectation) => {
          const actual = findWorkspaceValue(result.workspace, expectation.name);
          const error = actual == null ? null : Math.abs(actual - expectation.expected);
          const pass = actual != null && error <= expectation.tolerance;
          return {
            ...expectation,
            actual,
            error,
            pass,
          };
        });
        return {
          ...benchmark,
          pass: checks.every((item) => item.pass),
          checks,
        };
      } catch (error) {
        return {
          ...benchmark,
          pass: false,
          checks: [],
          error: error.message,
        };
      }
    });
    setBenchmarkResults(results);
    setSimRightTab("results");
    setOutput(`Ran ${results.length} benchmark check${results.length === 1 ? "" : "s"} for ${activeSimulation.title}.`);
  }, [activeSimulation.title, activeWorkbenchEnrichment, code, setSimRightTab]);

  const updateParameterStudyConfig = useCallback((field, value) => {
    setParameterStudyStore((current) => ({
      ...(current && typeof current === "object" ? current : {}),
      [activeSimulationId]: {
        ...(current?.[activeSimulationId] && typeof current[activeSimulationId] === "object" ? current[activeSimulationId] : {}),
        [field]: value,
      },
    }));
  }, [activeSimulationId, setParameterStudyStore]);

  const runParameterStudy = useCallback(() => {
    const studyControlName = activeParameterStudy?.controlName || controlSpecs.find((control) => control.type !== "animate")?.name;
    const studyOutputName = activeParameterStudy?.outputName || displayWorkspaceItems.find((item) => typeof item.value === "number")?.name;
    const sampleCount = Math.max(3, Math.min(9, Number(activeParameterStudy?.sampleCount) || 5));
    const control = controlSpecs.find((entry) => entry.name === studyControlName);
    if (!control || !studyOutputName) {
      setOutput("Choose one numeric control and one numeric output before running a parameter study.");
      return;
    }
    const results = [];
    for (let index = 0; index < sampleCount; index += 1) {
      const value = sampleCount === 1
        ? control.min
        : control.min + ((control.max - control.min) * index) / (sampleCount - 1);
      try {
        const runResult = executeScript(code, {
          extensions: listOpenMatExtensions(),
          controlValues: {
            ...controlValuesRef.current,
            [studyControlName]: Number(value.toFixed(6)),
          },
        });
        const outputValue = findWorkspaceValue(runResult.workspace, studyOutputName);
        results.push({
          controlName: studyControlName,
          controlValue: Number(value.toFixed(6)),
          outputName: studyOutputName,
          outputValue,
          unit: getWorkspaceUnit(activeWorkbenchEnrichment, studyOutputName),
        });
      } catch {
        results.push({
          controlName: studyControlName,
          controlValue: Number(value.toFixed(6)),
          outputName: studyOutputName,
          outputValue: null,
          unit: getWorkspaceUnit(activeWorkbenchEnrichment, studyOutputName),
        });
      }
    }
    setParameterStudyResults(results);
    setSimRightTab("results");
    setOutput(`Ran a ${sampleCount}-point parameter study on ${studyControlName} -> ${studyOutputName}.`);
  }, [activeParameterStudy, activeWorkbenchEnrichment, code, controlSpecs, displayWorkspaceItems, setSimRightTab]);

  const runConsoleCommand = useCallback(() => {
    const command = commandInput.trim();
    if (!command) return;
    const source = command;
    const options = {
      extensions: listOpenMatExtensions(),
      controlValues,
      initialWorkspace: workspaceItems,
      files: projectFilesFor(documents, null),
    };
    const succeed = (result) => {
      applyExecutionResult(result, source, controlValues, command);
      keepWrittenFiles(result);
      setCommandHistory((current) => {
        const trimmed = current.filter((entry) => entry !== command);
        return [...trimmed.slice(-99), command];
      });
      setCommandHistoryIndex(-1);
      setCommandInput("");
      setWorkspaceTab(result.figureJson || result.plot3DRequest ? "plot" : result.workspace?.length ? "workspace" : "console");
    };
    const afterRun = () => requestAnimationFrame(() => {
      outputRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      consoleInputRef.current?.focus();
    });
    if (backgroundRunner.usesWorker(options)) {
      backgroundRunner.run(source, options)
        .then(succeed, (error) => {
          if (error.stopped) { setOutput(`>> ${command}\n${withStoppedNote(error.output)}`); setWorkspaceTab("console"); return; }
          fail(error);
        })
        .finally(afterRun);
      return;
    }
    setRunning(true);
    try {
      succeed(executeScript(source, options));
    } catch (error) {
      fail(error);
    } finally {
      setRunning(false);
      afterRun();
    }

    function fail(error) {
      setOutput(`>> ${command}\nError: ${error.message}`);
      setLastConsoleCommand(command);
      setLastRunReport({
        status: "error",
        source: "console",
        executedAt: new Date().toISOString(),
        variableCount: workspaceItems.length,
        controlCount: controlSpecs.length,
        figureKind: surfaceConfig ? "3d" : displayFigureJson ? "2d" : "none",
        outputPreview: String(error.message || "Unknown error"),
        compatibilityWarnings: detectMatlabCompatibilityWarnings(command),
      });
      setWorkspaceTab("console");
    }
  }, [
    applyExecutionResult,
    backgroundRunner,
    commandInput,
    controlSpecs.length,
    controlValues,
    displayFigureJson,
    documents,
    keepWrittenFiles,
    surfaceConfig,
    setCommandHistory,
    setWorkspaceTab,
    workspaceItems,
  ]);

  const insertLastCommandIntoScript = useCallback(() => {
    if (!lastConsoleCommand) return;
    setCode((prev) => `${prev}${prev.endsWith("\n") || !prev ? "" : "\n"}${lastConsoleCommand}\n`);
  }, [lastConsoleCommand, setCode]);

  const resetWorkspace = useCallback(() => {
    captureRecoverySnapshot("Reset workspace");
    const resetDocument = createOpenMatDocument("untitled.m", DEFAULT_CODE);
    setDocuments([resetDocument]);
    setActiveDocumentId(resetDocument.id);
    clearRunState();
  }, [captureRecoverySnapshot, clearRunState, setActiveDocumentId, setDocuments]);

  const loadExample = useCallback(
    (exampleId) => {
      const example = exampleMap[exampleId];
      if (!example) return;
      captureRecoverySnapshot(`Load example: ${example.label}`);
      const document = createOpenMatDocument(`${example.label}.m`, example.code);
      setDocuments((current) => [...current, document]);
      setActiveDocumentId(document.id);
      clearRunState();
    },
    [captureRecoverySnapshot, clearRunState, exampleMap, setActiveDocumentId, setDocuments],
  );
  const openExampleLibrary = useCallback((exampleId = "matlab-first-plot") => {
    setExampleLibraryInitialId(exampleId);
    setExampleLibraryOpen(true);
  }, []);
  const loadExampleFromLibrary = useCallback((exampleId) => {
    loadExample(exampleId);
    setExampleLibraryOpen(false);
    setWorkspaceMode("script");
    setBrowserTab("examples");
  }, [loadExample, setBrowserTab, setWorkspaceMode]);

  const handleTutorialAction = useCallback((card) => {
    if (!card?.action) return;
    if (card.action === "example" && card.exampleId) {
      loadExample(card.exampleId);
      return;
    }
    if (card.action === "help") {
      setHelpOpen(true);
      return;
    }
    setWorkspaceTab("reference");
  }, [loadExample, setWorkspaceTab]);

  const openSimulationWorkspace = useCallback((simulationId) => {
    const simulation = simulationMap[simulationId];
    const example = exampleMap[simulationId];
    if (!simulation || !example) return;
    setWorkspaceMode("sim");
    setActiveSimulationId(simulationId);
    setWorkbenchLessonProgress((current) => ({
      ...(current && typeof current === "object" ? current : {}),
      [simulationId]: 0,
    }));
    const existing = documents.find((doc) => doc.name === `${example.label}.m`);
    if (existing) {
      setActiveDocumentId(existing.id);
      pendingAutoRunDocumentIdRef.current = existing.id;
      return;
    }
    const document = createOpenMatDocument(`${example.label}.m`, example.code);
    setDocuments((current) => [...current, document]);
    setActiveDocumentId(document.id);
    pendingAutoRunDocumentIdRef.current = document.id;
    clearRunState();
  }, [
    clearRunState,
    documents,
    exampleMap,
    setWorkbenchLessonProgress,
    setActiveDocumentId,
    setActiveSimulationId,
    setDocuments,
    setWorkspaceMode,
    simulationMap,
  ]);

  const startInteractiveTour = useCallback((tourId = "spring-mass-basics") => {
    const tour = OPENMAT_INTERACTIVE_TOURS[tourId];
    if (!tour) return;
    openSimulationWorkspace(tour.simulationId);
    setSimRightTab("params");
    setInteractiveTour({
      active: true,
      id: tourId,
      stepIndex: 0,
      lastAction: "",
    });
  }, [openSimulationWorkspace, setInteractiveTour, setSimRightTab]);

  const exportWorkspace = useCallback(() => {
    const payload = {
      documents,
      activeDocumentId,
      browserTab,
      workspaceTab,
      workspaceMode,
      activeSimulationId,
      simGeometryStore,
      simConstraintStore,
      simLeftTab,
      simRightTab,
      workbenchLessonProgress,
      controlValues,
      workbenchPresetStore,
      parameterStudyStore,
      exportedAt: new Date().toISOString(),
      app: "OpenMAT",
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "openmat-session.json";
    link.click();
    URL.revokeObjectURL(url);
  }, [activeDocumentId, activeSimulationId, browserTab, controlValues, documents, parameterStudyStore, simConstraintStore, simGeometryStore, simLeftTab, simRightTab, workbenchLessonProgress, workbenchPresetStore, workspaceMode, workspaceTab]);

  const importWorkspace = useCallback((event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (loadEvent) => {
      try {
        captureRecoverySnapshot(`Import session: ${file.name}`);
        const parsed = JSON.parse(String(loadEvent.target?.result || "{}"));
        const importedDocuments = normalizeImportedDocuments(parsed.documents)
          || (typeof parsed.code === "string"
            ? [createOpenMatDocument("untitled.m", parsed.code)]
            : null);
        if (!importedDocuments) {
          throw new Error("No valid OpenMAT documents were found in this file.");
        }
        setDocuments(importedDocuments);
        const importedActiveId =
          typeof parsed.activeDocumentId === "string"
          && importedDocuments.some((doc) => doc.id === parsed.activeDocumentId)
            ? parsed.activeDocumentId
            : importedDocuments[0].id;
        setActiveDocumentId(importedActiveId);
        if (typeof parsed.browserTab === "string") setBrowserTab(parsed.browserTab);
        if (typeof parsed.workspaceTab === "string") setWorkspaceTab(parsed.workspaceTab);
        if (typeof parsed.workspaceMode === "string") setWorkspaceMode(parsed.workspaceMode);
        if (typeof parsed.activeSimulationId === "string") setActiveSimulationId(parsed.activeSimulationId);
        if (parsed.simGeometryStore && typeof parsed.simGeometryStore === "object") setSimGeometryStore(parsed.simGeometryStore);
        if (parsed.simConstraintStore && typeof parsed.simConstraintStore === "object") setSimConstraintStore(parsed.simConstraintStore);
        if (typeof parsed.simLeftTab === "string") setSimLeftTab(parsed.simLeftTab);
        if (typeof parsed.simRightTab === "string") setSimRightTab(parsed.simRightTab);
        if (parsed.workbenchLessonProgress && typeof parsed.workbenchLessonProgress === "object") {
          setWorkbenchLessonProgress(parsed.workbenchLessonProgress);
        }
        if (parsed.workbenchPresetStore && typeof parsed.workbenchPresetStore === "object") {
          setWorkbenchPresetStore(parsed.workbenchPresetStore);
        }
        if (parsed.parameterStudyStore && typeof parsed.parameterStudyStore === "object") {
          setParameterStudyStore(parsed.parameterStudyStore);
        }
        clearRunState();
        setControlValues(
          parsed.controlValues && typeof parsed.controlValues === "object" ? parsed.controlValues : {},
        );
      } catch (error) {
        setOutput(`Error: Could not import workspace. ${error.message}`);
        setWorkspaceTab("console");
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  }, [captureRecoverySnapshot, clearRunState, setActiveDocumentId, setActiveSimulationId, setBrowserTab, setControlPlayback, setControlValues, setDocuments, setParameterStudyStore, setSimConstraintStore, setSimGeometryStore, setSimLeftTab, setSimRightTab, setWorkbenchLessonProgress, setWorkbenchPresetStore, setWorkspaceMode, setWorkspaceTab]);

  const exportActiveDocument = useCallback(() => {
    if (!activeDocument) return;
    // download under the file's own name (lib/beam.m -> beam.m); data files keep their extension
    const name = String(activeDocument.name || "untitled.m").split("/").pop() || "untitled.m";
    const filename = name.endsWith(".m") || isDataFile(name) ? name : `${name}.m`;
    downloadTextFile(filename, activeDocument.code || "", isDataFile(name) ? "text/plain;charset=utf-8" : "text/x-matlab;charset=utf-8");
    setOutput(`Exported ${filename} from the active OpenMAT script tab.`);
  }, [activeDocument]);

  const exportSelectedVariableCsv = useCallback(() => {
    if (!selectedVariable) {
      setOutput("Select a workspace variable first, then export it as CSV.");
      setWorkspaceTab("workspace");
      return;
    }
    const csv = valueToCsv(selectedVariable.value);
    if (!csv) {
      setOutput(`Workspace variable ${selectedVariable.name} is empty or not tabular enough to export as CSV.`);
      setWorkspaceTab("workspace");
      return;
    }
    downloadTextFile(`${selectedVariable.name}.csv`, csv, "text/csv;charset=utf-8");
    setOutput(`Exported workspace variable ${selectedVariable.name} to CSV.`);
    setWorkspaceTab("workspace");
  }, [selectedVariable, setWorkspaceTab]);
  const applyMatlabClassroomFixes = useCallback(() => {
    const fixed = normalizeMatlabPaste(code);
    if (fixed === code) {
      setOutput("No MATLAB/ZyBooks cleanup was needed for the active script.");
      return;
    }
    setCode(fixed);
    setOutput("Applied OpenMAT classroom cleanup for pasted MATLAB syntax.");
    setWorkspaceTab("console");
  }, [code, setCode, setWorkspaceTab]);

  const importScriptOrData = useCallback((event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const ext = String(file.name || "").toLowerCase().split(".").pop();
    const reader = new FileReader();
    reader.onload = (loadEvent) => {
      try {
        captureRecoverySnapshot(`Import data/script: ${file.name}`);
        const raw = String(loadEvent.target?.result || "");
        if (ext === "m") {
          const document = createOpenMatDocument(file.name, raw);
          setDocuments((current) => [...current, document]);
          setActiveDocumentId(document.id);
          clearRunState();
          setOutput(`Imported MATLAB-style script ${file.name} into a new tab.`);
          return;
        }
        if (["csv", "tsv", "txt"].includes(ext)) {
          const rows = parseDelimitedRows(raw);
          if (!rows.length) {
            throw new Error("No numeric table rows were found in this file.");
          }
          const varName = String(file.name || "data")
            .replace(/\.[^.]+$/, "")
            .replace(/[^A-Za-z0-9_]+/g, "_")
            .replace(/^([^A-Za-z_])/, "_$1");
          const literal = tableToMatlabLiteral(rows);
          const previewPlot =
            rows[0]?.length >= 2
              ? `\n% Quick look\nplot(${varName}(:,1), ${varName}(:,2))\nxlabel('${varName} col 1')\nylabel('${varName} col 2')`
              : "";
          const codeText = `% Imported from ${file.name}\n${varName} = ${literal};\nrows = size(${varName}, 1)\ncols = size(${varName}, 2)${previewPlot}\n`;
          const document = createOpenMatDocument(`${varName}.m`, codeText);
          setDocuments((current) => [...current, document]);
          setActiveDocumentId(document.id);
          clearRunState();
          setOutput(`Imported ${file.name} as numeric data and created script ${varName}.m.`);
          return;
        }
        throw new Error("Supported imports here are .m, .csv, .tsv, and .txt.");
      } catch (error) {
        setOutput(`Error: Could not import ${file.name}. ${error.message}`);
        setWorkspaceTab("console");
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  }, [captureRecoverySnapshot, clearRunState, setActiveDocumentId, setDocuments, setWorkspaceTab]);

  // Open a project folder: its .m and data files become tabs (paths kept, e.g. lib/beam.m),
  // and the main script (main*.m, run*.m, else the shallowest script) becomes the active tab.
  const openProjectFolder = useCallback(async (event) => {
    // copy first: clearing the input (so the same folder can be picked again) empties its live file list
    const list = Array.from(event.target.files || []);
    event.target.value = "";
    if (!list?.length) return;
    try {
      const files = await readPickedFiles(list);
      const names = Object.keys(files);
      if (!names.length) {
        setOutput("That folder has no .m or data files (.csv, .txt, .dat, .tsv, .json, .mat).");
        setWorkspaceTab("console");
        return;
      }
      captureRecoverySnapshot(`Open folder (${names.length} files)`);
      const main = guessMain(files);
      let next = upsertDocuments(documents, files, createOpenMatDocument);
      setDocuments(next);
      const mainDoc = next.find((doc) => doc.name === (main ?? names[0]));
      if (mainDoc) setActiveDocumentId(mainDoc.id);
      clearRunState();
      setOutput(
        `Opened ${names.length} file${names.length === 1 ? "" : "s"} as tabs: ${names.sort().join(", ")}.\n` +
        (main ? `Main script: ${main}. Press Run.` : "No script found (only function or data files): open a script tab to run."),
      );
      setWorkspaceTab("console");
    } catch (error) {
      setOutput(`Error: Could not open the folder. ${error.message}`);
      setWorkspaceTab("console");
    }
  }, [captureRecoverySnapshot, clearRunState, documents, setActiveDocumentId, setDocuments, setWorkspaceTab]);

  const createNewDocument = useCallback(() => {
    const document = createOpenMatDocument(getNextUntitledName(documents), "");
    setDocuments((current) => [...current, document]);
    setActiveDocumentId(document.id);
    clearRunState();
  }, [clearRunState, documents, setActiveDocumentId, setDocuments]);

  const renameActiveDocument = useCallback(() => {
    if (!activeDocument) return;
    const nextName = window.prompt("Rename script", activeDocument.name);
    if (!nextName) return;
    const trimmed = nextName.trim();
    if (!trimmed) return;
    setDocuments((current) =>
      current.map((doc) => (doc.id === activeDocument.id ? { ...doc, name: trimmed } : doc)),
    );
  }, [activeDocument, setDocuments]);

  const switchDocument = useCallback((documentId) => {
    if (!documentId || documentId === activeDocumentId) return;
    setActiveDocumentId(documentId);
    clearRunState();
  }, [activeDocumentId, clearRunState, setActiveDocumentId]);

  const closeDocument = useCallback((documentId) => {
    if (!documentId) return;
    captureRecoverySnapshot("Close script tab");
    if (documents.length <= 1) {
      resetWorkspace();
      return;
    }
    const currentIndex = documents.findIndex((doc) => doc.id === documentId);
    const nextDocuments = documents.filter((doc) => doc.id !== documentId);
    const nextActive =
      activeDocumentId === documentId
        ? nextDocuments[Math.max(0, currentIndex - 1)]?.id || nextDocuments[0]?.id
        : activeDocumentId;
    setDocuments(nextDocuments);
    setActiveDocumentId(nextActive);
    if (activeDocumentId === documentId) {
      clearRunState();
    }
  }, [activeDocumentId, captureRecoverySnapshot, clearRunState, documents, resetWorkspace, setActiveDocumentId, setDocuments]);

  const figureMeta = useMemo(() => extractFigureMeta(displayFigureJson), [displayFigureJson]);
  const openMatTutorContext = useMemo(() => {
    const activeName = activeDocument?.name || "untitled.m";
    const docsExcerpt = [
      "OpenMAT is MATLAB-like for matrix and numeric labs, but it is not a full MATLAB runtime.",
      "Best fit: compact numeric scripts, plotting, interactive sliders, and browser-native 3D demos.",
      "Known gaps: toolbox parity, some desktop/file workflows, full figure styling, full colorbar/colormap/shading parity.",
      "When debugging, distinguish parser syntax issues from unsupported MATLAB features.",
    ].join(" ");
    return {
      id: `openmat-${activeDocument?.id || "workspace"}-${workspaceTab}-${lastRunReport?.source || "idle"}`,
      title: `OpenMAT Assistant · ${activeName}`,
      summary: "Help the user translate MATLAB ideas into working OpenMAT scripts using the current editor tab, output, and docs context.",
      docsExcerpt,
      activeCode: (code || "").slice(0, 6000),
      output: (output || "").slice(0, 4000),
      lastRunStatus: lastRunReport?.status || "idle",
      lastRunSource: lastRunReport?.source || "none",
      lastRunFigureKind: lastRunReport?.figureKind || (plotKind === "3d" ? "3d" : "none"),
      lastRunPreview: lastRunReport?.outputPreview || "No recent run preview captured yet.",
    };
  }, [activeDocument?.id, activeDocument?.name, workspaceTab, lastRunReport, code, output, plotKind]);

  useEffect(() => {
    stateRef.current = {
      documents,
      activeDocumentId,
      activeDocument,
      code,
      output,
      workspaceItems: displayWorkspaceItems,
      figureJson: displayFigureJson,
      recoverySnapshot,
      workspaceMode,
      activeSimulation,
    };
  }, [activeDocument, activeDocumentId, activeSimulation, code, displayFigureJson, displayWorkspaceItems, documents, output, recoverySnapshot, workspaceMode]);

  useEffect(() => {
    const api = {
      registerExtension: registerOpenMatExtension,
      unregisterExtension: unregisterOpenMatExtension,
      listExtensions: () => listOpenMatExtensions().map(({ name }) => name),
      run: (source) => executeScript(String(source ?? stateRef.current.code ?? ""), { extensions: listOpenMatExtensions() }),
      setCode: (nextCode) => setCode(String(nextCode ?? "")),
      appendCode: (snippet) => setCode((prev) => `${prev}${prev.endsWith("\n") ? "" : "\n"}${String(snippet ?? "")}`),
      createDocument: (name = null, nextCode = "") => {
        const document = createOpenMatDocument(name || getNextUntitledName(stateRef.current.documents || []), String(nextCode ?? ""));
        setDocuments((current) => [...current, document]);
        setActiveDocumentId(document.id);
        return document.id;
      },
      renameDocument: (id, name) => {
        if (!id || !name) return;
        setDocuments((current) =>
          current.map((doc) => (doc.id === id ? { ...doc, name: String(name).trim() || doc.name } : doc)),
        );
      },
      setActiveDocument: (id) => {
        if (typeof id === "string") setActiveDocumentId(id);
      },
      listWorkbenches: () => SIMULATION_WORKSPACES.map(({ id, title, summary, controls, lesson }) => ({
        id,
        title,
        summary,
        controls,
        lessonTitle: lesson?.title || "",
      })),
      getWorkbench: (id) => simulationMap[id] || null,
      openWorkbench: (id) => {
        if (typeof id === "string" && simulationMap[id]) openSimulationWorkspace(id);
      },
      restoreLastSnapshot: () => restoreRecoverySnapshot(),
      getState: () => ({ ...stateRef.current }),
      exportSession: exportWorkspace,
      open3D: (config) => openGrapher({ mode: "3d", ...config }),
    };
    window.OpenMAT = api;
    window.dispatchEvent(new CustomEvent("openmat:ready", { detail: { extensions: api.listExtensions() } }));
    return () => {
      if (window.OpenMAT === api) delete window.OpenMAT;
    };
  }, [exportWorkspace, openGrapher, openSimulationWorkspace, restoreRecoverySnapshot, setActiveDocumentId, setCode, setDocuments, simulationMap]);

  useEffect(() => {
    if (!isResizingBrowserPane) return undefined;

    const handleMove = (event) => {
      const shellRect = shellRef.current?.getBoundingClientRect();
      if (!shellRect) return;
      const nextWidth = event.clientX - shellRect.left;
      const clamped = Math.max(280, Math.min(520, nextWidth));
      setBrowserPaneWidth(Math.round(clamped));
    };

    const handleUp = () => {
      setIsResizingBrowserPane(false);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    document.body.style.cursor = "ew-resize";
    document.body.style.userSelect = "none";
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizingBrowserPane, setBrowserPaneWidth]);

  useEffect(() => {
    if (!isResizingRightPane) return undefined;

    const handleMove = (event) => {
      const shellRect = shellRef.current?.getBoundingClientRect();
      if (!shellRect) return;
      const nextWidth = shellRect.right - event.clientX;
      const clamped = Math.max(300, Math.min(820, nextWidth));
      setRightPaneWidth(Math.round(clamped));
    };

    const handleUp = () => {
      setIsResizingRightPane(false);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    document.body.style.cursor = "ew-resize";
    document.body.style.userSelect = "none";
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizingRightPane, setRightPaneWidth]);

  useEffect(() => {
    if (!isResizingSimCenter) return undefined;

    const handleMove = (event) => {
      const shellRect = shellRef.current?.getBoundingClientRect();
      if (!shellRect) return;
      const nextPercent = ((event.clientX - shellRect.left) / shellRect.width) * 100;
      const clamped = Math.max(28, Math.min(62, nextPercent));
      setSimEditorWidth(Math.round(clamped));
    };

    const handleUp = () => {
      setIsResizingSimCenter(false);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    document.body.style.cursor = "ew-resize";
    document.body.style.userSelect = "none";
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizingSimCenter, setSimEditorWidth]);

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
  const updateControlValue = useCallback((name, nextValue) => {
    const spec = controlSpecs.find((control) => control.name === name);
    if (!spec) return;
    const clamped = clampValue(Number(nextValue), spec.min, spec.max);
    const snapped = spec.step > 0
      ? Number((Math.round((clamped - spec.min) / spec.step) * spec.step + spec.min).toFixed(6))
      : clamped;
    const nextControls = { ...controlValues, [name]: snapped };
    setControlValues(nextControls);
    runCode(nextControls);
  }, [controlSpecs, controlValues, runCode, setControlValues]);

  const toggleAnimatedControl = useCallback((name) => {
    setControlPlayback((current) => ({
      ...current,
      [name]: {
        playing: !(current[name]?.playing ?? false),
      },
    }));
  }, [setControlPlayback]);

  const resetAnimatedControl = useCallback((name) => {
    const spec = controlSpecs.find((control) => control.name === name);
    if (!spec) return;
    const resetValue = spec.defaultValue ?? spec.min;
    const nextControls = { ...controlValuesRef.current, [name]: resetValue };
    setControlPlayback((current) => ({
      ...current,
      [name]: {
        playing: false,
      },
    }));
    setControlValues(nextControls);
    runCode(nextControls);
  }, [controlSpecs, runCode, setControlPlayback, setControlValues]);

  const stepAnimatedControls = useCallback(() => {
    const animatedControls = controlSpecs.filter(
      (control) => control.type === "animate" && controlPlayback[control.name]?.playing,
    );
    if (!animatedControls.length) return;

    const nextControls = { ...controlValuesRef.current };
    const stoppedNames = [];

    animatedControls.forEach((control) => {
      const currentValue = Object.prototype.hasOwnProperty.call(nextControls, control.name)
        ? Number(nextControls[control.name])
        : control.value;
      let nextValue = currentValue + control.step * (control.speed || 1);
      if (nextValue > control.max + 1e-9) {
        if (control.loop) {
          nextValue = control.min;
        } else {
          nextValue = control.max;
          stoppedNames.push(control.name);
        }
      }
      nextControls[control.name] = Number(nextValue.toFixed(6));
    });

    if (stoppedNames.length) {
      setControlPlayback((current) => {
        const next = { ...current };
        stoppedNames.forEach((name) => {
          next[name] = { playing: false };
        });
        return next;
      });
    }

    setControlValues(nextControls);
    runCode(nextControls);
  }, [controlPlayback, controlSpecs, runCode, setControlPlayback, setControlValues]);

  useEffect(() => {
    const hasActiveAnimation = controlSpecs.some(
      (control) => control.type === "animate" && controlPlayback[control.name]?.playing,
    );
    if (!hasActiveAnimation) return undefined;

    const timer = window.setInterval(() => {
      stepAnimatedControls();
    }, 80);

    return () => window.clearInterval(timer);
  }, [controlPlayback, controlSpecs, stepAnimatedControls]);

  return (
    <div
      ref={shellRef}
      className="flex h-full min-h-0 flex-col overflow-hidden rounded-[24px] border"
      style={{
        background: C.surface,
        borderColor: C.border,
        color: C.text,
        boxShadow: `0 24px 70px ${C.pageGlow}`,
      }}
    >
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-2"
        style={{ background: C.surface3, borderColor: C.border }}
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <div
              className="rounded-md px-2 py-1 text-[11px] font-bold uppercase tracking-[0.22em]"
              style={{ background: C.surface2, color: C.blue }}
            >
              OpenMAT
            </div>
            <div className="min-w-0">
              <div className="flex min-w-0 items-center gap-2">
                <div className="truncate text-sm font-semibold">{activeDocument?.name || "untitled.m"}</div>
                <button
                  type="button"
                  onClick={renameActiveDocument}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold"
                  style={{ borderColor: C.border, background: C.surface, color: C.text }}
                  title="Rename current script"
                >
                  <Pencil className="h-3 w-3" />
                  Rename
                </button>
              </div>
              <div className="text-[11px]" style={{ color: C.muted }}>
                Write MATLAB-style code, inspect variables, and explore simulations.
              </div>
            </div>
            <div className="ml-2 inline-flex rounded-lg border p-1" style={{ borderColor: C.border, background: C.surface }}>
              {[
                { id: "script", label: interfaceLevel === "guided" ? "Code" : "Script Mode" },
                { id: "sim", label: interfaceLevel === "guided" ? "Simulations" : "Simulation Mode" },
              ].map((mode) => {
                const active = workspaceMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => {
                      setWorkspaceMode(mode.id);
                      if (mode.id === "sim" && activeSimulation?.id) {
                        setActiveSimulationId(activeSimulation.id);
                      }
                    }}
                    className="rounded-md px-2.5 py-1 text-[11px] font-semibold"
                    style={{
                      background: active ? C.surface2 : "transparent",
                      color: active ? C.text : C.muted,
                    }}
                  >
                    {mode.label}
                  </button>
                );
              })}
            </div>
            <div className="inline-flex rounded-lg border p-1" style={{ borderColor: C.border, background: C.surface }} aria-label="Interface level">
              {[{ id: "guided", label: "Guided" }, { id: "advanced", label: "Advanced" }].map((level) => {
                const active = interfaceLevel === level.id;
                return (
                  <button
                    key={level.id}
                    type="button"
                    onClick={() => setInterfaceLevel(level.id)}
                    className="rounded-md px-2.5 py-1 text-[11px] font-semibold"
                    style={{ background: active ? C.surface2 : "transparent", color: active ? C.text : C.muted }}
                    aria-pressed={active}
                  >
                    {level.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {interfaceLevel === "advanced" && (
            <>
              <button
                type="button"
                onClick={() => startInteractiveTour()}
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                style={{ borderColor: C.border, background: C.surface, color: C.text }}
                title="Launch the interactive OpenMAT getting-started tour"
              >
                <Play className="h-3.5 w-3.5" />
                Start Tour
              </button>
              <button
                type="button"
                onClick={() => setSidebarOpen((value) => !value)}
                className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                style={{ borderColor: C.border, background: C.surface, color: C.text }}
              >
                {sidebarOpen ? "Hide Browser" : "Show Browser"}
              </button>
              <button
                type="button"
                onClick={exportWorkspace}
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                style={{ borderColor: C.border, background: C.surface, color: C.text }}
              >
                <Download className="h-3.5 w-3.5" />
                Export Session
              </button>
              <button
                type="button"
                onClick={() => importRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                style={{ borderColor: C.border, background: C.surface, color: C.text }}
              >
                <Upload className="h-3.5 w-3.5" />
                Import Session
              </button>
              <button
                type="button"
                onClick={exportActiveDocument}
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                style={{ borderColor: C.border, background: C.surface, color: C.text }}
              >
                <Download className="h-3.5 w-3.5" />
                Export .m
              </button>
              <button
                type="button"
                onClick={() => dataImportRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                style={{ borderColor: C.border, background: C.surface, color: C.text }}
              >
                <Upload className="h-3.5 w-3.5" />
                Import .m / CSV
              </button>
              <button
                type="button"
                onClick={applyMatlabClassroomFixes}
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                style={{ borderColor: C.border, background: C.surface, color: C.text }}
                title="Normalize common pasted MATLAB or ZyBooks syntax before running it in OpenMAT"
              >
                <Pencil className="h-3.5 w-3.5" />
                Fix MATLAB
              </button>
              {normalizeImportedDocuments(recoverySnapshot?.documents) && (
                <button
                  type="button"
                  onClick={restoreRecoverySnapshot}
                  className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                  style={{ borderColor: C.border, background: C.surface, color: C.text }}
                  title={recoverySnapshot?.reason ? `Restore: ${recoverySnapshot.reason}` : "Restore last snapshot"}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Restore
                </button>
              )}
              <button
                type="button"
                onClick={resetWorkspace}
                className="inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                style={{ background: C.surface, borderColor: C.border, color: C.text }}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Reset
              </button>
              {surfaceConfig && (
                <button
                  type="button"
                  onClick={() => openGrapher(surfaceConfig)}
                  className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                  style={{ borderColor: C.border, background: C.surface, color: C.text }}
                >
                  Separate 3D
                </button>
              )}
            </>
          )}
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
            style={{ borderColor: C.border, background: C.surface, color: C.text }}
            title="Open OpenMAT help"
          >
            <CircleHelp className="h-3.5 w-3.5" />
            Help
          </button>
          <OpenMatTooltip content={workspaceMode === "sim" ? "Run the current workbench model. Static workbenches use Run plus sliders instead of a Play button." : "Run the current OpenMAT script and refresh the figure, workspace, and console."}>
            <button
              type="button"
              onClick={running ? () => backgroundRunner.stop() : () => runCode()}
              title={running ? "Stop the script that is running" : undefined}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50 ${runButtonHighlight.className}`}
              style={{ background: running ? "linear-gradient(135deg, #b4233a, #c2410c)" : "linear-gradient(135deg, #0f8d85, #1769d1)", borderColor: "transparent", ...runButtonHighlight.style }}
            >
              {running ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {running ? "Stop" : "Run"}
            </button>
          </OpenMatTooltip>
          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold"
            style={{ borderColor: C.border, background: C.surface, color: C.text }}
            title="Close OpenMAT"
          >
            <X className="h-3.5 w-3.5" />
            Close
          </button>
        </div>
      </div>
      <input
        ref={importRef}
        type="file"
        accept=".json"
        className="hidden"
        onChange={importWorkspace}
      />
      <input
        ref={dataImportRef}
        type="file"
        accept=".m,.csv,.tsv,.txt"
        className="hidden"
        onChange={importScriptOrData}
      />
      <input
        ref={folderImportRef}
        type="file"
        multiple
        webkitdirectory=""
        directory=""
        className="hidden"
        aria-label="Open project folder"
        onChange={openProjectFolder}
      />

      {workspaceMode === "sim" ? (
        interfaceLevel === "guided" ? (
          <OpenMatGuidedSimulation
            simulations={SIMULATION_WORKSPACES}
            activeSimulation={activeSimulation}
            onOpenSimulation={openSimulationWorkspace}
            onRun={runCode}
            running={running}
            controlSpecs={controlSpecs}
            controlValues={controlValues}
            onUpdateControl={updateControlValue}
            enrichment={activeWorkbenchEnrichment}
            workspaceItems={displayWorkspaceItems}
            metricCards={simulationMetricCards}
            figureJson={displayFigureJson}
            surfaceConfig={surfaceConfig}
            plotKind={plotKind}
            setPlotKind={setPlotKind}
            C={C}
            openGrapher={openGrapher}
            authoredElements={displayedSimElements}
            onOpenAdvanced={() => setInterfaceLevel("advanced")}
          />
        ) : (
        <div className="flex min-h-0 flex-1">
          <div className="flex w-14 shrink-0 flex-col border-r" style={{ borderColor: C.border, background: C.surface3 }}>
            {[
              { id: "models", label: "Models", icon: Waves },
              { id: "project", label: "Project", icon: Rows3 },
              { id: "geometry", label: "Geometry", icon: Pencil },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = simLeftTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSimLeftTab((current) => current === tab.id ? "" : tab.id)}
                  className="m-2 inline-flex h-10 items-center justify-center rounded-xl border"
                  style={{ borderColor: active ? C.blue : C.border, background: active ? C.surface2 : C.surface, color: active ? C.blue : C.muted }}
                  title={tab.label}
                >
                  <Icon className="h-4 w-4" />
                </button>
              );
            })}
          </div>

          {simLeftTab && (
            <div className="flex w-[280px] shrink-0 flex-col border-r" style={{ borderColor: C.border, background: C.surface3 }}>
              <div className="border-b px-4 py-3" style={{ borderColor: C.border }}>
                <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                  {simLeftTab === "models" ? "Simulation Browser" : simLeftTab === "project" ? "Project Tree" : "Geometry Authoring"}
                </div>
                <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                  {simLeftTab === "models"
                    ? "Choose guided labs and swap between simulation families."
                    : simLeftTab === "project"
                      ? "Toggle the support panels you need instead of showing everything at once."
                      : "Place simple scene geometry, then convert it into rods, springs, masses, and anchors."}
                </div>
              </div>
              <div className="min-h-0 flex-1 overflow-auto p-3">
                {simLeftTab === "models" ? (
                  <div className="space-y-3">
                    {SIMULATION_WORKSPACES.map((simulation) => {
                      const active = activeSimulation?.id === simulation.id;
                      const enrichment = getWorkbenchEnrichment(simulation.id);
                      const presetCount = (enrichment?.materials?.length || 0) + ((workbenchPresetStore?.[simulation.id] || []).length);
                      const benchmarkCount = enrichment?.benchmarks?.length || 0;
                      return (
                        <button
                          key={simulation.id}
                          type="button"
                          onClick={() => openSimulationWorkspace(simulation.id)}
                          className="block w-full rounded-2xl border px-3 py-3 text-left"
                          style={{ borderColor: active ? C.blue : C.border, background: active ? C.surface : C.surface2 }}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="text-sm font-semibold">{simulation.title}</div>
                            <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ background: active ? "rgba(23, 105, 209, 0.14)" : C.surface, color: active ? C.blue : C.muted }}>
                              {active ? "Loaded" : "Open"}
                            </span>
                          </div>
                          <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                            {simulation.summary}
                          </div>
                          {(enrichment?.units || enrichment?.startHere?.length || benchmarkCount || presetCount) && (
                            <div className="mt-3 flex flex-wrap gap-2">
                              {enrichment?.units?.system && (
                                <span className="rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ background: C.surface, color: C.blue }}>
                                  {enrichment.units.system}
                                </span>
                              )}
                              {benchmarkCount > 0 && (
                                <span className="rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ background: C.surface, color: C.text }}>
                                  {benchmarkCount} benchmark{benchmarkCount === 1 ? "" : "s"}
                                </span>
                              )}
                              {presetCount > 0 && (
                                <span className="rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ background: C.surface, color: C.text }}>
                                  {presetCount} preset{presetCount === 1 ? "" : "s"}
                                </span>
                              )}
                            </div>
                          )}
                          {enrichment?.startHere?.[0] && (
                            <div className="mt-3 rounded-xl border px-3 py-2 text-[11px] leading-5" style={{ borderColor: C.border, background: C.surface, color: C.muted }}>
                              {enrichment.startHere[0]}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : simLeftTab === "project" ? (
                  <div className="space-y-3">
                    {simulationTreeItems.map((section) => (
                      <div key={section.id} className="rounded-2xl border p-3" style={{ borderColor: C.border, background: C.surface }}>
                        <div className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: C.hint }}>
                          {section.title}
                        </div>
                        <div className="mt-1 text-sm font-semibold">{section.detail}</div>
                        <div className="mt-2 grid gap-2">
                          {section.lines.map((line) => (
                            <div key={line} className="rounded-xl border px-3 py-2 text-xs" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                              {line}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="rounded-2xl border p-3" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: C.hint }}>
                        Add primitive
                      </div>
                      <div className="grid gap-2">
                        {[
                          { type: "line", label: "Add Rod Line", tip: "Create a straight member you can later treat as a beam, rod, or spring-like connector." },
                          { type: "rect", label: "Add Rect / Wall Block", tip: "Create a block or wall shape. This is useful for masses, housings, and fixed supports." },
                          { type: "circle", label: "Add Body Circle", tip: "Create a circular body or bob. Good for simple masses, rollers, or pulley-like placeholders." },
                          { type: "point", label: "Add Joint Point", tip: "Create a free point marker you can use as a joint, pivot, or reference point." },
                          { type: "force", label: "Add Force Arrow", tip: "Create an applied load arrow with a direction and magnitude." },
                          { type: "support", label: "Add Support", tip: "Create a support symbol to mark where the model is constrained or reacts." },
                          { type: "moment", label: "Add Moment", tip: "Create a rotational load marker for torques or moments." },
                          { type: "dimension", label: "Add Dimension", tip: "Create a measurement marker to show span, width, height, or spacing." },
                        ].map((item) => (
                          <OpenMatTooltip key={item.type} content={item.tip} fullWidth>
                            <button
                              type="button"
                              onClick={() => addSimulationElement(item.type)}
                              className="w-full rounded-xl border px-3 py-2 text-left text-sm font-semibold"
                              style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                            >
                              {item.label}
                            </button>
                          </OpenMatTooltip>
                        ))}
                      </div>
                      <OpenMatTooltip content="Open ScratchPad directly in geometry-select mode so you can choose or edit one shape and send it back into this workbench." fullWidth>
                        <button
                          type="button"
                          onClick={openScratchGeometryTool}
                          className="mt-3 w-full rounded-xl border px-3 py-2 text-left text-sm font-semibold"
                          style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                        >
                          Open ScratchPad
                        </button>
                      </OpenMatTooltip>
                      <div className="mt-2 text-[11px] leading-5" style={{ color: C.muted }}>
                        Opens ScratchPad directly in Geo Select mode so you can choose one shape and send it back here.
                      </div>
                      <OpenMatTooltip content="Bring the currently selected ScratchPad shape into the simulation. If a scene part is selected first, that part will be replaced." fullWidth>
                        <button
                          type="button"
                          onClick={importScratchGeometry}
                          className="mt-3 w-full rounded-xl border px-3 py-2 text-left text-sm font-semibold"
                          style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                        >
                          Import Scratch Geometry
                        </button>
                      </OpenMatTooltip>
                      <div className="mt-2 text-[11px] leading-5" style={{ color: C.muted }}>
                        Imports the currently selected ScratchPad shape. If a scene part is selected first, the imported shape replaces that part.
                      </div>
                      <div className="mt-2 text-[11px] leading-5" style={{ color: C.muted }}>
                        Tip: use the Properties rail to rename parts, mark them as Fixed, Member, Spring, or Mass, and start a Mate from any attachment point.
                      </div>
                      <OpenMatTooltip content="Refresh any scene parts that are still linked to their original ScratchPad geometry." fullWidth>
                        <button
                          type="button"
                          onClick={syncScratchGeometry}
                          className="mt-3 w-full rounded-xl border px-3 py-2 text-left text-sm font-semibold"
                          style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                        >
                          Sync Linked Scratch Geometry
                        </button>
                      </OpenMatTooltip>
                      <div className="mt-2 text-[11px] leading-5" style={{ color: C.muted }}>
                        Keeps imported scratch shapes live-linked so later edits update here too.
                      </div>
                      <OpenMatTooltip content="Convert the built-in workbench scene into editable parts so you can select, replace, delete, or mate them." fullWidth>
                        <button
                          type="button"
                          onClick={loadGuidedScenePrimitives}
                          className="mt-3 w-full rounded-xl border px-3 py-2 text-left text-sm font-semibold"
                          style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                        >
                          Load Guided Scene Primitives
                        </button>
                      </OpenMatTooltip>
                      <div className="mt-2 text-[11px] leading-5" style={{ color: C.muted }}>
                        Converts the current guided lab into editable primitives so you can delete, replace, or annotate parts directly.
                      </div>
                    </div>
                    <div className="rounded-2xl border p-3" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: C.hint }}>
                        Scene objects
                      </div>
                      {liveSimElements.length ? (
                        <div className="grid gap-2">
                          {liveSimElements.map((element) => {
                            const active = element.id === selectedSimElementId;
                            const roleMeta = getSimulationRoleMeta(element.role);
                            return (
                              <OpenMatTooltip key={element.id} content={`Double-click to open this part in ScratchPad for geometry editing.`} fullWidth>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedSimElementId(element.id);
                                    setSelectedAttachmentId("");
                                    setSimRightTab("properties");
                                  }}
                                  onDoubleClick={() => openSelectedElementInScratchPad(element.id)}
                                  className="w-full rounded-xl border px-3 py-2 text-left"
                                  style={{ borderColor: active ? C.blue : C.border, background: active ? C.surface2 : C.surface, color: C.text }}
                                >
                                  <div className="text-sm font-semibold">{element.name}</div>
                                  <div className="mt-1 text-[11px]" style={{ color: C.muted }}>
                                    {roleMeta.label} • {element.type}
                                  </div>
                                </button>
                              </OpenMatTooltip>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="rounded-xl border px-3 py-4 text-sm" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                          No custom geometry yet. Add a primitive to start building your own scene.
                        </div>
                      )}
                    </div>
                    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Benchmark validation
                        </div>
                        <button
                          type="button"
                          onClick={runBenchmarkSuite}
                          className="rounded-lg border px-3 py-1.5 text-[11px] font-semibold"
                          style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                        >
                          Run Benchmarks
                        </button>
                      </div>
                      {activeWorkbenchEnrichment?.benchmarks?.length ? (
                        <div className="space-y-2">
                          {activeWorkbenchEnrichment.benchmarks.map((benchmark) => {
                            const result = benchmarkResults.find((item) => item.id === benchmark.id);
                            const pass = result?.pass;
                            return (
                              <div key={benchmark.id} className="rounded-xl border px-3 py-3" style={{ borderColor: C.border, background: C.surface2 }}>
                                <div className="flex items-start justify-between gap-3">
                                  <div>
                                    <div className="text-sm font-semibold">{benchmark.label}</div>
                                    <div className="mt-1 text-[11px] leading-5" style={{ color: C.muted }}>
                                      {benchmark.description}
                                    </div>
                                  </div>
                                  <span
                                    className="rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]"
                                    style={{
                                      background: pass == null ? C.surface : pass ? "rgba(44, 182, 125, 0.16)" : "rgba(220, 38, 38, 0.16)",
                                      color: pass == null ? C.muted : pass ? C.green : C.red,
                                    }}
                                  >
                                    {pass == null ? "Ready" : pass ? "Pass" : "Check"}
                                  </span>
                                </div>
                                {result?.checks?.length > 0 && (
                                  <div className="mt-3 grid gap-2">
                                    {result.checks.map((check) => (
                                      <div key={`${benchmark.id}-${check.name}`} className="rounded-lg border px-3 py-2 text-[11px]" style={{ borderColor: C.border, background: C.surface }}>
                                        <div className="font-semibold" style={{ color: check.pass ? C.green : C.text }}>
                                          {check.name}
                                        </div>
                                        <div className="mt-1 leading-5" style={{ color: C.muted }}>
                                          expected {check.expected}{formatUnit(check.unit)} +/- {check.tolerance}{formatUnit(check.unit)}; actual {check.actual == null ? "n/a" : check.actual}{formatUnit(check.unit)}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                                {result?.error && (
                                  <div className="mt-3 rounded-lg border px-3 py-2 text-[11px]" style={{ borderColor: C.border, background: C.surface, color: C.red }}>
                                    {result.error}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="text-sm" style={{ color: C.muted }}>
                          No benchmark checks are defined for this workbench yet.
                        </div>
                      )}
                    </div>
                    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Parameter study
                        </div>
                        <button
                          type="button"
                          onClick={runParameterStudy}
                          disabled={!parameterStudyReady}
                          className="rounded-lg border px-3 py-1.5 text-[11px] font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                          style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                        >
                          Run Study
                        </button>
                      </div>
                      <div className="grid gap-3 md:grid-cols-2">
                        <label className="grid gap-1">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.hint }}>
                            Sweep control
                          </span>
                          <select
                            value={activeParameterStudy?.controlName || parameterStudyControls[0]?.name || ""}
                            onChange={(event) => updateParameterStudyConfig("controlName", event.target.value)}
                            disabled={!parameterStudyControls.length}
                            className="rounded-xl border px-3 py-2 text-sm"
                            style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                          >
                            {!parameterStudyControls.length && <option value="">Run the model to load controls</option>}
                            {parameterStudyControls.map((control) => (
                              <option key={control.name} value={control.name}>
                                {control.name}{formatUnit(getControlUnit(activeWorkbenchEnrichment, control.name))}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="grid gap-1">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.hint }}>
                            Track output
                          </span>
                          <select
                            value={activeParameterStudy?.outputName || numericWorkspaceOutputs[0]?.name || ""}
                            onChange={(event) => updateParameterStudyConfig("outputName", event.target.value)}
                            disabled={!numericWorkspaceOutputs.length}
                            className="rounded-xl border px-3 py-2 text-sm"
                            style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                          >
                            {!numericWorkspaceOutputs.length && <option value="">Run the model to load results</option>}
                            {numericWorkspaceOutputs.map((item) => (
                              <option key={item.name} value={item.name}>
                                {item.name}{formatUnit(getWorkspaceUnit(activeWorkbenchEnrichment, item.name))}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="grid gap-1 md:col-span-2">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.hint }}>
                            Samples
                          </span>
                          <input
                            type="range"
                            min={3}
                            max={9}
                            step={1}
                            value={Math.max(3, Math.min(9, Number(activeParameterStudy?.sampleCount) || 5))}
                            onChange={(event) => updateParameterStudyConfig("sampleCount", Number(event.target.value))}
                            className="w-full accent-sky-500"
                          />
                        </label>
                      </div>
                      {parameterStudyResults.length > 0 && (
                        <div className="mt-3 grid gap-2">
                          {parameterStudyResults.map((row, index) => (
                            <div key={`${row.controlName}-${index}`} className="rounded-xl border px-3 py-2 text-[11px]" style={{ borderColor: C.border, background: C.surface2 }}>
                              <div className="font-semibold">
                                {row.controlName} = {row.controlValue}{formatUnit(getControlUnit(activeWorkbenchEnrichment, row.controlName))}
                              </div>
                              <div className="mt-1" style={{ color: C.muted }}>
                                {row.outputName}: {row.outputValue == null ? "n/a" : row.outputValue}{formatUnit(row.unit)}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex min-w-0 flex-1">
            <div className="flex min-w-0 flex-1 flex-col" style={{ width: `${simEditorWidth}%` }}>
              <div className="border-b px-4 py-3" style={{ borderColor: C.border, background: C.surface2 }}>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                      Script Editor
                    </div>
                    <div className="mt-1 text-sm font-semibold">{activeDocument?.name || "untitled.m"}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={createNewDocument}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border"
                      style={{ borderColor: C.border, background: C.surface, color: C.text }}
                      title="New script tab"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={renameActiveDocument}
                      className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold"
                      style={{ borderColor: C.border, background: C.surface, color: C.text }}
                    >
                      <Pencil className="h-3 w-3" />
                      Rename
                    </button>
                  </div>
                </div>
                <div className="mt-3 flex min-w-0 items-end gap-1 overflow-x-auto pb-1">
                  {documents.map((document) => {
                    const active = document.id === activeDocument?.id;
                    return (
                      <button
                        key={document.id}
                        type="button"
                        onClick={() => switchDocument(document.id)}
                        className="inline-flex items-center gap-2 rounded-t-lg border border-b-0 px-3 py-1.5 pr-2 text-xs font-semibold"
                        style={{ background: active ? C.surface : C.surface2, borderColor: C.border, color: active ? C.text : C.muted }}
                        title={document.name}
                      >
                        <span className={crowdedTabs ? "max-w-[74px] truncate" : "max-w-[116px] truncate"} title={document.name}>
                          {compactDocumentLabel(document.name, crowdedTabs)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="min-h-0 flex-1 p-2 md:p-3">
                <Editor
                  height="100%"
                  beforeMount={setupOpenCalcMonaco}
                  defaultLanguage="openmat"
                  language="openmat"
                  theme={monacoTheme}
                  value={code}
                  onChange={(value) => setCode(value || "")}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 13,
                    lineHeight: 21,
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                    wordWrap: "on",
                    padding: { top: 14, bottom: 14 },
                  }}
                  onMount={(editor, monaco) => {
                    monacoRef.current = monaco;
                    monaco.editor.setTheme(monacoTheme);
                    editor.addCommand(1024 | 3, () => {
                      runCode();
                    });
                  }}
                />
              </div>
            </div>

            <div
              className="hidden w-2 shrink-0 cursor-ew-resize border-l border-r lg:flex lg:items-center lg:justify-center"
              style={{ borderColor: C.border, background: C.surface3 }}
              onMouseDown={(event) => {
                event.preventDefault();
                setIsResizingSimCenter(true);
              }}
              title="Drag to resize editor and viewport"
            >
              <div className="h-12 w-1 rounded-full" style={{ background: C.border }} />
            </div>

            <div className="flex min-w-0 flex-1 flex-col">
              <div className="border-b px-4 py-3" style={{ borderColor: C.border, background: C.surface2 }}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                      Viewport
                    </div>
                    <div className="mt-1 text-sm font-semibold">{activeSimulation?.title || "Simulation"}</div>
                    <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                      {activeSimulation?.summary || "A guided simulation scene built on the same plotting and workspace engine."}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {activeSimulationTour && (
                      <button
                        type="button"
                        onClick={() => startInteractiveTour(activeSimulationTour.id)}
                        className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                        style={{ borderColor: C.border, background: C.surface, color: C.text }}
                        title="Start an interactive tour for this workbench"
                      >
                        {interactiveTour?.active && activeInteractiveTour?.id === activeSimulationTour.id ? "Restart Tour" : "Start Tour"}
                      </button>
                    )}
                    {surfaceConfig && (
                      <button
                        type="button"
                        onClick={() => setPlotKind((current) => current === "3d" ? "2d" : "3d")}
                        className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                        style={{ borderColor: C.border, background: C.surface, color: C.text }}
                      >
                        {plotKind === "3d" ? "Show 2D" : "Show 3D"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={revertSimulationScene}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${reloadLabHighlight.className}`}
                      style={{ borderColor: C.border, background: C.surface, color: C.text, ...reloadLabHighlight.style }}
                      title="Restore the default editable scene for this workbench"
                    >
                      Reload Lab
                    </button>
                    <button
                      type="button"
                      onClick={refreshSimulationModel}
                      className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                      style={{ borderColor: C.blue, background: "rgba(23, 105, 209, 0.12)", color: C.blue }}
                      title="Rerun the current script and slider state without wiping your scene edits"
                    >
                      Refresh Model
                    </button>
                  </div>
                </div>
              </div>
              <div className="relative min-h-0 flex-1 p-3">
                {interactiveTour?.active && activeInteractiveTour && activeInteractiveTour.simulationId === activeSimulationId && (
                  <div
                    className="pointer-events-auto absolute z-20 w-[340px] rounded-2xl border p-4 shadow-2xl"
                    style={{
                      ...interactiveTourOverlayPosition,
                      borderColor: C.border,
                      background: "linear-gradient(180deg, rgba(23,105,209,0.18), rgba(8,15,31,0.92))",
                      backdropFilter: "blur(12px)",
                    }}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Interactive Tour
                        </div>
                        <div className="mt-1 text-sm font-semibold">
                          {activeInteractiveTour.title}
                        </div>
                        <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                          {activeInteractiveTour.subtitle}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ background: C.surface, color: C.blue }}>
                          {interactiveTour.stepIndex >= activeInteractiveTour.steps.length ? "Complete" : `Step ${interactiveTourProgressLabel}`}
                        </span>
                        <button
                          type="button"
                          onClick={closeInteractiveTour}
                          className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                          style={{ borderColor: C.border, background: C.surface, color: C.text }}
                        >
                          Close
                        </button>
                      </div>
                    </div>
                    {interactiveTour.stepIndex < activeInteractiveTour.steps.length ? (
                      <div className="mt-3 rounded-xl border px-3 py-3" style={{ borderColor: C.border, background: C.surface }}>
                        <div className="text-sm font-semibold">{activeInteractiveTourStep?.title}</div>
                        <div className="mt-1 text-xs leading-6" style={{ color: C.muted }}>
                          {activeInteractiveTourStep?.body}
                        </div>
                        <div className="mt-3 text-[11px]" style={{ color: C.hint }}>
                          Look for the blinking highlighted control in the real UI. The tour advances automatically when you complete that step.
                        </div>
                      </div>
                    ) : (
                      <div className="mt-3 rounded-xl border px-3 py-3" style={{ borderColor: C.border, background: C.surface }}>
                        <div className="text-sm font-semibold">Tour complete</div>
                        <div className="mt-1 text-xs leading-6" style={{ color: C.muted }}>
                          You have run the bench, played the motion, selected a part, changed the original model, and restored the default scene. Restart it any time from Start Tour.
                        </div>
                      </div>
                    )}
                  </div>
                )}
                <div
                  className={`rounded-[28px] ${viewportHighlight.className}`}
                  style={viewportHighlight.style}
                >
                  <OpenMatSimulationViewport
                    activeSimulation={activeSimulation}
                    workspaceItems={displayWorkspaceItems}
                    figureJson={displayFigureJson}
                    surfaceConfig={surfaceConfig}
                    plotKind={plotKind}
                    setPlotKind={setPlotKind}
                    C={C}
                    openGrapher={openGrapher}
                    authoredElements={displayedSimElements}
                    selectedElementId={selectedSimElementId}
                    selectedAttachmentId={selectedAttachmentId}
                    mateSource={pendingMateSource}
                    onSelectElement={(id) => {
                      setSelectedSimElementId(id);
                      setSelectedAttachmentId("");
                      setPendingMateSource(null);
                      setSimRightTab("properties");
                    }}
                    onDoubleSelectElement={openSelectedElementInScratchPad}
                    onSelectAttachment={(id) => {
                      setSelectedAttachmentId(id);
                      setSimRightTab("properties");
                    }}
                    onCompleteMate={completeMateToAttachment}
                    onDragAttachment={dragSimulationAttachment}
                    onClearSelection={() => {
                      setSelectedSimElementId("");
                      setSelectedAttachmentId("");
                      setPendingMateSource(null);
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {simRightTab && (
            <div className="flex w-[340px] shrink-0 flex-col border-l" style={{ borderColor: C.border, background: C.surface2 }}>
              <div className="border-b px-4 py-3" style={{ borderColor: C.border }}>
                <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                  {simRightTab === "params" ? "Parameters" : simRightTab === "results" ? "Results" : simRightTab === "assembly" ? "Assembly" : simRightTab === "console" ? "Console" : simRightTab === "workspace" ? "Workspace" : simRightTab === "properties" ? "Properties" : "Reference"}
                </div>
                <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                  Toggle only the panel you need while keeping the editor and viewport side by side.
                </div>
              </div>
              <div className="min-h-0 flex-1 overflow-auto p-3">
                {simRightTab === "params" && (
                  <div className="space-y-3">
                    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                        Use this workbench
                      </div>
                      <div className="grid gap-2">
                        {getSimulationQuickStart(activeSimulation, controlSpecs.some((control) => control.type === "animate")).slice(0, 2).map((item) => (
                          <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                            {item}
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="text-sm font-semibold">{activeSimulation.title}</div>
                      <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                        {activeSimulation.summary}
                      </div>
                    </div>
                    {activeWorkbenchEnrichment?.startHere?.length > 0 && (
                      <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Start Here
                        </div>
                        <div className="grid gap-2">
                          {activeWorkbenchEnrichment.startHere.map((item) => (
                            <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                              {item}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {activeWorkbenchEnrichment?.units && (
                      <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                        <div className="mb-1 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Units
                        </div>
                        <div className="text-xs leading-5" style={{ color: C.muted }}>
                          {activeWorkbenchEnrichment.units.system}
                        </div>
                      </div>
                    )}
                    {activeWorkbenchPresets.length > 0 && (
                      <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                        <div className="mb-2 flex items-center justify-between gap-3">
                          <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                            Materials & Presets
                          </div>
                          <button
                            type="button"
                            onClick={saveCurrentWorkbenchPreset}
                            className="rounded-lg border px-2.5 py-1 text-[11px] font-semibold"
                            style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                          >
                            Save Current
                          </button>
                        </div>
                        <div className="grid gap-2">
                          {activeWorkbenchPresets.map((preset) => {
                            const isCustom = String(preset.id || "").startsWith("custom-");
                            return (
                              <div key={preset.id || preset.label} className="rounded-xl border px-3 py-3" style={{ borderColor: C.border, background: C.surface2 }}>
                                <div className="flex items-start justify-between gap-3">
                                  <div>
                                    <div className="text-sm font-semibold">{preset.label}</div>
                                    <div className="mt-1 text-[11px] leading-5" style={{ color: C.muted }}>
                                      {preset.description}
                                    </div>
                                  </div>
                                  {isCustom && (
                                    <button
                                      type="button"
                                      onClick={() => removeWorkbenchPreset(preset.id)}
                                      className="rounded-lg border px-2 py-1 text-[11px] font-semibold"
                                      style={{ borderColor: C.border, background: C.surface, color: C.red }}
                                    >
                                      Delete
                                    </button>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => applyWorkbenchPreset(preset)}
                                  className="mt-3 w-full rounded-lg border px-3 py-2 text-xs font-semibold"
                                  style={{ borderColor: C.border, background: C.surface, color: C.text }}
                                >
                                  Apply Preset
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    {!controlSpecs.some((control) => control.type === "animate") && (
                      <div className="rounded-2xl border p-4 text-xs leading-5" style={{ borderColor: C.border, background: C.surface, color: C.muted }}>
                        This workbench is a static analysis setup, so there is no Play button here. Use <span style={{ color: C.text, fontWeight: 700 }}>Run</span> once, then adjust the sliders to refresh the model.
                      </div>
                    )}
                    {selectedSimElementSliderControls.length > 0 && (
                      <div
                        className={`rounded-2xl border p-4 ${selectedControlsHighlight.className}`}
                        style={{ borderColor: C.border, background: C.surface, ...selectedControlsHighlight.style }}
                      >
                        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Selected Part Controls
                        </div>
                        <div className="text-[11px] leading-5" style={{ color: C.muted }}>
                          Slider-ready properties from the selected simulation object appear here automatically.
                        </div>
                      </div>
                    )}
                    {controlSpecs.map((control) => {
                      const currentValue = Object.prototype.hasOwnProperty.call(controlValues, control.name)
                        ? Number(controlValues[control.name])
                        : control.value;
                      const controlUnit = getControlUnit(activeWorkbenchEnrichment, control.name);
                      return (
                        <div key={control.name} className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                          <div className="mb-2 flex items-center justify-between gap-3">
                            <div>
                              <div className="font-mono text-sm font-semibold">{control.name}</div>
                              <div className="text-[11px]" style={{ color: C.muted }}>
                                {control.type === "animate" ? "Animated driver" : "Interactive input"}
                                {formatUnit(controlUnit)}
                              </div>
                            </div>
                            <div className="text-xs font-semibold" style={{ color: C.blue }}>
                              {Number(currentValue).toFixed(3).replace(/\.?0+$/, "")}
                              {formatUnit(controlUnit)}
                            </div>
                          </div>
                          <input
                            type="range"
                            min={control.min}
                            max={control.max}
                            step={control.step || 0.01}
                            value={currentValue}
                            onChange={(event) => updateControlValue(control.name, event.target.value)}
                            className="w-full accent-sky-500"
                          />
                          <div className="mt-2 flex items-center justify-between text-[11px]" style={{ color: C.muted }}>
                            <span>{control.min}{formatUnit(controlUnit)}</span>
                            <span>step {control.step}{formatUnit(controlUnit)}</span>
                            <span>{control.max}{formatUnit(controlUnit)}</span>
                          </div>
                          {control.type === "animate" && (
                            <div className="mt-2 flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => toggleAnimatedControl(control.name)}
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold ${activeInteractiveTourTarget === "tour-play" ? "animate-pulse" : ""}`}
                                style={{
                                  borderColor: controlPlayback[control.name]?.playing ? C.blue : C.border,
                                  background: C.surface2,
                                  color: controlPlayback[control.name]?.playing ? C.blue : C.text,
                                  ...(activeInteractiveTourTarget === "tour-play"
                                    ? {
                                        borderColor: C.blue,
                                        boxShadow: `0 0 0 2px rgba(99, 184, 255, 0.45), 0 0 28px rgba(99, 184, 255, 0.2)`,
                                      }
                                    : {}),
                                }}
                              >
                                {controlPlayback[control.name]?.playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                                {controlPlayback[control.name]?.playing ? "Pause" : "Play"}
                              </button>
                              <button
                                type="button"
                                onClick={() => resetAnimatedControl(control.name)}
                                className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold"
                                style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                              >
                                <RefreshCw className="h-3 w-3" />
                                Reset
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {selectedSimElementSliderControls.map((control) => {
                      const currentValue = Number(getSimulationPropertyValue(selectedSimElement, control.field) || 0);
                      const controlUnit = getPropertyFieldUnit(control);
                      return (
                        <div key={`${selectedSimElement?.id}-${control.field}`} className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                          <div className="mb-2 flex items-center justify-between gap-3">
                            <div>
                              <div className="font-mono text-sm font-semibold">{control.label}</div>
                              <div className="text-[11px]" style={{ color: C.muted }}>
                                {getSimulationRoleMeta(selectedSimElement?.role).label} property{formatUnit(controlUnit)}
                              </div>
                            </div>
                            <div className="text-xs font-semibold" style={{ color: C.blue }}>
                              {Number(currentValue).toFixed(3).replace(/\.?0+$/, "")}
                              {formatUnit(controlUnit)}
                            </div>
                          </div>
                          <input
                            type="range"
                            min={control.min}
                            max={control.max}
                            step={control.step || 0.01}
                            value={currentValue}
                            onChange={(event) => updateSelectedSimulationSliderValue(control.field, event.target.value, control)}
                            className="w-full accent-sky-500"
                          />
                          <div className="mt-2 flex items-center justify-between text-[11px]" style={{ color: C.muted }}>
                            <span>{control.min}{formatUnit(controlUnit)}</span>
                            <span>step {control.step}{formatUnit(controlUnit)}</span>
                            <span>{control.max}{formatUnit(controlUnit)}</span>
                          </div>
                        </div>
                      );
                    })}
                    {!controlSpecs.length && !selectedSimElementSliderControls.length && (
                      <div className="rounded-2xl border p-4 text-sm" style={{ borderColor: C.border, background: C.surface, color: C.muted }}>
                        Run the current model to populate interactive parameters.
                      </div>
                    )}
                  </div>
                )}

                {simRightTab === "results" && (
                  <div className="space-y-3">
                    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                        Solver transparency
                      </div>
                      {activeWorkbenchEnrichment?.solver ? (
                        <div className="space-y-3">
                          <div>
                            <div className="text-sm font-semibold">{activeWorkbenchEnrichment.solver.label}</div>
                            <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                              {activeWorkbenchEnrichment.solver.summary}
                            </div>
                          </div>
                          {activeWorkbenchEnrichment.solver.assumptions?.length > 0 && (
                            <div className="grid gap-2">
                              {activeWorkbenchEnrichment.solver.assumptions.map((item) => (
                                <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                                  {item}
                                </div>
                              ))}
                            </div>
                          )}
                          {activeWorkbenchEnrichment.solver.outputs?.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                              {activeWorkbenchEnrichment.solver.outputs.map((item) => (
                                <span key={item} className="rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ background: C.surface2, color: C.text }}>
                                  {item}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-sm" style={{ color: C.muted }}>
                          Run the active workbench to inspect solver assumptions and outputs.
                        </div>
                      )}
                    </div>
                    <div className="grid gap-2">
                    {simulationMetricCards.length ? simulationMetricCards.map((item) => (
                      <div key={item.name} className="rounded-2xl border px-3 py-3" style={{ borderColor: C.border, background: C.surface }}>
                        <div className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: C.hint }}>
                          {item.name}
                        </div>
                        <div className="mt-1 text-sm font-semibold">{item.preview}</div>
                        <div className="mt-1 text-[11px]" style={{ color: C.muted }}>
                          {item.className} • {item.size[0]}×{item.size[1]}
                        </div>
                      </div>
                    )) : (
                      <div className="rounded-2xl border p-4 text-sm" style={{ borderColor: C.border, background: C.surface, color: C.muted }}>
                        Run the model to populate result cards.
                      </div>
                    )}
                    </div>
                    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Benchmark validation
                        </div>
                        <button
                          type="button"
                          onClick={runBenchmarkSuite}
                          className="rounded-lg border px-3 py-1.5 text-[11px] font-semibold"
                          style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                        >
                          Run Benchmarks
                        </button>
                      </div>
                      {activeWorkbenchEnrichment?.benchmarks?.length ? (
                        <div className="space-y-2">
                          {activeWorkbenchEnrichment.benchmarks.map((benchmark) => {
                            const result = benchmarkResults.find((item) => item.id === benchmark.id);
                            const pass = result?.pass;
                            return (
                              <div key={benchmark.id} className="rounded-xl border px-3 py-3" style={{ borderColor: C.border, background: C.surface2 }}>
                                <div className="flex items-start justify-between gap-3">
                                  <div>
                                    <div className="text-sm font-semibold">{benchmark.label}</div>
                                    <div className="mt-1 text-[11px] leading-5" style={{ color: C.muted }}>
                                      {benchmark.description}
                                    </div>
                                  </div>
                                  <span
                                    className="rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]"
                                    style={{
                                      background: pass == null ? C.surface : pass ? "rgba(44, 182, 125, 0.16)" : "rgba(220, 38, 38, 0.16)",
                                      color: pass == null ? C.muted : pass ? C.green : C.red,
                                    }}
                                  >
                                    {pass == null ? "Ready" : pass ? "Pass" : "Check"}
                                  </span>
                                </div>
                                {result?.checks?.length > 0 && (
                                  <div className="mt-3 grid gap-2">
                                    {result.checks.map((check) => (
                                      <div key={`${benchmark.id}-${check.name}`} className="rounded-lg border px-3 py-2 text-[11px]" style={{ borderColor: C.border, background: C.surface }}>
                                        <div className="font-semibold" style={{ color: check.pass ? C.green : C.text }}>
                                          {check.name}
                                        </div>
                                        <div className="mt-1 leading-5" style={{ color: C.muted }}>
                                          expected {check.expected}{formatUnit(check.unit)} +/- {check.tolerance}{formatUnit(check.unit)}; actual {check.actual == null ? "n/a" : check.actual}{formatUnit(check.unit)}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                                {result?.error && (
                                  <div className="mt-3 rounded-lg border px-3 py-2 text-[11px]" style={{ borderColor: C.border, background: C.surface, color: C.red }}>
                                    {result.error}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="text-sm" style={{ color: C.muted }}>
                          No benchmark checks are defined for this workbench yet.
                        </div>
                      )}
                    </div>
                    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Parameter study
                        </div>
                        <button
                          type="button"
                          onClick={runParameterStudy}
                          disabled={!parameterStudyReady}
                          className="rounded-lg border px-3 py-1.5 text-[11px] font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                          style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                        >
                          Run Study
                        </button>
                      </div>
                      <div className="grid gap-3 md:grid-cols-2">
                        <label className="grid gap-1">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.hint }}>
                            Sweep control
                          </span>
                          <select
                            value={activeParameterStudy?.controlName || parameterStudyControls[0]?.name || ""}
                            onChange={(event) => updateParameterStudyConfig("controlName", event.target.value)}
                            disabled={!parameterStudyControls.length}
                            className="rounded-xl border px-3 py-2 text-sm"
                            style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                          >
                            {!parameterStudyControls.length && <option value="">Run the model to load controls</option>}
                            {parameterStudyControls.map((control) => (
                              <option key={control.name} value={control.name}>
                                {control.name}{formatUnit(getControlUnit(activeWorkbenchEnrichment, control.name))}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="grid gap-1">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.hint }}>
                            Track output
                          </span>
                          <select
                            value={activeParameterStudy?.outputName || numericWorkspaceOutputs[0]?.name || ""}
                            onChange={(event) => updateParameterStudyConfig("outputName", event.target.value)}
                            disabled={!numericWorkspaceOutputs.length}
                            className="rounded-xl border px-3 py-2 text-sm"
                            style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                          >
                            {!numericWorkspaceOutputs.length && <option value="">Run the model to load results</option>}
                            {numericWorkspaceOutputs.map((item) => (
                              <option key={item.name} value={item.name}>
                                {item.name}{formatUnit(getWorkspaceUnit(activeWorkbenchEnrichment, item.name))}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="grid gap-1 md:col-span-2">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.hint }}>
                            Samples
                          </span>
                          <input
                            type="range"
                            min={3}
                            max={9}
                            step={1}
                            value={Math.max(3, Math.min(9, Number(activeParameterStudy?.sampleCount) || 5))}
                            onChange={(event) => updateParameterStudyConfig("sampleCount", Number(event.target.value))}
                            className="w-full accent-sky-500"
                          />
                        </label>
                      </div>
                      {parameterStudyResults.length > 0 && (
                        <div className="mt-3 grid gap-2">
                          {parameterStudyResults.map((row, index) => (
                            <div key={`${row.controlName}-${index}`} className="rounded-xl border px-3 py-2 text-[11px]" style={{ borderColor: C.border, background: C.surface2 }}>
                              <div className="font-semibold">
                                {row.controlName} = {row.controlValue}{formatUnit(getControlUnit(activeWorkbenchEnrichment, row.controlName))}
                              </div>
                              <div className="mt-1" style={{ color: C.muted }}>
                                {row.outputName}: {row.outputValue == null ? "n/a" : row.outputValue}{formatUnit(row.unit)}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {simRightTab === "assembly" && (
                  <div className="space-y-4">
                    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                        Constraint Summary
                      </div>
                      <div className="grid gap-2">
                        {[
                          `${activeConstraints.length} saved constraint${activeConstraints.length === 1 ? "" : "s"}`,
                          `${derivedMechanicalModel.summary.supportCount} supports / anchors`,
                          `${derivedMechanicalModel.summary.springCount} springs`,
                        ].map((item) => (
                          <div key={item} className="rounded-xl border px-3 py-2 text-xs" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                            {item}
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                        Constraints
                      </div>
                      <div className="mb-3 text-[11px] leading-5" style={{ color: C.muted }}>
                        Mates created from attachment points are stored here as assembly relationships for this workbench.
                      </div>
                      {activeConstraints.length ? (
                        <div className="grid gap-2">
                          {activeConstraints.map((constraint) => (
                            <div key={constraint.id} className="rounded-xl border px-3 py-3" style={{ borderColor: C.border, background: C.surface2 }}>
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <div className="text-sm font-semibold" style={{ color: C.text }}>
                                    {describeConstraint(constraint, liveSimElements)}
                                  </div>
                                  <div className="mt-1 text-[11px] leading-5" style={{ color: C.muted }}>
                                    {`${constraint.sourceAttachmentId} -> ${constraint.targetAttachmentId}`}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => deleteConstraint(constraint.id)}
                                  className="rounded-lg border px-2.5 py-1 text-xs font-semibold"
                                  style={{ borderColor: C.border, background: C.surface, color: C.text }}
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="rounded-xl border px-3 py-3 text-sm leading-6" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                          Select a part, choose an attachment point, then use <span style={{ color: C.text, fontWeight: 700 }}>Start Mate</span> to create a saved assembly constraint.
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {simRightTab === "console" && (
                  <div className="flex h-full min-h-[420px] flex-col gap-3">
                    <div className="rounded-2xl border p-3" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Command bridge
                        </div>
                        <button
                          type="button"
                          onClick={insertLastCommandIntoScript}
                          disabled={!lastConsoleCommand}
                          className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                          style={{ borderColor: C.border, background: C.surface2, color: lastConsoleCommand ? C.text : C.hint, opacity: lastConsoleCommand ? 1 : 0.55 }}
                        >
                          Promote to Script
                        </button>
                      </div>
                      <pre className="max-h-[220px] overflow-auto whitespace-pre-wrap text-xs leading-6" style={{ color: C.text }}>
                        {output || "Run the lab or issue a console command to inspect the current workspace."}
                      </pre>
                    </div>
                    <div className="mt-auto flex items-center gap-2">
                      <input
                        ref={consoleInputRef}
                        value={commandInput}
                        onChange={(event) => {
                          setCommandInput(event.target.value);
                          setCommandHistoryIndex(-1);
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" && !event.shiftKey) {
                            event.preventDefault();
                            runConsoleCommand();
                          }
                        }}
                        placeholder="Type a one-line command, for example: theta"
                        className="flex-1 rounded-xl border px-3 py-2 text-sm outline-none"
                        style={{ borderColor: C.border, background: C.surface, color: C.text }}
                      />
                      <button
                        type="button"
                        onClick={runConsoleCommand}
                        className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-white"
                        style={{ background: "linear-gradient(135deg, #0f8d85, #1769d1)" }}
                      >
                        <Play className="h-4 w-4" />
                        Run
                      </button>
                    </div>
                  </div>
                )}

                {simRightTab === "workspace" && (
                  <div className="grid gap-2">
                    {displayWorkspaceItems.length ? displayWorkspaceItems.map((item) => (
                      <div key={item.name} className="rounded-2xl border p-3" style={{ borderColor: C.border, background: C.surface }}>
                        <div className="text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: C.hint }}>
                          {item.name}
                        </div>
                        <div className="mt-1 text-sm font-semibold">{item.preview}</div>
                        <div className="mt-2 text-[11px]" style={{ color: C.muted }}>
                          {item.className} • {item.size[0]}×{item.size[1]} • {item.bytes} bytes
                        </div>
                      </div>
                    )) : (
                      <div className="rounded-2xl border p-4 text-sm" style={{ borderColor: C.border, background: C.surface, color: C.muted }}>
                        Run the current model to populate the workspace.
                      </div>
                    )}
                  </div>
                )}

                {simRightTab === "properties" && (
                  <div className="grid gap-3">
                    {selectedSimElement ? (
                      <>
                        <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                          <div className="mb-2 flex items-center justify-between gap-3">
                            <div>
                              <div className="text-sm font-semibold">{selectedSimElement.name}</div>
                              <div className="mt-1 text-[11px]" style={{ color: C.muted }}>
                                {getSimulationRoleMeta(selectedSimElement.role).label} • {selectedSimElement.type}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={deleteSelectedSimulationElement}
                              className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                              style={{ borderColor: C.border, background: C.surface2, color: C.red }}
                            >
                              Delete
                            </button>
                          </div>

                          <div className="mb-3 grid gap-2">
                            {["rod", "spring", "mass", "anchor", "support", "force"].map((role) => {
                              const meta = getSimulationRoleMeta(role);
                              return (
                              <OpenMatTooltip key={role} content={`${meta.label}: ${meta.description}`} fullWidth>
                                <button
                                  type="button"
                                  onClick={() => convertSelectedSimulationElement(role)}
                                  className="w-full rounded-xl border px-3 py-2 text-left text-sm font-semibold capitalize"
                                  style={{
                                    borderColor: selectedSimElement.role === role ? C.blue : C.border,
                                    background: selectedSimElement.role === role ? C.surface2 : C.surface,
                                    color: selectedSimElement.role === role ? C.blue : C.text,
                                  }}
                                >
                                  <div>{meta.label}</div>
                                  <div className="mt-1 text-[11px] font-normal normal-case" style={{ color: selectedSimElement.role === role ? C.blue : C.muted }}>
                                    {meta.description}
                                  </div>
                                </button>
                              </OpenMatTooltip>
                            )})}
                          </div>

                          {selectedSimElement.source?.kind === "scratch" && (
                            <div className="mb-3 rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                              Linked to ScratchPad geometry #{selectedSimElement.source.shapeId}. Shape edits there can sync back into this scene.
                            </div>
                          )}

                          <OpenMatTooltip content="Open ScratchPad, edit or select one shape, then send it back to replace the currently selected scene part." fullWidth>
                            <button
                              type="button"
                              onClick={openScratchGeometryTool}
                              className="mb-3 w-full rounded-xl border px-3 py-2 text-left text-sm font-semibold"
                              style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                            >
                              Replace This Part From ScratchPad
                            </button>
                          </OpenMatTooltip>
                          <div className="mb-3 text-[11px] leading-5" style={{ color: C.muted }}>
                            Select a scene part first, open ScratchPad, choose one shape, then send it back to replace this part.
                          </div>

                          <div className="grid gap-2">
                            <div className="grid gap-2 md:grid-cols-2">
                              {selectedSimElementPropertySchema.map((field) => (
                                <div
                                  key={field.field}
                                  className={field.type === "text" ? "grid gap-1 md:col-span-2" : "grid gap-1"}
                                >
                                  <label className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.hint }}>
                                    {field.label}{formatUnit(getPropertyFieldUnit(field))}
                                  </label>
                                  <input
                                    type={field.type === "text" ? "text" : "number"}
                                    min={field.type === "number" ? field.min : undefined}
                                    max={field.type === "number" ? field.max : undefined}
                                    step={field.type === "number" ? field.step : undefined}
                                    value={getSimulationPropertyValue(selectedSimElement, field.field)}
                                    onChange={(event) => updateSelectedSimulationElement(field.field, event.target.value)}
                                    className="rounded-xl border px-3 py-2 text-sm outline-none"
                                    style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                                  />
                                </div>
                              ))}
                            </div>

                            {selectedSimElement.type === "polygon" && (
                              <div className="rounded-xl border px-3 py-2 text-sm" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                                Polygon vertices are edited directly in the viewport by dragging attachment points.
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                          <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                            Attachment points
                          </div>
                          <div className="mb-3 text-[11px] leading-5" style={{ color: C.muted }}>
                            Pick a point on this part, then either create a free joint marker or start a Mate to snap that point onto another part.
                          </div>
                          <div className="grid gap-2">
                            {getSimElementAttachmentPoints(selectedSimElement).map((point) => {
                              const active = selectedAttachmentId === point.id;
                              return (
                                <button
                                  key={point.id}
                                  type="button"
                                  onClick={() => setSelectedAttachmentId(point.id)}
                                  className="rounded-xl border px-3 py-2 text-left"
                                  style={{ borderColor: active ? C.blue : C.border, background: active ? C.surface2 : C.surface, color: C.text }}
                                >
                                  <div className="text-sm font-semibold">{point.label}</div>
                                  <div className="mt-1 text-[11px]" style={{ color: C.muted }}>
                                    ({point.x.toFixed(1)}, {point.y.toFixed(1)})
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                          {pendingMateSource ? (
                            <div className="mt-3 rounded-xl border px-3 py-3 text-sm" style={{ borderColor: C.teal, background: C.surface2, color: C.text }}>
                              <div className="font-semibold">Mate mode active</div>
                              <div className="mt-1 text-[11px] leading-5" style={{ color: C.muted }}>
                                Click an attachment point on another part in the viewport to snap this point into place.
                              </div>
                              <button
                                type="button"
                                onClick={cancelPendingMate}
                                className="mt-3 w-full rounded-xl border px-3 py-2 text-sm font-semibold"
                                style={{ borderColor: C.border, background: C.surface, color: C.text }}
                              >
                                Cancel Mate
                              </button>
                            </div>
                          ) : (
                            <div className="mt-3 grid gap-2">
                              <OpenMatTooltip content="Start an assembly-style mate. After clicking this, pick an attachment point on another part to snap the selected point there." fullWidth>
                                <button
                                  type="button"
                                  onClick={beginMateFromSelectedAttachment}
                                  disabled={!selectedAttachment}
                                  className="w-full rounded-xl border px-3 py-2 text-sm font-semibold"
                                  style={{ borderColor: C.border, background: C.surface2, color: selectedAttachment ? C.text : C.hint, opacity: selectedAttachment ? 1 : 0.55 }}
                                >
                                  Start Mate From Selected Point
                                </button>
                              </OpenMatTooltip>
                              <OpenMatTooltip content="Drop a free joint marker at the selected point so you can use it as a visible pivot or reference point." fullWidth>
                                <button
                                  type="button"
                                  onClick={createJointFromAttachment}
                                  disabled={!selectedAttachment}
                                  className="w-full rounded-xl border px-3 py-2 text-sm font-semibold"
                                  style={{ borderColor: C.border, background: C.surface2, color: selectedAttachment ? C.text : C.hint, opacity: selectedAttachment ? 1 : 0.55 }}
                                >
                                  Create Joint Marker From Selected Point
                                </button>
                              </OpenMatTooltip>
                            </div>
                          )}
                        </div>
                      </>
                    ) : (
                      <div className="rounded-2xl border p-4 text-sm" style={{ borderColor: C.border, background: C.surface, color: C.muted }}>
                        <div className="font-semibold" style={{ color: C.text }}>No part selected yet</div>
                        <div className="mt-2">
                          Select a scene part in the viewport or object list to rename it, change what it means physically, replace it from ScratchPad, or mate one of its points to another part.
                        </div>
                        <div className="mt-3 grid gap-2">
                          {getSimulationQuickStart(activeSimulation, controlSpecs.some((control) => control.type === "animate")).slice(1, 4).map((item) => (
                            <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                              {item}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {simRightTab === "reference" && (
                  <div className="grid gap-3">
                    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                        Use this workbench
                      </div>
                      <div className="grid gap-2">
                        {getSimulationQuickStart(activeSimulation, controlSpecs.some((control) => control.type === "animate")).map((item) => (
                          <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                            {item}
                          </div>
                        ))}
                      </div>
                    </div>
                    {activeWorkbenchEnrichment?.units && (
                      <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Units and properties
                        </div>
                        <div className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                          {activeWorkbenchEnrichment.units.system}
                        </div>
                        {Object.entries(activeWorkbenchEnrichment.units.controls || {}).length > 0 && (
                          <div className="mt-3 grid gap-2">
                            {Object.entries(activeWorkbenchEnrichment.units.controls).map(([name, unit]) => (
                              <div key={name} className="rounded-xl border px-3 py-2 text-[11px]" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                                <span style={{ color: C.text, fontWeight: 600 }}>{name}</span>
                                {formatUnit(unit)}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    {activeWorkbenchEnrichment?.materials?.length > 0 && (
                      <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Material presets
                        </div>
                        <div className="grid gap-2">
                          {activeWorkbenchEnrichment.materials.map((preset) => (
                            <div key={preset.label} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                              <div className="font-semibold" style={{ color: C.text }}>{preset.label}</div>
                              <div className="mt-1">{preset.description}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {activeWorkbenchEnrichment?.solver && (
                      <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Solver assumptions
                        </div>
                        <div className="text-sm font-semibold">{activeWorkbenchEnrichment.solver.label}</div>
                        <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                          {activeWorkbenchEnrichment.solver.summary}
                        </div>
                        {activeWorkbenchEnrichment.solver.assumptions?.length > 0 && (
                          <div className="mt-3 grid gap-2">
                            {activeWorkbenchEnrichment.solver.assumptions.map((item) => (
                              <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                                {item}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    {activeWorkbenchEnrichment?.benchmarks?.length > 0 && (
                      <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Validation benches
                        </div>
                        <div className="grid gap-2">
                          {activeWorkbenchEnrichment.benchmarks.map((benchmark) => (
                            <div key={benchmark.id} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                              <div className="font-semibold" style={{ color: C.text }}>{benchmark.label}</div>
                              <div className="mt-1">{benchmark.description}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                        MATLAB compatibility
                      </div>
                      <div className="text-xs leading-5" style={{ color: C.muted }}>
                        OpenMAT is intentionally MATLAB-like, but it is not a drop-in MATLAB runtime. Use this panel to see where current compatibility is strong and where scripts will likely need rewriting.
                      </div>
                      <div className="mt-3 grid gap-3">
                        {[
                          { title: "Works well", items: MATLAB_COMPATIBILITY.worksWell, color: C.green },
                          { title: "Works, but differently", items: MATLAB_COMPATIBILITY.different, color: C.blue },
                          { title: "Not supported yet", items: MATLAB_COMPATIBILITY.notYet, color: C.red },
                          { title: "Rewrite tips", items: MATLAB_COMPATIBILITY.rewriteTips, color: C.amber },
                        ].map((section) => (
                          <div key={section.title} className="rounded-xl border p-3" style={{ borderColor: C.border, background: C.surface2 }}>
                            <div className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: section.color }}>
                              {section.title}
                            </div>
                            <div className="mt-2 grid gap-2">
                              {section.items.map((item) => (
                                <div key={item} className="rounded-lg border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface, color: C.muted }}>
                                  {item}
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    {activeLesson && activeLessonStep && (
                      <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Lesson
                        </div>
                        <div className="text-sm font-semibold">{activeLesson.title}</div>
                        <div className="mt-1 text-xs" style={{ color: C.muted }}>
                          Step {activeLessonStepIndex + 1} of {activeLesson.steps.length}
                        </div>
                        <div className="mt-3 rounded-xl border px-3 py-3" style={{ borderColor: C.border, background: C.surface2 }}>
                          <div className="text-sm font-semibold">{activeLessonStep.title}</div>
                          <div className="mt-1 text-xs leading-6" style={{ color: C.muted }}>
                            {activeLessonStep.body}
                          </div>
                        </div>
                        <div className="mt-3 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveLessonStep(activeLessonStepIndex - 1)}
                            disabled={activeLessonStepIndex <= 0}
                            className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                            style={{ borderColor: C.border, background: C.surface2, color: activeLessonStepIndex <= 0 ? C.hint : C.text, opacity: activeLessonStepIndex <= 0 ? 0.55 : 1 }}
                          >
                            Back
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveLessonStep(activeLessonStepIndex + 1)}
                            disabled={activeLessonStepIndex >= activeLesson.steps.length - 1}
                            className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                            style={{ borderColor: activeLessonStepIndex >= activeLesson.steps.length - 1 ? C.border : C.blue, background: C.surface2, color: activeLessonStepIndex >= activeLesson.steps.length - 1 ? C.hint : C.blue, opacity: activeLessonStepIndex >= activeLesson.steps.length - 1 ? 0.55 : 1 }}
                          >
                            Next
                          </button>
                        </div>
                      </div>
                    )}
                    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                        Interaction model
                      </div>
                      <div className="grid gap-2">
                        {interactionModelItems.map((item) => (
                          <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                            {item}
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                        Learning prompts
                      </div>
                      <div className="grid gap-2">
                        {activeSimulation.prompts.map((item) => (
                          <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                            {item}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex w-14 shrink-0 flex-col border-l" style={{ borderColor: C.border, background: C.surface3 }}>
            {[
              { id: "params", label: "Params", icon: Cpu },
              { id: "properties", label: "Properties", icon: Pencil },
              { id: "assembly", label: "Assembly", icon: Rows3 },
              { id: "results", label: "Results", icon: LineChart },
              { id: "console", label: "Console", icon: Rows3 },
              { id: "workspace", label: "Workspace", icon: Sigma },
              { id: "reference", label: "Reference", icon: AlertCircle },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = simRightTab === tab.id;
              const isTourTarget = tab.id === "params" && activeInteractiveTourTarget === "tour-params";
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSimRightTab((current) => current === tab.id ? "" : tab.id)}
                  className={`m-2 inline-flex h-10 items-center justify-center rounded-xl border ${isTourTarget ? "animate-pulse" : ""}`}
                  style={{
                    borderColor: isTourTarget ? C.blue : active ? C.blue : C.border,
                    background: active ? C.surface2 : C.surface,
                    color: active || isTourTarget ? C.blue : C.muted,
                    ...(isTourTarget
                      ? {
                          boxShadow: `0 0 0 2px rgba(99, 184, 255, 0.45), 0 0 28px rgba(99, 184, 255, 0.2)`,
                        }
                      : {}),
                  }}
                  title={tab.label}
                >
                  <Icon className="h-4 w-4" />
                </button>
              );
            })}
          </div>
        </div>
        )
      ) : (
      <div className="flex min-h-0 flex-1 flex-col overflow-auto lg:flex-row lg:overflow-hidden">
        {sidebarOpen && (
          <div
            className="flex max-h-[42vh] w-full shrink-0 flex-col border-b lg:max-h-none lg:w-[var(--browser-pane-width)] lg:border-b-0 lg:border-r"
            style={{ borderColor: C.border, background: C.surface3, "--browser-pane-width": browserPaneCssWidth }}
          >
            {workspaceMode === "script" ? (
              <div className="flex items-center gap-1 border-b px-3 py-2" style={{ borderColor: C.border }}>
                {browserTabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setBrowserTab(tab.id)}
                    className="rounded-md px-2.5 py-1 text-xs font-semibold"
                    style={{
                      background: browserTab === tab.id ? C.surface : "transparent",
                      color: browserTab === tab.id ? C.text : C.muted,
                      border:
                        browserTab === tab.id
                          ? `1px solid ${C.border}`
                          : "1px solid transparent",
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="border-b px-3 py-3" style={{ borderColor: C.border }}>
                <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                  OpenMAT Sim
                </div>
                <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                  Guided simulation workflow built on the same OpenMAT script, console, and workspace session.
                </div>
              </div>
            )}

            <div className="min-h-0 flex-1 overflow-auto p-3">
              {workspaceMode === "sim" && (
                <div className="space-y-3">
                  <div
                    className="rounded-2xl border px-3 py-2 text-xs leading-5"
                    style={{ borderColor: C.border, background: C.surface, color: C.muted }}
                  >
                    Choose a guided model to load its lab into the shared OpenMAT session. Then use the same controls,
                    figure pane, workspace, and console to explore it.
                  </div>
                  {SIMULATION_WORKSPACES.map((simulation) => {
                    const active = activeSimulation?.id === simulation.id;
                    return (
                      <button
                        key={simulation.id}
                        type="button"
                        onClick={() => openSimulationWorkspace(simulation.id)}
                        className="block w-full rounded-2xl border px-3 py-3 text-left"
                        style={{
                          borderColor: active ? C.blue : C.border,
                          background: active ? C.surface : C.surface2,
                        }}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="text-sm font-semibold">{simulation.title}</div>
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]"
                            style={{ background: active ? "rgba(23, 105, 209, 0.14)" : C.surface, color: active ? C.blue : C.muted }}
                          >
                            {active ? "Active" : "Load"}
                          </span>
                        </div>
                        <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                          {simulation.summary}
                        </div>
                        <div className="mt-2 text-[11px]" style={{ color: C.hint }}>
                          Controls: {simulation.controls.join(", ")}
                        </div>
                      </button>
                    );
                  })}
                  {activeSimulation && (
                    <div
                      className="rounded-2xl border p-4 text-sm leading-6"
                      style={{ borderColor: C.border, background: C.surface }}
                    >
                      <div className="mb-2 font-semibold">{activeSimulation.title} guide</div>
                      <div style={{ color: C.muted }}>{activeSimulation.summary}</div>
                      <div className="mt-3 text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                        What to look for
                      </div>
                      <div className="mt-2 grid gap-2">
                        {activeSimulation.outcomes.map((item) => (
                          <div key={item} className="rounded-xl border px-3 py-2 text-xs" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                            {item}
                          </div>
                        ))}
                      </div>
                      <div className="mt-3 text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                        Prompts
                      </div>
                      <div className="mt-2 grid gap-2">
                        {activeSimulation.prompts.map((item) => (
                          <div key={item} className="rounded-xl border px-3 py-2 text-xs" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                            {item}
                          </div>
                        ))}
                      </div>
                      {activeLesson && activeLessonStep && (
                        <>
                          <div className="mt-3 text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                            Lesson step
                          </div>
                          <div className="mt-2 rounded-xl border px-3 py-3 text-xs" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                            <div className="font-semibold" style={{ color: C.text }}>{activeLessonStep.title}</div>
                            <div className="mt-1">{activeLessonStep.body}</div>
                          </div>
                          <div className="mt-2 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setActiveLessonStep(activeLessonStepIndex - 1)}
                              disabled={activeLessonStepIndex <= 0}
                              className="rounded-lg border px-3 py-1 text-[11px] font-semibold"
                              style={{ borderColor: C.border, background: C.surface, color: activeLessonStepIndex <= 0 ? C.hint : C.text, opacity: activeLessonStepIndex <= 0 ? 0.55 : 1 }}
                            >
                              Back
                            </button>
                            <button
                              type="button"
                              onClick={() => setActiveLessonStep(activeLessonStepIndex + 1)}
                              disabled={activeLessonStepIndex >= activeLesson.steps.length - 1}
                              className="rounded-lg border px-3 py-1 text-[11px] font-semibold"
                              style={{ borderColor: activeLessonStepIndex >= activeLesson.steps.length - 1 ? C.border : C.blue, background: C.surface, color: activeLessonStepIndex >= activeLesson.steps.length - 1 ? C.hint : C.blue, opacity: activeLessonStepIndex >= activeLesson.steps.length - 1 ? 0.55 : 1 }}
                            >
                              Next
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              {workspaceMode === "script" && browserTab === "examples" && (
                <div className="space-y-3">
                  <div
                    className="rounded-2xl border p-4"
                    style={{ borderColor: C.heroBorder, background: C.heroBg, color: C.heroText }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold">OpenMAT Quick Start</div>
                        <div className="mt-1 text-xs leading-5" style={{ color: C.heroMuted }}>
                          Start with a small script, run it, and use the Figure, Workspace, and Console panels to understand what happened.
                        </div>
                      </div>
                      <span
                        className="rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]"
                        style={{ background: C.heroBadgeBg, border: `1px solid ${C.heroBadgeBorder}`, color: C.heroBadgeText }}
                      >
                        Learn First
                      </span>
                    </div>
                    <div className="mt-3 grid gap-2">
                      {OPENMAT_TUTORIAL_CARDS.slice(0, interfaceLevel === "guided" ? 1 : OPENMAT_TUTORIAL_CARDS.length).map((card) => {
                        const example = card.exampleId ? exampleMap[card.exampleId] : null;
                        const Icon = example?.icon || CircleHelp;
                        return (
                          <button
                            key={card.id}
                            type="button"
                            onClick={() => handleTutorialAction(card)}
                            className="flex items-start gap-3 rounded-xl border px-3 py-3 text-left"
                            style={{ borderColor: C.heroBadgeBorder, background: C.heroPillBg, color: C.heroPillText }}
                          >
                            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg" style={{ background: "rgba(255,255,255,0.12)" }}>
                              <Icon className="h-4 w-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-3">
                                <div className="text-sm font-semibold">{card.title}</div>
                                <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ color: C.heroBadgeText }}>
                                  {card.cta}
                                </span>
                              </div>
                              <div className="mt-1 text-xs leading-5" style={{ color: C.heroMuted }}>
                                {card.body}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div
                    className="rounded-2xl border p-4"
                    style={{ borderColor: C.border, background: C.surface }}
                  >
                    <div className="text-sm font-semibold">Use OpenMAT in 60 Seconds</div>
                    <div className="mt-3 grid gap-2">
                      {[
                        "1. Load an example or write a short script in the editor.",
                        "2. Press Run and read Figure first, then Workspace, then Console.",
                        "3. Use slider(...) and animate(...) to rerun the same script with new inputs.",
                        interfaceLevel === "guided"
                          ? "4. Search Functions when you want to find a supported command or see its syntax."
                          : "4. If a script feels broken, check Reference for supported syntax and current limits before assuming MATLAB parity.",
                      ].map((item) => (
                        <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                          {item}
                        </div>
                      ))}
                    </div>
                  </div>
                  {interfaceLevel === "guided" && (
                    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: C.surface2, color: C.blue }}><BookOpen className="h-5 w-5" /></div>
                        <div>
                          <div className="text-sm font-semibold">Learn from working examples</div>
                          <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                            Browse plots, matrices, programming, statistics, interactive controls, and 3D models. Every example includes a line-by-line explanation and output from the real OpenMAT engine.
                          </div>
                        </div>
                      </div>
                      <button type="button" onClick={() => openExampleLibrary()} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold" style={{ borderColor: C.blue, background: C.surface2, color: C.blue }}>
                        <BookOpen className="h-4 w-4" />
                        Explore the example library
                      </button>
                      <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                        Loading an example opens it in a new tab, so your current script stays intact.
                      </div>
                    </div>
                  )}
                  {interfaceLevel === "advanced" && (
                    <>
                  <div
                    className="rounded-2xl border p-4"
                    style={{ borderColor: C.border, background: C.surface }}
                  >
                    <div className="text-sm font-semibold">Current OpenMAT Limits</div>
                    <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                      Strong for numeric scripting, classroom linear algebra, plotting, interactive sliders, and native 3D demos. Not yet a full MATLAB desktop or toolbox replacement.
                    </div>
                    <div className="mt-3 grid gap-2">
                      {[
                        "Good today: matrices, loops, local functions, anonymous functions, plot/hold, subplot, surf/mesh/plot3/scatter3, sliders, animate.",
                        "Missing or partial: toolbox workflows, broad file I/O patterns, classdef/packages, full figure styling, full MATLAB graphics-handle behavior.",
                        "Gradient descent is scriptable here. Color-mapped optimization surfaces and richer per-series styling still need more plotting controls.",
                      ].map((item) => (
                        <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                          {item}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div
                    className="rounded-2xl border px-3 py-2 text-xs leading-5"
                    style={{ borderColor: C.border, background: C.surface, color: C.muted }}
                  >
                    Examples open in a new script tab so your current work stays intact. `Restore`
                    brings back the last session snapshot after resets, imports, or accidental closes.
                  </div>
                  <div
                    className="rounded-2xl border p-4"
                    style={{ borderColor: C.border, background: C.surface }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold">Featured OpenMAT Demos</div>
                        <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                          These are the strongest “show, don’t tell” examples for challenge judges: interactivity, animation, and engineering-style behavior in one click.
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 grid gap-2">
                      {featuredExampleShowcase.map((example) => {
                        const Icon = example.icon;
                        return (
                          <button
                            key={example.id}
                            type="button"
                            onClick={() => openExampleLibrary(example.id)}
                            className="flex items-start gap-3 rounded-xl border px-3 py-3 text-left"
                            style={{ borderColor: C.border, background: C.surface2 }}
                          >
                            <div
                              className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                              style={{ background: "rgba(23, 105, 209, 0.12)" }}
                            >
                              <Icon className="h-4 w-4" style={{ color: C.blue }} />
                            </div>
                            <div>
                              <div className="text-sm font-semibold">{example.label}</div>
                              <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                                {example.description}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  {browserExampleList.map((example) => {
                    const Icon = example.icon;
                    return (
                      <button
                        key={example.id}
                        type="button"
                        onClick={() => openExampleLibrary(example.id)}
                        className="flex w-full items-start gap-3 rounded-2xl border px-3 py-3 text-left"
                        style={{ borderColor: C.border, background: C.surface }}
                      >
                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                          style={{ background: "rgba(23, 105, 209, 0.12)" }}
                        >
                          <Icon className="h-4 w-4" style={{ color: C.blue }} />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="text-sm font-semibold">{example.label}</div>
                            {example.matlabLike && (
                              <span
                                className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]"
                                style={{ background: C.surface2, color: C.blue }}
                              >
                                MATLAB-like
                              </span>
                            )}
                            {example.featured && (
                              <span
                                className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]"
                                style={{ background: C.surface2, color: C.amber }}
                              >
                                Featured
                              </span>
                            )}
                          </div>
                          <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                            {example.description}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                    </>
                  )}
                </div>
              )}

              {workspaceMode === "script" && browserTab === "functions" && (
                <div className="space-y-3">
                  <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
                    <div className="text-sm font-semibold">Function reference</div>
                    <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                      Search the functions documented by the current OpenMAT engine.
                    </div>
                    <input
                      type="search"
                      value={functionQuery}
                      onChange={(event) => setFunctionQuery(event.target.value)}
                      placeholder="Search, for example: atan2d, svd, fprintf"
                      className="mt-3 w-full rounded-xl border px-3 py-2 text-sm outline-none"
                      style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                    />
                  </div>
                  {filteredHelpSections.map((section) => (
                    <section key={section.title} className="rounded-2xl border p-3" style={{ borderColor: C.border, background: C.surface }}>
                      <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: C.hint }}>{section.title}</h3>
                      <div className="mt-2 grid gap-1.5">
                        {section.lines.map((line) => (
                          <code key={line} className="rounded-lg border px-2.5 py-2 text-[11px] leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.text }}>
                            {line}
                          </code>
                        ))}
                      </div>
                    </section>
                  ))}
                  {!filteredHelpSections.length && (
                    <div className="rounded-2xl border p-4 text-sm" style={{ borderColor: C.border, background: C.surface, color: C.muted }}>
                      No documented function matches “{functionQuery}”.
                    </div>
                  )}
                </div>
              )}

              {workspaceMode === "script" && browserTab === "benchmarks" && (
                <div className="space-y-3">
                  <div
                    className="rounded-2xl border p-4 text-sm leading-6"
                    style={{ borderColor: C.border, background: C.surface }}
                  >
                    <div className="mb-2 font-semibold">Benchmark-backed workbenches</div>
                    <div style={{ color: C.muted }}>
                      These benches have solver notes, benchmark checks, and guided presets. They are the fastest way to show that OpenMAT is not just a toy script editor.
                    </div>
                  </div>
                  <div className="grid gap-3">
                    {benchmarkShowcases.map((bench) => (
                      <div
                        key={bench.id}
                        className="rounded-2xl border p-4"
                        style={{ borderColor: C.border, background: C.surface }}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-sm font-semibold">{bench.title}</div>
                            <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                              {bench.summary}
                            </div>
                          </div>
                          <span
                            className="rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]"
                            style={{ background: C.surface2, color: C.text }}
                          >
                            {bench.benchmarkCount} checks
                          </span>
                        </div>
                        <div className="mt-3 text-[11px]" style={{ color: C.muted }}>
                          {bench.solverLabel}
                        </div>
                        <button
                          type="button"
                          onClick={() => openSimulationWorkspace(bench.id)}
                          className="mt-3 w-full rounded-lg border px-3 py-2 text-xs font-semibold"
                          style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                        >
                          Open Workbench
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {workspaceMode === "script" && browserTab === "notes" && (
                <div
                  className="rounded-2xl border p-4 text-sm leading-6"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-2 font-semibold">Roadmap</div>
                  <div style={{ color: C.muted }}>
                    The next MATLAB-like upgrades should focus on workflow: multi-file tabs,
                    subplot layouts, surface commands backed by the app&apos;s 3D grapher, and
                    more numeric helpers such as interpolation and integration tools.
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {sidebarOpen && (
          <div
            className="hidden w-2 shrink-0 cursor-ew-resize border-r lg:flex lg:items-center lg:justify-center"
            style={{ borderColor: C.border, background: C.surface3 }}
            onMouseDown={(event) => {
              event.preventDefault();
              setIsResizingBrowserPane(true);
            }}
            title="Drag to resize example browser"
          >
            <div className="h-12 w-1 rounded-full" style={{ background: C.border }} />
          </div>
        )}

        <div className="flex min-h-[420px] min-w-0 flex-1 flex-col lg:min-h-0">
          <div className="flex items-center justify-between gap-3 border-b px-3 py-2" style={{ borderColor: C.border }}>
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex min-w-0 items-end gap-1 overflow-x-auto pb-1">
                {documents.map((document) => {
                  const active = document.id === activeDocument?.id;
                  return (
                    <div
                      key={document.id}
                      className="flex items-center"
                    >
                      <button
                        type="button"
                        onClick={() => switchDocument(document.id)}
                        onMouseDown={(event) => {
                          if (event.button === 1) {
                            event.preventDefault();
                            closeDocument(document.id);
                          }
                        }}
                        onDoubleClick={() => {
                          if (document.id === activeDocument?.id) renameActiveDocument();
                        }}
                        className="inline-flex items-center gap-2 rounded-t-lg border border-b-0 px-3 py-1.5 pr-2 text-xs font-semibold"
                        style={{
                          background: active ? C.surface : C.surface2,
                          borderColor: C.border,
                          color: active ? C.text : C.muted,
                          transition: "background-color 140ms ease, color 140ms ease, border-color 140ms ease",
                        }}
                        title={document.name}
                        onMouseEnter={(event) => {
                          if (document.id !== activeDocument?.id) {
                            event.currentTarget.style.background = C.surface;
                            event.currentTarget.style.color = C.text;
                          }
                        }}
                        onMouseLeave={(event) => {
                          event.currentTarget.style.background =
                            document.id === activeDocument?.id ? C.surface : C.surface2;
                          event.currentTarget.style.color =
                            document.id === activeDocument?.id ? C.text : C.muted;
                        }}
                      >
                        <span className={crowdedTabs ? "max-w-[74px] truncate" : "max-w-[116px] truncate"} title={document.name}>
                          {compactDocumentLabel(document.name, crowdedTabs)}
                        </span>
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(event) => {
                            event.stopPropagation();
                            closeDocument(document.id);
                          }}
                          onMouseDown={(event) => {
                            event.stopPropagation();
                          }}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              event.stopPropagation();
                              closeDocument(document.id);
                            }
                          }}
                          className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm text-[11px]"
                          style={{
                            color: C.muted,
                            transition: "background-color 140ms ease, color 140ms ease",
                          }}
                          title={`Close ${document.name}`}
                          aria-label={`Close ${document.name}`}
                          onMouseEnter={(event) => {
                            event.currentTarget.style.background = "rgba(220, 38, 38, 0.14)";
                            event.currentTarget.style.color = "#f87171";
                          }}
                          onMouseLeave={(event) => {
                            event.currentTarget.style.background = "transparent";
                            event.currentTarget.style.color = C.muted;
                          }}
                        >
                          <X className="h-3 w-3" />
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={createNewDocument}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border text-xs font-semibold"
                style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                title="New script tab"
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => folderImportRef.current?.click()}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border text-xs font-semibold"
                style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                title="Open a project folder (scripts, function files and data become tabs)"
                aria-label="Open project folder"
              >
                <FolderOpen className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={exportActiveDocument}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border text-xs font-semibold"
                style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                title={`Download ${activeDocument?.name || "this tab"}`}
                aria-label="Download this tab"
              >
                <Download className="h-4 w-4" />
              </button>
            </div>
            <div className="text-[11px]" style={{ color: C.muted }}>
              Cmd/Ctrl + Enter to run
            </div>
          </div>

          <div className="min-h-0 min-w-0 flex-1 p-2 md:p-3">
            <Editor
              height="100%"
              beforeMount={setupOpenCalcMonaco}
              defaultLanguage="openmat"
              language="openmat"
              theme={monacoTheme}
              value={code}
              onChange={(value) => setCode(value || "")}
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                lineHeight: 22,
                scrollBeyondLastLine: false,
                automaticLayout: true,
                wordWrap: "on",
                padding: { top: 16, bottom: 16 },
              }}
              onMount={(editor, monaco) => {
                monacoRef.current = monaco;
                monaco.editor.setTheme(monacoTheme);
                editor.addCommand(1024 | 3, () => {
                  runCode();
                });
              }}
            />
          </div>
        </div>

        <div
          className="hidden w-2 shrink-0 cursor-ew-resize border-l border-r lg:flex lg:items-center lg:justify-center"
          style={{ borderColor: C.border, background: C.surface3 }}
          onMouseDown={(event) => {
            event.preventDefault();
            setIsResizingRightPane(true);
          }}
          title="Drag to resize workspace pane"
        >
          <div
            className="h-12 w-1 rounded-full"
            style={{ background: C.border }}
          />
        </div>

        <div
          className="flex min-h-[420px] w-full min-w-0 shrink-0 flex-col border-t lg:min-h-0 lg:w-[var(--right-pane-width)] lg:border-t-0"
          style={{
            borderColor: C.border,
            background: C.surface2,
            "--right-pane-width": rightPaneCssWidth,
          }}
        >
          <div
            className="flex items-center gap-1 border-b px-3 py-2"
            style={{ borderColor: C.border }}
          >
            {workspaceTabs.map((tab) => {
              const Icon = tab.icon;
              const active = workspaceTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setWorkspaceTab(tab.id)}
                  className="inline-flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-semibold"
                  style={{
                    background: active ? C.surface : "transparent",
                    color: active ? C.text : C.muted,
                    border: active ? `1px solid ${C.border}` : "1px solid transparent",
                  }}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="min-h-0 flex-1 overflow-auto p-3">
            {workspaceTab === "plot" && (
              <div className="space-y-3">
                {workspaceMode === "sim" && activeSimulation && (
                  <div
                    className="rounded-2xl border p-3"
                    style={{ borderColor: C.border, background: C.surface }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                          Simulation Workbench
                        </div>
                        <div className="mt-1 text-sm font-semibold">{activeSimulation.title}</div>
                        <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                          {activeSimulation.summary}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => openSimulationWorkspace(activeSimulation.id)}
                        className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                        style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                      >
                        Load Guided Lab
                      </button>
                    </div>
                    <div className="mt-3 grid gap-2 md:grid-cols-3">
                      {activeSimulation.outcomes.map((item) => (
                        <div
                          key={item}
                          className="rounded-xl border px-3 py-2 text-xs"
                          style={{ borderColor: C.border, background: C.surface2, color: C.muted }}
                        >
                          {item}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div
                  className="rounded-2xl border p-3"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                    Figure
                  </div>
                  {displayFigureJson || surfaceConfig ? (
                    <>
                      <div className="mb-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={togglePlotFocus}
                          className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                          style={{ borderColor: isPlotFocused ? C.blue : C.border, background: C.surface2, color: isPlotFocused ? C.blue : C.text }}
                        >
                          <Maximize2 className="h-3.5 w-3.5" />
                          {isPlotFocused ? "Exit Focus" : "Focus Plot"}
                        </button>
                        {surfaceConfig && (
                          <button
                            type="button"
                            onClick={() => setPlotKind((current) => current === "3d" ? "2d" : "3d")}
                            className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                            style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                          >
                            {plotKind === "3d" ? "Show 2D" : "Show 3D"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setFigureJson((current) => scaleFigureBounds(current, 0.8))}
                          className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                          style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                        >
                          <ZoomIn className="h-3.5 w-3.5" />
                          Zoom In
                        </button>
                        <button
                          type="button"
                          onClick={() => setFigureJson((current) => scaleFigureBounds(current, 1.25))}
                          className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                          style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                        >
                          <ZoomOut className="h-3.5 w-3.5" />
                          Zoom Out
                        </button>
                        <button
                          type="button"
                          onClick={() => setFigureJson(baseFigureJson)}
                          className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                          style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                        >
                          <Scan className="h-3.5 w-3.5" />
                          Reset View
                        </button>
                        <button
                          type="button"
                          onClick={() => setFigureJson((current) => toggleFigureGrid(current))}
                          className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                          style={{
                            borderColor: figureMeta.hasGrid ? C.blue : C.border,
                            background: figureMeta.hasGrid ? C.surface : C.surface2,
                            color: figureMeta.hasGrid ? C.blue : C.text,
                          }}
                        >
                          <Grid3X3 className="h-3.5 w-3.5" />
                          Grid
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsPlotWindowOpen(true)}
                          disabled={!(displayFigureJson || surfaceConfig)}
                          className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                          style={{ borderColor: C.border, background: C.surface2, color: C.text, opacity: displayFigureJson || surfaceConfig ? 1 : 0.5 }}
                        >
                          <Maximize2 className="h-3.5 w-3.5" />
                          Full Screen
                        </button>
                      </div>
                      <div className="mb-2 flex items-center justify-between gap-3 text-[11px]" style={{ color: C.muted }}>
                        <span>{plotKind === "3d" ? "OpenMAT 3D viewport" : `Axis mode: ${figureMeta.axisMode}`}</span>
                        <span>{plotKind === "3d" ? "Use `surf`, `mesh`, `surfc`, `plot3`, `scatter3`, and `animate(...)` to drive the local 3D view." : "Use `axis equal`, `axis tight`, `xlim`, and `ylim` in scripts."}</span>
                      </div>
                      {plotKind === "3d" && surfaceConfig ? (
                        <div className="h-[72vh] min-h-[680px] overflow-hidden rounded-2xl border" style={{ borderColor: C.border }}>
                          <OpenMatGrapher3D
                            embedded
                            isOpen
                            launchConfig={surfaceConfig}
                            onClose={() => {
                              setSurfaceConfig(null);
                              setPlotKind("2d");
                            }}
                            onSwitchTo2D={() => setPlotKind("2d")}
                            onSwitchToJSX={() => openGrapher({ mode: "pro" })}
                          />
                        </div>
                      ) : renderOpenMatFigure(displayFigureJson, C)}
                      {controlSpecs.length > 0 && (
                        <div
                          className="mt-4 rounded-2xl border p-3"
                          style={{ borderColor: C.border, background: C.surface2 }}
                        >
                          <div className="mb-3 flex items-center justify-between gap-3">
                            <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                              Controls
                            </div>
                            <div className="text-[11px]" style={{ color: C.muted }}>
                              Slider changes rerun the script.
                            </div>
                          </div>
                          <div className="grid gap-3 md:grid-cols-2">
                            {controlSpecs.map((control) => {
                              const currentValue = Object.prototype.hasOwnProperty.call(controlValues, control.name)
                                ? Number(controlValues[control.name])
                                : control.value;
                              return (
                                <div
                                  key={control.name}
                                  className="rounded-xl border px-3 py-3"
                                  style={{ borderColor: C.border, background: C.surface }}
                                >
                                  <div className="mb-2 flex items-center justify-between gap-3">
                                    <div>
                                      <span className="font-mono text-sm font-semibold">{control.name}</span>
                                      <div className="text-[11px]" style={{ color: C.muted }}>
                                        {control.type === "animate" ? "Animated parameter" : "Interactive parameter"}
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      {control.type === "animate" && (
                                        <>
                                          <button
                                            type="button"
                                            onClick={() => toggleAnimatedControl(control.name)}
                                            className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold"
                                            style={{
                                              borderColor: controlPlayback[control.name]?.playing ? C.blue : C.border,
                                              background: C.surface2,
                                              color: controlPlayback[control.name]?.playing ? C.blue : C.text,
                                            }}
                                          >
                                            {controlPlayback[control.name]?.playing ? (
                                              <Pause className="h-3 w-3" />
                                            ) : (
                                              <Play className="h-3 w-3" />
                                            )}
                                            {controlPlayback[control.name]?.playing ? "Pause" : "Play"}
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => resetAnimatedControl(control.name)}
                                            className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold"
                                            style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                                          >
                                            <RefreshCw className="h-3 w-3" />
                                            Reset
                                          </button>
                                        </>
                                      )}
                                      <input
                                        type="number"
                                        value={currentValue}
                                        min={control.min}
                                        max={control.max}
                                        step={control.step}
                                        onChange={(event) => updateControlValue(control.name, event.target.value)}
                                        className="w-24 rounded-md border px-2 py-1 text-xs"
                                        style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                                      />
                                    </div>
                                  </div>
                                  <input
                                    type="range"
                                    min={control.min}
                                    max={control.max}
                                    step={control.step}
                                    value={currentValue}
                                    onChange={(event) => updateControlValue(control.name, event.target.value)}
                                    className="w-full accent-cyan-500"
                                  />
                                  <div className="mt-2 flex items-center justify-between text-[11px]" style={{ color: C.muted }}>
                                    <span>{control.min}</span>
                                    <span>
                                      step {control.step}
                                      {control.type === "animate" ? ` • speed ${control.speed || 1}x` : ""}
                                    </span>
                                    <span>{control.max}</span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div
                      className="rounded-xl border px-3 py-10 text-center text-sm"
                      style={{ borderColor: C.border, color: C.muted }}
                    >
                      Run a script with `plot`, `stem`, `area`, `scatter`, or `bar` to render a figure here.
                    </div>
                  )}
                </div>
                {surfaceConfig && (
                  <button
                    type="button"
                    onClick={() => openGrapher(surfaceConfig)}
                    className="w-full rounded-xl border px-3 py-2 text-sm font-semibold"
                    style={{ borderColor: C.border, background: C.surface, color: C.text }}
                  >
                    Open Separate 3D Window
                  </button>
                )}
              </div>
            )}

              {workspaceTab === "console" && (
                <div
                  ref={outputRef}
                  className="grid min-h-[220px] gap-3 rounded-2xl border p-4"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div
                      className="text-xs font-semibold uppercase tracking-[0.18em]"
                      style={{ color: C.hint }}
                    >
                      Command Window
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={insertLastCommandIntoScript}
                        disabled={!lastConsoleCommand}
                        className="rounded-md border px-2.5 py-1 text-[11px] font-semibold"
                        style={{
                          borderColor: C.border,
                          background: C.surface2,
                          color: lastConsoleCommand ? C.text : C.hint,
                          opacity: lastConsoleCommand ? 1 : 0.55,
                        }}
                        title="Append the last console command to the active script"
                      >
                        Promote to Script
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCommandInput("");
                          setCommandHistoryIndex(-1);
                          consoleInputRef.current?.focus();
                        }}
                        className="rounded-md border px-2.5 py-1 text-[11px] font-semibold"
                        style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                      >
                        Clear Input
                      </button>
                    </div>
                  </div>
                  <div
                    className="rounded-xl border px-3 py-3"
                    style={{ borderColor: C.border, background: C.surface3 }}
                  >
                    <label
                      htmlFor="openmat-command-input"
                      className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.18em]"
                      style={{ color: C.hint }}
                    >
                      Command
                    </label>
                    <div className="flex items-center gap-2">
                      <span
                        className="shrink-0 text-sm font-semibold"
                        style={{ color: C.blue }}
                      >
                        &gt;&gt;
                      </span>
                      <input
                        id="openmat-command-input"
                        ref={consoleInputRef}
                        type="text"
                        value={commandInput}
                        onChange={(event) => {
                          setCommandInput(event.target.value);
                          setCommandHistoryIndex(-1);
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" && !event.shiftKey) {
                            event.preventDefault();
                            runConsoleCommand();
                            return;
                          }
                          if (event.key === "ArrowUp") {
                            if (!commandHistory.length) return;
                            event.preventDefault();
                            const nextIndex =
                              commandHistoryIndex < 0
                                ? commandHistory.length - 1
                                : Math.max(0, commandHistoryIndex - 1);
                            setCommandHistoryIndex(nextIndex);
                            setCommandInput(commandHistory[nextIndex] || "");
                            return;
                          }
                          if (event.key === "ArrowDown") {
                            if (!commandHistory.length) return;
                            event.preventDefault();
                            if (commandHistoryIndex < 0) return;
                            const nextIndex = commandHistoryIndex + 1;
                            if (nextIndex >= commandHistory.length) {
                              setCommandHistoryIndex(-1);
                              setCommandInput("");
                              return;
                            }
                            setCommandHistoryIndex(nextIndex);
                            setCommandInput(commandHistory[nextIndex] || "");
                          }
                        }}
                        placeholder="Try: x = 0:0.1:10"
                        className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                        style={{ color: C.text }}
                      />
                      <button
                        type="button"
                        onClick={runConsoleCommand}
                        disabled={running || !commandInput.trim()}
                        className="rounded-md px-3 py-1.5 text-xs font-semibold"
                        style={{
                          background: running || !commandInput.trim() ? C.surface2 : C.blue,
                          color: running || !commandInput.trim() ? C.hint : "#06121f",
                          opacity: running || !commandInput.trim() ? 0.7 : 1,
                        }}
                      >
                        Run
                      </button>
                    </div>
                    <div className="mt-2 text-[11px]" style={{ color: C.muted }}>
                      Up/Down recalls command history. Commands run against the current workspace without changing the file.
                    </div>
                  </div>
                  <div
                    className="rounded-xl border p-3"
                    style={{ borderColor: C.border, background: C.surface2 }}
                  >
                    <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                      Session State
                    </div>
                    <div className="grid gap-1 text-xs" style={{ color: C.muted }}>
                      {sessionSummary.map((item) => (
                        <div key={item}>{item}</div>
                      ))}
                      <div>
                        Workspace context: {hasWorkspaceContext ? "ready for console commands" : "run a script first"}
                      </div>
                    </div>
                  </div>
                  <div
                    className="rounded-xl border p-3"
                    style={{ borderColor: C.border, background: C.surface2 }}
                  >
                    <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                      Last Run
                    </div>
                    {lastRunReport ? (
                      <div className="grid gap-1 text-xs" style={{ color: C.muted }}>
                        <div>Status: <span style={{ color: lastRunReport.status === "ok" ? C.green : C.red, fontWeight: 700 }}>{lastRunReport.status === "ok" ? "ok" : "error"}</span></div>
                        <div>Source: {lastRunReport.source}</div>
                        <div>Figure: {lastRunReport.figureKind}</div>
                        <div>Workspace vars: {lastRunReport.variableCount}</div>
                        <div>Interactive controls: {lastRunReport.controlCount}</div>
                        {lastRunReport.compatibilityWarnings?.length > 0 && (
                          <div className="rounded-lg border px-3 py-2 leading-5" style={{ borderColor: C.amber, background: "rgba(245, 158, 11, 0.12)", color: C.text }}>
                            <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: C.amber }}>
                              MATLAB compatibility notes
                            </div>
                            <div className="grid gap-1">
                              {lastRunReport.compatibilityWarnings.map((warning) => (
                                <div key={warning}>{warning}</div>
                              ))}
                            </div>
                          </div>
                        )}
                        <div className="rounded-lg border px-3 py-2 leading-5" style={{ borderColor: C.border, background: C.surface, color: C.text }}>
                          {lastRunReport.outputPreview}
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs" style={{ color: C.muted }}>
                        Run a script or console command to capture diagnostics here.
                      </div>
                    )}
                  </div>
                  {commandHistory.length > 0 && (
                    <div
                      className="rounded-xl border p-3"
                      style={{ borderColor: C.border, background: C.surface2 }}
                    >
                      <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                        Recent Commands
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {commandHistory.slice(-8).reverse().map((entry, index) => (
                          <button
                            key={`${entry}-${index}`}
                            type="button"
                            onClick={() => {
                              setCommandInput(entry);
                              setCommandHistoryIndex(-1);
                              consoleInputRef.current?.focus();
                            }}
                            className="rounded-md border px-2.5 py-1 text-left text-[11px] font-mono"
                            style={{ borderColor: C.border, background: C.surface, color: C.text }}
                            title={entry}
                          >
                            {entry.length > 36 ? `${entry.slice(0, 33)}...` : entry}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <pre
                    className="whitespace-pre-wrap break-words text-sm leading-6"
                    style={{ color: output.startsWith("Error:") ? C.red : C.text }}
                  >
                    {output || "Run a script to see matrix output, variables, or plots here."}
                  </pre>
                </div>
              )}

            {workspaceTab === "workspace" && (
              <div className="grid gap-3">
                <div
                  className="rounded-2xl border p-3"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                      Workspace Overview
                    </div>
                    <button
                      type="button"
                      onClick={exportSelectedVariableCsv}
                      className="rounded-md border px-2.5 py-1 text-[11px] font-semibold"
                      style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                    >
                      Export Selected CSV
                    </button>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {[
                      `${workspaceOverview.variableCount} live variable${workspaceOverview.variableCount === 1 ? "" : "s"}`,
                      `${workspaceOverview.matrixCount} matrix/array item${workspaceOverview.matrixCount === 1 ? "" : "s"}`,
                      `${workspaceOverview.scalarCount} scalar/string item${workspaceOverview.scalarCount === 1 ? "" : "s"}`,
                      `${workspaceOverview.bytes} total bytes estimated`,
                    ].map((item) => (
                      <div
                        key={item}
                        className="rounded-xl border px-3 py-2 text-xs"
                        style={{ borderColor: C.border, background: C.surface2, color: C.muted }}
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
                <div
                  className="rounded-2xl border p-3"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                    Workspace
                  </div>
                  {displayWorkspaceItems.length ? (
                    <div className="space-y-2">
                      {displayWorkspaceItems.map((item) => {
                        const active = selectedVariable?.name === item.name;
                        return (
                          <button
                            key={item.name}
                            type="button"
                            onClick={() => setSelectedVariable(item)}
                            className="block w-full rounded-xl border px-3 py-2 text-left"
                            style={{
                              borderColor: active ? C.blue : C.border,
                              background: active ? C.surface2 : C.surface,
                            }}
                          >
                            <div className="flex items-center justify-between gap-3">
                              <span className="font-mono text-sm font-semibold">{item.name}</span>
                              <span className="text-[11px]" style={{ color: C.muted }}>
                                {item.size.join("x")}
                              </span>
                            </div>
                            <div className="mt-1 text-[11px]" style={{ color: C.muted }}>
                              {item.className} • {item.bytes} bytes
                            </div>
                            <div className="mt-1 text-xs" style={{ color: C.text }}>
                              {item.preview}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-xl border px-3 py-6 text-center text-sm" style={{ borderColor: C.border, color: C.muted }}>
                      Run a script to populate the workspace browser.
                    </div>
                  )}
                </div>

                {selectedVariable && (
                  <div
                    className="rounded-2xl border p-3"
                    style={{ borderColor: C.border, background: C.surface }}
                  >
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <div className="font-mono text-sm font-semibold">{selectedVariable.name}</div>
                      <div className="text-[11px]" style={{ color: C.muted }}>
                        {selectedVariable.className}
                      </div>
                    </div>
                    <div className="mb-2 text-[11px]" style={{ color: C.muted }}>
                      Size {selectedVariable.size.join(" x ")} • {selectedVariable.bytes} bytes
                    </div>
                    {selectedVariableMatrixSummary && (
                      <div className="mb-3 grid gap-2 sm:grid-cols-2">
                        {[
                          `rank = ${selectedVariableMatrixSummary.rank}`,
                          selectedVariableMatrixSummary.square
                            ? `det = ${selectedVariableMatrixSummary.determinant == null ? "n/a" : Number(selectedVariableMatrixSummary.determinant.toFixed(6))}`
                            : "det = rectangular",
                          selectedVariableMatrixSummary.square
                            ? `invertible = ${selectedVariableMatrixSummary.invertible ? "yes" : "no"}`
                            : `nullity = ${selectedVariableMatrixSummary.nullity}`,
                          selectedVariableMatrixSummary.square
                            ? `symmetric = ${selectedVariableMatrixSummary.symmetric ? "yes" : "no"}`
                            : `orth cols = ${selectedVariableMatrixSummary.orthBasisColumns}`,
                          selectedVariableMatrixSummary.square
                            ? `orthogonal = ${selectedVariableMatrixSummary.orthogonal ? "yes" : "no"}`
                            : `pivot cols = ${selectedVariableMatrixSummary.pivots.map((pivot) => pivot.col + 1).join(", ") || "none"}`,
                          selectedVariableMatrixSummary.square
                            ? `cond = ${Number.isFinite(selectedVariableMatrixSummary.condition) ? Number(selectedVariableMatrixSummary.condition.toFixed(4)) : "inf"}`
                            : `null basis = ${selectedVariableMatrixSummary.nullBasisColumns}`,
                        ].map((item) => (
                          <div
                            key={item}
                            className="rounded-xl border px-3 py-2 text-xs"
                            style={{ borderColor: C.border, background: C.surface2, color: C.muted }}
                          >
                            {item}
                          </div>
                        ))}
                      </div>
                    )}
                    <pre
                      className="max-h-[240px] overflow-auto rounded-xl border p-3 text-xs leading-6"
                      style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                    >
                      {formatValue(selectedVariable.value)}
                    </pre>
                    {selectedVariableMatrixSummary?.rrefMatrix?.length > 0 && (
                      <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                        <div>
                          <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                            RREF
                          </div>
                          <pre
                            className="max-h-[220px] overflow-auto rounded-xl border p-3 text-xs leading-6"
                            style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                          >
                            {formatValue(selectedVariableMatrixSummary.rrefMatrix)}
                          </pre>
                        </div>
                        <div>
                          <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                            Row reduction steps
                          </div>
                          <div className="max-h-[220px] space-y-2 overflow-auto">
                            {(selectedVariableMatrixSummary.rrefSteps.length ? selectedVariableMatrixSummary.rrefSteps : [{ label: "Matrix was already in reduced row echelon form." }])
                              .slice(0, 8)
                              .map((step, index) => (
                                <div
                                  key={`${step.label}-${index}`}
                                  className="rounded-xl border px-3 py-2 text-xs leading-5"
                                  style={{ borderColor: C.border, background: C.surface2, color: C.muted }}
                                >
                                  <div className="font-semibold" style={{ color: C.text }}>
                                    Step {index + 1}
                                  </div>
                                  <div>{step.label}</div>
                                </div>
                              ))}
                            {selectedVariableMatrixSummary.rrefSteps.length > 8 && (
                              <div className="rounded-xl border px-3 py-2 text-xs" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                                {selectedVariableMatrixSummary.rrefSteps.length - 8} more elimination step(s) omitted for readability.
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {workspaceTab === "reference" && (
              <div className="space-y-3">
                <div
                  className="rounded-2xl border p-4 text-sm leading-6"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-3 font-semibold">Start Here</div>
                  <div className="grid gap-2">
                    {[
                      "1. Editor: load an example or write a short script.",
                      "2. Run: execute the active tab and let Figure, Workspace, and Console update together.",
                      "3. Figure: trust plots first when checking if a script worked.",
                      "4. Workspace: inspect arrays and scalars after the run, not during every loop iteration.",
                      "5. Console: test one-liners against the latest workspace state, then promote useful commands back into the script.",
                    ].map((item) => (
                      <div
                        key={item}
                        className="rounded-xl border px-3 py-2"
                        style={{ borderColor: C.border, background: C.surface2, color: C.muted }}
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  className="rounded-2xl border p-4 text-sm leading-6"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-3 font-semibold">Interaction Model</div>
                  <div className="grid gap-2">
                    {interactionModelItems.map((item) => (
                      <div
                        key={item}
                        className="rounded-xl border px-3 py-2"
                        style={{ borderColor: C.border, background: C.surface2, color: C.muted }}
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  className="rounded-2xl border p-4 text-sm leading-6"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-3 font-semibold">Supported features</div>
                  <div className="grid gap-2">
                    {[
                      "A = [1 2; 3 4]",
                      "x = A \\\\ b",
                      "rref(A) / rank(A) / det(A)",
                      "[L, U, P] = lu(A)",
                      "null(A) / orth(A) / cond(A)",
                      "A' transpose",
                      "x = 0:0.1:2*pi",
                      "x(1:5) indexing",
                      ".*  ./  .^",
                      "[V, D] = eig(A)",
                      "[Q, R] = qr(A)",
                      "plot / scatter / bar / stem / area",
                      "hold on / clf / legend / xlim / ylim",
                      "zeros / ones / eye / rand / meshgrid",
                      "polyfit / polyval / diff / cumsum",
                      "fft / ifft / norm / trace / diag",
                      "dot / cross / logspace",
                      "Fix MATLAB button for pasted ZyBooks syntax",
                    ].map((item) => (
                      <div
                        key={item}
                        className="rounded-xl border px-3 py-2 font-mono text-xs"
                        style={{ borderColor: C.border, background: C.surface2 }}
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  className="rounded-2xl border p-4 text-sm leading-6"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-2 font-semibold">Classroom MATLAB workflow</div>
                  <div className="grid gap-2">
                    {[
                      "Use Fix MATLAB after pasting ZyBooks or lecture code. It normalizes smart quotes, odd dashes, and spaced elementwise operators like X .^ 2.",
                      "If OpenMAT sees symbolic-toolbox or toolbox-heavy commands, Last Run will flag them instead of pretending the script should work unchanged.",
                      "Select any matrix in Workspace to inspect rank, determinant, conditioning, invertibility, and a row-reduction summary.",
                    ].map((item) => (
                      <div
                        key={item}
                        className="rounded-xl border px-3 py-2 text-xs"
                        style={{ borderColor: C.border, background: C.surface2, color: C.muted }}
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  className="rounded-2xl border p-4 text-sm leading-6"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-2 font-semibold">Optimization and color limits</div>
                  <div className="grid gap-2">
                    {[
                      "Gradient descent and other iterative optimization demos are scriptable today with loops, sliders, surf(...), and plot3(...).",
                      "The current plotting layer is still lighter than MATLAB for colormap, colorbar, shading interp, and rich per-series styling.",
                      "If you want a challenge-ready optimization demo right now, use geometry, motion, and an overlaid path before relying on advanced color semantics.",
                    ].map((item) => (
                      <div
                        key={item}
                        className="rounded-xl border px-3 py-2 text-xs"
                        style={{ borderColor: C.border, background: C.surface2, color: C.muted }}
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  className="rounded-2xl border p-4 text-sm leading-6"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-2 font-semibold">Native plotting and data workflow</div>
                  <div className="grid gap-2">
                    {[
                      "2D figures render inside OpenMAT and keep axis/grid state local to the session.",
                      "surf(...) and mesh(...) populate the integrated 3D viewport and can open in the separate 3D grapher.",
                      "Session export/import preserves scripts, tabs, controls, and workbench state as OpenMAT JSON.",
                      "MATLAB-style .m files can be imported into new tabs, and active tabs can be exported back out as .m.",
                      "CSV/TSV data can be imported into a generated OpenMAT script, and selected workspace tables can be exported to CSV.",
                    ].map((item) => (
                      <div
                        key={item}
                        className="rounded-xl border px-3 py-2 text-xs"
                        style={{ borderColor: C.border, background: C.surface2, color: C.muted }}
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  className="rounded-2xl border p-4 text-sm leading-6"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-2 font-semibold">Benchmark credibility</div>
                  <div style={{ color: C.muted }}>
                    OpenMAT is strongest when it pairs a MATLAB-like script with a benchmark-backed workbench. Use the browser&apos;s <span style={{ color: C.text, fontWeight: 700 }}>Benchmarks</span> tab to open projectile, beam, machining, and vibration benches that expose solver assumptions and validation checks directly in the UI.
                  </div>
                </div>

                <div
                  className="rounded-2xl border p-4 text-sm leading-6"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-2 font-semibold">What OpenMAT Is</div>
                  <div style={{ color: C.muted }}>
                    OpenMAT is a MATLAB-like scripting layer implemented inside the browser on top of
                    a local math engine and Open Calc&apos;s figure system. It is not raw JavaScript,
                    not Python, and not full MATLAB compatibility. The user language is intentionally
                    hybrid so we can keep matrix-first syntax while staying browser-native.
                  </div>
                </div>

                <div
                  className="rounded-2xl border p-4 text-sm leading-6"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-2 font-semibold">Current modes</div>
                  <div style={{ color: C.muted }}>
                    Script Mode is the MATLAB-like workspace for editing, running, plotting, and using the console.
                    Simulation Mode adds a guided layer for focused labs without leaving the same session.
                  </div>
                </div>

                <div
                  className="rounded-2xl border p-4 text-sm leading-6"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-2 font-semibold">Foundation for OpenMAT Sim</div>
                  <div style={{ color: C.muted }}>
                    The next guided simulation workspace should sit on top of this same engine and
                    session model. Script Mode stays MATLAB-like, while Simulation Mode can become
                    more ANSYS-like with project trees, setup panels, solver controls, and results
                    views that still feed the same workspace, figures, and console.
                  </div>
                </div>

                <div
                  className="rounded-2xl border p-4 text-sm leading-6"
                  style={{ borderColor: C.border, background: C.surface }}
                >
                  <div className="mb-2 font-semibold">Docs To Keep Updated</div>
                  <div style={{ color: C.muted }}>
                    Keep these in sync as features land: `docs/guides/openmat.md`, the in-app Reference tab,
                    built-in `help`, and the example scripts. If a feature only exists in code, OpenMAT
                    becomes harder to learn and harder to extend.
                  </div>
                </div>

                <div
                  className="rounded-2xl border px-4 py-3 text-sm leading-6"
                  style={{
                    borderColor: "rgba(178, 106, 0, 0.22)",
                    background: "rgba(178, 106, 0, 0.08)",
                    color: C.text,
                  }}
                >
                  <div className="mb-1 flex items-center gap-2 font-semibold" style={{ color: C.amber }}>
                    <AlertCircle className="h-4 w-4" />
                    Current limitation
                  </div>
                  This is already strong for matrix algebra, plotting, and classroom-style labs,
                  but it is still not full MATLAB yet. The next leap is desktop workflow polish:
                  multi-document tabs, richer subplot layouts, and deeper integration with the
                  app&apos;s 3D and symbolic tooling.
                </div>
              </div>
            )}

            {workspaceTab === "normalized" && (
              <pre
                className="max-h-full overflow-auto rounded-2xl border p-4 text-xs leading-6"
                style={{ borderColor: C.border, background: C.surface, color: C.text }}
              >
                {normalizedPreview || "Run a script to inspect the normalized form."}
              </pre>
            )}
          </div>
        </div>
      </div>
      )}

      <OpenMatPlotWindow
        isOpen={isPlotWindowOpen}
        onClose={() => setIsPlotWindowOpen(false)}
        figureJson={displayFigureJson}
        figureMeta={figureMeta}
        surfaceConfig={surfaceConfig}
        plotKind={plotKind}
        onOpenSeparate3D={() => surfaceConfig && openGrapher(surfaceConfig)}
        C={C}
      />

      {exampleLibraryOpen && (
        <OpenMatExampleLibraryModal
          key={exampleLibraryInitialId}
          examples={EXAMPLES}
          initialExampleId={exampleLibraryInitialId}
          C={C}
          onClose={() => setExampleLibraryOpen(false)}
          onLoadExample={loadExampleFromLibrary}
        />
      )}

      {helpOpen && (
        <div
          className="fixed inset-0 z-[130] flex items-stretch justify-end bg-slate-950/55 backdrop-blur-[2px]"
          onClick={() => setHelpOpen(false)}
        >
          <div
            className="flex h-full w-full max-w-[900px] flex-col border-l shadow-2xl"
            style={{ borderColor: C.border, background: C.isDark ? "#07101d" : "#ffffff" }}
            onClick={(event) => event.stopPropagation()}
          >
            <div
              className="flex items-center justify-between gap-3 border-b px-5 py-4"
              style={{ borderColor: C.border }}
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                  OpenMAT Help
                </div>
                <div className="mt-1 text-sm" style={{ color: C.muted }}>
                  Rendered from <code>docs/guides/openmat.md</code> so the in-app help stays aligned with the docs.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                title="Close help"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-auto px-5 py-5" style={{ background: C.isDark ? "#07101d" : "#ffffff" }}>
              <MarkdownProse
                text={helpMarkdown}
                className="[&_code]:rounded [&_code]:bg-slate-100 [&_code]:px-1.5 [&_code]:py-0.5 dark:[&_code]:bg-slate-800"
              />
            </div>
          </div>
        </div>
      )}
      <TutorPanel context={openMatTutorContext} onApplyCode={(nextCode) => setCode(String(nextCode ?? ""))} />
    </div>
  );
}
