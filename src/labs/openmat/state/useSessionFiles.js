import { useCallback, useRef } from "react";
import { guessMain, isDataFile, readPickedFiles, upsertDocuments } from "../projectFiles.js";
import { createOpenMatDocument, normalizeImportedDocuments } from "../session/documents.js";
import { normalizeMatlabPaste } from "../session/matlabPaste.js";
import { downloadTextFile, parseDelimitedRows, tableToMatlabLiteral, valueToCsv } from "../session/tabularFiles.js";

// Files in and out: sessions, scripts, CSV data and project folders.
export function useSessionFiles(scripts, layout, results, scene, studies, session) {
  const {
    activeDocument, activeDocumentId, code, documents, setActiveDocumentId, setCode, setDocuments,
  } = scripts;
  const {
    browserTab, setBrowserTab, setSimLeftTab, setSimRightTab, setWorkspaceMode, setWorkspaceTab,
    simLeftTab, simRightTab, workspaceMode, workspaceTab,
  } = layout;
  const {
    clearRunState, controlValues, selectedVariable, setControlPlayback, setControlValues, setOutput,
  } = results;
  const {
    activeSimulationId, setActiveSimulationId, setSimConstraintStore, setSimGeometryStore,
    simConstraintStore, simGeometryStore,
  } = scene;
  const {
    parameterStudyStore, setParameterStudyStore, setWorkbenchLessonProgress, setWorkbenchPresetStore,
    workbenchLessonProgress, workbenchPresetStore,
  } = studies;
  const { captureRecoverySnapshot } = session;

  const importRef = useRef(null);
  const dataImportRef = useRef(null);
  const folderImportRef = useRef(null);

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

  return {
    importRef, dataImportRef, folderImportRef, exportWorkspace, importWorkspace, exportActiveDocument,
    exportSelectedVariableCsv, applyMatlabClassroomFixes, importScriptOrData, openProjectFolder,
  };
}
