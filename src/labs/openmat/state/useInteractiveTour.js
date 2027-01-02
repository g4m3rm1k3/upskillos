import { useCallback, useEffect, useMemo } from "react";
import { useLocalStorage } from "../../../hooks/useLocalStorage.js";
import { OPENMAT_INTERACTIVE_TOURS } from "../data/tours.js";

// The step-by-step tour: which step is open, when it is done, and what it highlights.
export function useInteractiveTour(theme, layout, results, scene) {
  const { C } = theme;
  const { setSimRightTab, simRightTab } = layout;
  const { controlPlayback, controlSpecs, workspaceItems } = results;
  const { activeSimulationId, selectedSimElementId } = scene;

  const [interactiveTour, setInteractiveTour] = useLocalStorage("openmat-interactive-tour", {
    active: false,
    id: "",
    stepIndex: 0,
    lastAction: "",
  });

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

  return {
    interactiveTour, setInteractiveTour, activeSimulationTour, activeInteractiveTour,
    activeInteractiveTourStep, interactiveTourProgressLabel, activeInteractiveTourTarget,
    interactiveTourOverlayPosition, runButtonHighlight, reloadLabHighlight, viewportHighlight,
    selectedControlsHighlight, markInteractiveTourAction, closeInteractiveTour,
  };
}
