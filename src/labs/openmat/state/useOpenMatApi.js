import { useEffect, useRef } from "react";
import { executeScript } from "../../../engines/openmat/openmatEngine.js";
import { SIMULATION_WORKSPACES } from "../data/examples.js";
import { createOpenMatDocument, getNextUntitledName } from "../session/documents.js";
import { listOpenMatExtensions, registerOpenMatExtension, unregisterOpenMatExtension } from "../session/extensions.js";

// window.OpenMAT: the studio for scripts on the page, described in docs/guides/openmat.md.
export function useOpenMatApi(scripts, layout, results, scene, session, files) {
  const {
    activeDocument, activeDocumentId, code, documents, setActiveDocumentId, setCode, setDocuments,
  } = scripts;
  const { openGrapher, workspaceMode } = layout;
  const { output } = results;
  const { activeSimulation, displayFigureJson, displayWorkspaceItems, simulationMap } = scene;
  const { openSimulationWorkspace, recoverySnapshot, restoreRecoverySnapshot } = session;
  const { exportWorkspace } = files;

  const stateRef = useRef({});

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

  return {  };
}
