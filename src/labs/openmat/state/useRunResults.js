import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { normalizeLine as normalizeOpenMatLine } from "../../../engines/openmat/openmatEngine.js";
import { useLocalStorage } from "../../../hooks/useLocalStorage.js";
import { createBackgroundRunner } from "../backgroundRun.js";

// What the last run produced: output, figure, 3D surface, sliders and workspace variables.
export function useRunResults(layout) {
  const { setWorkspaceTab } = layout;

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
  const [surfaceConfig, setSurfaceConfig] = useState(null);
  const [plotKind, setPlotKind] = useState("2d");
  const [controlSpecs, setControlSpecs] = useState([]);
  const [controlValues, setControlValues] = useLocalStorage("openmat-control-values", {});
  const [controlPlayback, setControlPlayback] = useLocalStorage("openmat-control-playback", {});
  const [normalizedPreview, setNormalizedPreview] = useState("");
  const [workspaceItems, setWorkspaceItems] = useState([]);
  const [selectedVariable, setSelectedVariable] = useState(null);
  const [lastConsoleCommand, setLastConsoleCommand] = useState("");
  const outputRef = useRef(null);
  const controlValuesRef = useRef(controlValues);

  useEffect(() => {
    controlValuesRef.current = controlValues;
  }, [controlValues]);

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
    setPlotKind(result.plot3DRequest ? "3d" : "2d");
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

  return {
    running, setRunning, backgroundRunner, output, setOutput, lastRunReport, setLastRunReport,
    figureJson, setFigureJson, baseFigureJson, setBaseFigureJson, isPlotWindowOpen, setIsPlotWindowOpen,
    surfaceConfig, setSurfaceConfig, plotKind, setPlotKind, controlSpecs, setControlSpecs, controlValues,
    setControlValues, controlPlayback, setControlPlayback, normalizedPreview, workspaceItems,
    setWorkspaceItems, selectedVariable, setSelectedVariable, lastConsoleCommand, setLastConsoleCommand,
    outputRef, controlValuesRef, clearRunState, applyExecutionResult,
  };
}
