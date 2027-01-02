import { useCallback, useEffect } from "react";
import { getSimElementAttachmentPoints, updateElementFromAttachmentDrag } from "../simulation/attachments.js";
import { createMateConstraint } from "../simulation/constraints.js";
import {
  alignSimulationElementToTarget,
  centerSimulationElements,
  convertScratchShapeToSimElement,
  convertSimElementToScratchShape,
  createSimElement,
} from "../simulation/elements.js";
import { buildGuidedSceneElements } from "../simulation/guidedScenes.js";
import { clampValue } from "../workspace/values.js";

// Changing a simulation's scene: adding, moving and joining parts, and trading shapes with the ScratchPad.
export function useSceneEditing(theme, layout, results, scene, tour) {
  const { C } = theme;
  const { setSimLeftTab, setSimRightTab, workspaceMode } = layout;
  const { setOutput, workspaceItems } = results;
  const {
    activeSimulation, activeSimulationId, authoredSimElements, pendingMateSource, selectedAttachment,
    selectedAttachmentId, selectedSimElementId, selectedSimElementPropertySchema, setPendingMateSource,
    setSelectedAttachmentId, setSelectedSimElementId, setSimConstraintStore, updateSimulationElements,
  } = scene;
  const { markInteractiveTourAction } = tour;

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

  return {
    addSimulationElement, updateSelectedSimulationElement, updateSelectedSimulationSliderValue,
    convertSelectedSimulationElement, deleteSelectedSimulationElement, createJointFromAttachment,
    beginMateFromSelectedAttachment, cancelPendingMate, completeMateToAttachment, deleteConstraint,
    openScratchGeometryTool, importScratchGeometry, syncScratchGeometry, loadGuidedScenePrimitives,
    revertSimulationScene, openSelectedElementInScratchPad, dragSimulationAttachment,
  };
}
