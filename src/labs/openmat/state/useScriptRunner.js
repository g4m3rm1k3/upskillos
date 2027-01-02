import { useCallback, useEffect, useRef, useState } from "react";
import { executeScript } from "../../../engines/openmat/openmatEngine.js";
import { useLocalStorage } from "../../../hooks/useLocalStorage.js";
import { isDataFile, projectFilesFor, upsertDocuments } from "../projectFiles.js";
import { createOpenMatDocument } from "../session/documents.js";
import { listOpenMatExtensions } from "../session/extensions.js";
import { detectMatlabCompatibilityWarnings, withStoppedNote } from "../session/matlabPaste.js";

// Running the active script and console commands, in the background where possible.
export function useScriptRunner(scripts, layout, results, scene, tour) {
  const { activeDocument, activeDocumentId, code, documents, setCode, setDocuments } = scripts;
  const { setWorkspaceTab } = layout;
  const {
    applyExecutionResult, backgroundRunner, controlSpecs, controlValues, lastConsoleCommand, outputRef,
    setBaseFigureJson, setControlPlayback, setControlSpecs, setControlValues, setFigureJson,
    setIsPlotWindowOpen, setLastConsoleCommand, setLastRunReport, setOutput, setPlotKind, setRunning,
    setSelectedVariable, setSurfaceConfig, setWorkspaceItems, surfaceConfig, workspaceItems,
  } = results;
  const { displayFigureJson } = scene;
  const { markInteractiveTourAction } = tour;

  const [commandHistory, setCommandHistory] = useLocalStorage("openmat-command-history", []);
  const [commandInput, setCommandInput] = useState("");
  const [commandHistoryIndex, setCommandHistoryIndex] = useState(-1);
  const consoleInputRef = useRef(null);
  const pendingAutoRunDocumentIdRef = useRef(null);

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

  return {
    commandHistory, commandInput, setCommandInput, commandHistoryIndex, setCommandHistoryIndex,
    consoleInputRef, pendingAutoRunDocumentIdRef, runCode, runConsoleCommand,
    insertLastCommandIntoScript,
  };
}
