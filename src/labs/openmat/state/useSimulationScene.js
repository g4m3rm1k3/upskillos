import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocalStorage } from "../../../hooks/useLocalStorage.js";
import { getWorkbenchEnrichment } from "../data/enrichments.js";
import { SIMULATION_WORKSPACES } from "../data/examples.js";
import { augmentSpringMassFigure, extractFigureMeta } from "../figures/figureJson.js";
import { getSimElementAttachmentPoints } from "../simulation/attachments.js";
import { getSimulationPropertySchema, getSimulationPropertyValue, getSimulationRoleMeta } from "../simulation/elementProperties.js";
import { simulationElementsEqual } from "../simulation/elements.js";
import { buildGuidedSceneElements, resolveLinkedSimulationElements } from "../simulation/guidedScenes.js";
import { deriveMechanicalModel } from "../simulation/mechanicalModel.js";
import { applyConstraintDrivenSpringMassPose, deriveConstraintDrivenSpringMassModel } from "../simulation/springMassAssembly.js";
import { makeWorkspaceItem } from "../workspace/values.js";

// The open simulation: its parts, its joints, and the mechanical model worked out from them.
export function useSimulationScene(theme, layout, results) {
  const { C } = theme;
  const { workspaceMode } = layout;
  const { figureJson, setSelectedVariable, workspaceItems } = results;

  const [activeSimulationId, setActiveSimulationId] = useLocalStorage("openmat-active-simulation", "pendulum-lab");
  const [simGeometryStore, setSimGeometryStore] = useLocalStorage("openmat-sim-geometry-store", {});
  const [simConstraintStore, setSimConstraintStore] = useLocalStorage("openmat-sim-constraint-store", {});
  const [selectedSimElementId, setSelectedSimElementId] = useState("");
  const [selectedAttachmentId, setSelectedAttachmentId] = useState("");
  const [pendingMateSource, setPendingMateSource] = useState(null);

  const simulationMap = useMemo(
    () => Object.fromEntries(SIMULATION_WORKSPACES.map((workspace) => [workspace.id, workspace])),
    [],
  );

  const activeSimulation = simulationMap[activeSimulationId] || SIMULATION_WORKSPACES[0];

  const activeWorkbenchEnrichment = useMemo(
    () => getWorkbenchEnrichment(activeSimulationId),
    [activeSimulationId],
  );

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

  const displayFigureJson = useMemo(
    () => activeSimulationId === "spring-mass-lab" ? augmentSpringMassFigure(figureJson, customSpringMassModel, C) : figureJson,
    [C, activeSimulationId, customSpringMassModel, figureJson],
  );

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

  const hasWorkspaceContext = displayWorkspaceItems.length > 0;
  const figureMeta = useMemo(() => extractFigureMeta(displayFigureJson), [displayFigureJson]);

  return {
    activeSimulationId, setActiveSimulationId, simGeometryStore, setSimGeometryStore, simConstraintStore,
    setSimConstraintStore, selectedSimElementId, setSelectedSimElementId, selectedAttachmentId,
    setSelectedAttachmentId, pendingMateSource, setPendingMateSource, simulationMap, activeSimulation,
    activeWorkbenchEnrichment, authoredSimElements, activeConstraints, liveSimElements,
    displayedSimElements, displayWorkspaceItems, selectedSimElement, selectedSimElementPropertySchema,
    selectedSimElementSliderControls, selectedAttachment, derivedMechanicalModel, displayFigureJson,
    updateSimulationElements, simulationMetricCards, hasWorkspaceContext, figureMeta,
  };
}
