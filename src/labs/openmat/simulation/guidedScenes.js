// The ready-made scene of each simulation, kept in step with the workspace.
import { getWorkspaceItemValue, toFiniteNumber } from "../workspace/values.js";
import { SIM_SCENE_HEIGHT, SIM_SCENE_WIDTH, projectileSceneLayout } from "./sceneGeometry.js";

function createGuidedSource(simulationId) {
  return { kind: "guided", linked: true, simulationId };
}

export function buildGuidedSceneElements(activeSimulation, workspaceItems, C) {
  if (!activeSimulation?.id) return [];
  const source = createGuidedSource(activeSimulation.id);

  if (activeSimulation.id === "pendulum-lab") {
    const L = Math.max(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "L", 1.2), 1.2), 0.2);
    const bobX = toFiniteNumber(getWorkspaceItemValue(workspaceItems, "x", 0), 0);
    const bobY = toFiniteNumber(getWorkspaceItemValue(workspaceItems, "y", -L), -L);
    const scale = 135 / Math.max(L, 1);
    const pivotX = 170;
    const pivotY = 92;
    const viewX = pivotX + bobX * scale;
    const viewY = pivotY + Math.abs(bobY) * scale;
    return [
      { id: "guided-pendulum-anchor", type: "point", role: "anchor", name: "Pivot", x: pivotX, y: pivotY, fill: C.text, source },
      { id: "guided-pendulum-rod", type: "line", role: "rod", name: "Rod", x1: pivotX, y1: pivotY, x2: viewX, y2: viewY, stroke: C.blue, source },
      { id: "guided-pendulum-bob", type: "circle", role: "mass", name: "Bob", cx: viewX, cy: viewY, r: 24, fill: C.blue, source },
    ];
  }

  if (activeSimulation.id === "spring-mass-lab") {
    const x = toFiniteNumber(getWorkspaceItemValue(workspaceItems, "asm_x", getWorkspaceItemValue(workspaceItems, "x", 0)), 0);
    const massX = 290 + x * 72;
    return [
      { id: "guided-spring-wall", type: "rect", role: "anchor", name: "Wall", x: 45, y: 120, width: 18, height: 100, fill: C.border, source },
      { id: "guided-spring-link", type: "line", role: "spring", name: "Spring", x1: 63, y1: 170, x2: massX, y2: 170, stroke: C.teal, source },
      { id: "guided-spring-mass", type: "rect", role: "mass", name: "Mass", x: massX, y: 132, width: 86, height: 76, fill: C.blue, source },
    ];
  }

  if (activeSimulation.id === "projectile-lab") {
    const layout = projectileSceneLayout(workspaceItems, SIM_SCENE_WIDTH, SIM_SCENE_HEIGHT);
    return [
      { id: "guided-projectile-ground", type: "line", role: "anchor", name: "Ground", ...layout.ground, stroke: C.border, source },
      { id: "guided-projectile-axis", type: "line", role: "anchor", name: "Axis", ...layout.axis, stroke: C.border, source },
      { id: "guided-projectile-body", type: "circle", role: "mass", name: "Projectile", cx: layout.markerX, cy: layout.markerY, r: 10, fill: C.blue, source },
    ];
  }

  if (activeSimulation.id === "merchant-lab") {
    const Fc = toFiniteNumber(getWorkspaceItemValue(workspaceItems, "Fc", 180), 180);
    const Ft = toFiniteNumber(getWorkspaceItemValue(workspaceItems, "Ft", 90), 90);
    const R = toFiniteNumber(getWorkspaceItemValue(workspaceItems, "R", Math.hypot(Fc, Ft)), Math.hypot(Fc, Ft));
    const scale = 0.65;
    const originX = 170;
    const originY = 190;
    return [
      { id: "guided-merchant-tool", type: "polygon", role: "body", name: "Tool", points: [90, 90, 158, 90, 122, 152], fill: C.border, stroke: C.blue, source },
      { id: "guided-merchant-chip", type: "polygon", role: "body", name: "Chip", points: [158, 88, 230, 66, 246, 96, 176, 116], fill: C.teal, stroke: C.teal, source },
      { id: "guided-merchant-cut", type: "force", role: "force", name: "Cutting Force", x1: originX, y1: originY, x2: originX + Fc * scale, y2: originY, magnitude: Fc, label: "Fc", stroke: C.red, source },
      { id: "guided-merchant-thrust", type: "force", role: "force", name: "Thrust Force", x1: originX, y1: originY, x2: originX, y2: originY - Ft * scale, magnitude: Ft, label: "Ft", stroke: C.amber, source },
      { id: "guided-merchant-resultant", type: "force", role: "force", name: "Resultant", x1: originX, y1: originY, x2: originX + Fc * scale, y2: originY - Ft * scale, magnitude: R, label: "R", stroke: C.blue, source },
      { id: "guided-merchant-support", type: "support", role: "support", name: "Reference", x: originX, y: originY + 16, size: 24, fill: C.hint, source },
    ];
  }

  if (activeSimulation.id === "beam-lab") {
    const L = Math.max(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "L", 1.6), 1.6), 0.2);
    const F = Math.max(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "F", 320), 320), 0);
    const delta = Math.abs(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "delta", 0.01), 0.01));
    const sigma = Math.abs(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "sigma", 0), 0));
    const beamStartX = 90;
    const beamY = 156;
    const beamEndX = 350;
    const beamEndY = beamY + Math.min(80, Math.max(6, delta * 3200));
    return [
      { id: "guided-beam-wall", type: "rect", role: "anchor", name: "Wall", x: 44, y: 110, width: 26, height: 112, fill: C.border, source },
      { id: "guided-beam-support", type: "support", role: "support", name: "Fixed Support", x: beamStartX, y: beamY, size: 20, fill: C.amber, source },
      { id: "guided-beam-member", type: "line", role: "rod", name: "Beam", x1: beamStartX, y1: beamY, x2: beamEndX, y2: beamEndY, stroke: C.blue, stiffness: 1, source },
      { id: "guided-beam-load", type: "force", role: "force", name: "End Load", x1: beamEndX, y1: beamEndY - 48, x2: beamEndX, y2: beamEndY + 20, magnitude: F, label: "F", stroke: C.red, source },
      { id: "guided-beam-span", type: "dimension", role: "dimension", name: "Span", x1: beamStartX, y1: 252, x2: beamEndX, y2: 252, offset: 16, label: `Span ${L.toFixed(2)} m`, stroke: C.hint, source },
    ];
  }

  if (activeSimulation.id === "chatter-lab") {
    const L = Math.max(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "L", 0.09), 0.09), 0.02);
    const d_mm = Math.max(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "d_mm", 12), 12), 1);
    const delta = Math.abs(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "delta", 0.0002), 0.0002));
    const beamStartX = 96;
    const beamY = 154;
    const beamEndX = 356;
    const beamEndY = beamY + Math.min(44, Math.max(2, delta * 18000));
    const toolRadius = Math.max(8, Math.min(22, d_mm * 0.9));
    return [
      { id: "guided-chatter-holder", type: "rect", role: "anchor", name: "Holder", x: 54, y: 102, width: 36, height: 104, fill: C.border, source },
      { id: "guided-chatter-tool", type: "line", role: "rod", name: "Tool", x1: beamStartX, y1: beamY, x2: beamEndX, y2: beamEndY, stroke: C.blue, stiffness: 1, source },
      { id: "guided-chatter-tip", type: "circle", role: "mass", name: "Tool Tip", cx: beamEndX, cy: beamEndY, r: toolRadius, fill: C.teal, density: 1, source },
      { id: "guided-chatter-stickout", type: "dimension", role: "dimension", name: "Stickout", x1: beamStartX, y1: 252, x2: beamEndX, y2: 252, offset: 14, label: `L ${Number(L).toFixed(3)} m`, stroke: C.hint, source },
    ];
  }

  return [];
}

