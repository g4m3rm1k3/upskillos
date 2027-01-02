import { useCallback, useMemo } from "react";
import { useLocalStorage } from "../../../hooks/useLocalStorage.js";
import { DEFAULT_CODE, EXAMPLES } from "../data/examples.js";
import { OPENMAT_INTERACTIVE_TOURS } from "../data/tours.js";
import { buildRecoverySnapshot, createOpenMatDocument, getNextUntitledName, normalizeImportedDocuments } from "../session/documents.js";

// Opening, closing and resetting scripts, examples and simulations, with a snapshot to restore from.
export function useSessionActions(scripts, layout, results, scene, tour, runner, studies) {
  const { activeDocument, activeDocumentId, documents, setActiveDocumentId, setDocuments } = scripts;
  const {
    browserTab, setBrowserTab, setExampleLibraryOpen, setHelpOpen, setSimRightTab, setWorkspaceMode,
    setWorkspaceTab, workspaceTab,
  } = layout;
  const { clearRunState, controlValues, setControlValues } = results;
  const { displayWorkspaceItems, setActiveSimulationId, simulationMap } = scene;
  const { setInteractiveTour } = tour;
  const { commandHistory, pendingAutoRunDocumentIdRef } = runner;
  const { setWorkbenchLessonProgress } = studies;

  const [recoverySnapshot, setRecoverySnapshot] = useLocalStorage("openmat-recovery-snapshot", null);

  const exampleMap = useMemo(
    () => Object.fromEntries(EXAMPLES.map((example) => [example.id, example])),
    [],
  );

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

  const sessionSummary = [
    `${documents.length} script tab${documents.length === 1 ? "" : "s"}`,
    `${displayWorkspaceItems.length} workspace variable${displayWorkspaceItems.length === 1 ? "" : "s"}`,
    `${commandHistory.length} console command${commandHistory.length === 1 ? "" : "s"} saved`,
  ];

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

  return {
    recoverySnapshot, exampleMap, captureRecoverySnapshot, sessionSummary, restoreRecoverySnapshot,
    resetWorkspace, loadExampleFromLibrary, handleTutorialAction, openSimulationWorkspace,
    startInteractiveTour, createNewDocument, renameActiveDocument, switchDocument, closeDocument,
  };
}