export function resolveLinkedSimulationElements(elements, activeSimulation, workspaceItems, C) {
  if (!Array.isArray(elements) || !elements.length) return [];
  const guided = buildGuidedSceneElements(activeSimulation, workspaceItems, C);
  if (!guided.length) return elements;
  const guidedById = new Map(guided.map((element) => [element.id, element]));
  return elements.map((element) => {
    if (element?.source?.kind !== "guided" || !element?.source?.linked) {
      return element;
    }
    const nextGuided = guidedById.get(element.id);
    if (!nextGuided) return element;
    return {
      ...nextGuided,
      name: element.name || nextGuided.name,
      role: element.role || nextGuided.role,
      source: element.source,
    };
  });
}

export function getSimulationQuickStart(activeSimulation, hasAnimatedControls) {
  const title = activeSimulation?.title || "this workbench";
  return [
    `Press Run to load ${title}. ${hasAnimatedControls ? "Animated workbenches use Play inside Parameters after the first run." : "Static workbenches use Run plus the sliders in Parameters; there is no Play button."}`,
    "Click a part in the viewport to select it. The Properties rail is where you rename it, change its role, or replace it from ScratchPad.",
    "Pick one attachment point on the selected part, then use Start Mate and click a point on another part to snap them together.",
    "Double-click a part to open a ScratchPad copy for shape editing, then Send to OpenMAT to bring the edited shape back.",
    "Use Reload Lab to restore the default editable scene, and Refresh Model when you want to recalculate without losing your scene edits.",
  ];
}
