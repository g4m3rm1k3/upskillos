// An assembly of parts and joints treated as a spring-mass system.
import { getWorkspaceItemValue, toFiniteNumber } from "../workspace/values.js";
import { getAttachmentPointById, getSimElementAttachmentPoints } from "./attachments.js";
import { deriveConstraintSemantics } from "./constraints.js";
import { translateSimElement } from "./elements.js";
import { polygonMetrics } from "./mechanicalModel.js";

export function deriveConstraintDrivenSpringMassModel(elements, constraints = [], workspaceItems = []) {
  const semantics = deriveConstraintSemantics(elements, constraints);
  const springs = elements.filter((element) => element?.role === "spring" && element?.type === "line");
  const masses = elements.filter((element) => element?.role === "mass" && ["rect", "circle", "polygon"].includes(element?.type));
  const fixedElements = elements.filter((element) => element && (element.role === "anchor" || element.role === "support" || element.type === "support" || element.type === "point"));

  const t = Math.max(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "t", 0), 0), 0);
  const amplitude = Math.abs(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "A", 0.35), 0.35));
  const fallbackSpring = springs[0] || null;
  const fallbackMass = masses[0] || null;
  const fallbackFixed = fixedElements[0] || null;

  let activeSpring = null;
  let activeMass = null;
  let fixedEndpoint = null;
  let springMassAttachment = null;

  springs.some((spring) => {
    const links = semantics.springConnections.filter((connection) => connection.springElementId === spring.id);
    const fixedLink = links.find((connection) => connection.kind === "fixed");
    const massLink = links.find((connection) => connection.kind === "mass");
    if (!fixedLink || !massLink) return false;
    activeSpring = spring;
    activeMass = elements.find((element) => element.id === massLink.counterpartElementId) || null;
    fixedEndpoint = fixedLink.counterpartPoint;
    springMassAttachment = {
      springAttachmentId: massLink.springAttachmentId,
      massAttachmentId: massLink.counterpartAttachmentId,
      massPoint: massLink.counterpartPoint,
    };
    return true;
  });

  if (!activeSpring || !activeMass || !fixedEndpoint || !springMassAttachment?.massPoint) {
    if (!fallbackSpring || !fallbackMass || !fallbackFixed) {
      return { active: false, semantics };
    }
    activeSpring = fallbackSpring;
    activeMass = fallbackMass;
    fixedEndpoint = getSimElementAttachmentPoints(fallbackFixed)[0] || null;
    springMassAttachment = {
      springAttachmentId: `${fallbackSpring.id}-end`,
      massAttachmentId: `${fallbackMass.id}-center`,
      massPoint: getAttachmentPointById(fallbackMass, `${fallbackMass.id}-center`) || getSimElementAttachmentPoints(fallbackMass)[0] || null,
    };
  }

  if (!fixedEndpoint || !springMassAttachment?.massPoint) {
    return { active: false, semantics };
  }

  const springLength = Math.hypot(Number(activeSpring.x2) - Number(activeSpring.x1), Number(activeSpring.y2) - Number(activeSpring.y1));
  const derivedMass = (() => {
    if (activeMass.type === "rect") return (Number(activeMass.width) * Number(activeMass.height) * Number(activeMass.density ?? 1)) / 9000;
    if (activeMass.type === "circle") return (Math.PI * Number(activeMass.r) * Number(activeMass.r) * Number(activeMass.density ?? 1)) / 9000;
    if (activeMass.type === "polygon") return (polygonMetrics(activeMass.points).area * Number(activeMass.density ?? 1)) / 9000;
    return 1;
  })();

  const k = Math.max(toFiniteNumber(activeSpring.stiffness, getWorkspaceItemValue(workspaceItems, "k", 3.2)), 0.05);
  const m = Math.max(toFiniteNumber(activeMass.massValue, getWorkspaceItemValue(workspaceItems, "m", derivedMass)), 0.05);
  const c = Math.max(toFiniteNumber(activeSpring.damping, getWorkspaceItemValue(workspaceItems, "c", 0.35)), 0);
  const alpha = c / (2 * m);
  const omegaN = Math.sqrt(Math.max(k / m, 1e-6));
  const omegaD = Math.sqrt(Math.max(omegaN * omegaN - alpha * alpha, 1e-6));
  const dampingRatio = Math.min(alpha / Math.max(omegaN, 1e-6), 5);
  const displacement = amplitude * Math.exp(-alpha * t) * Math.cos(omegaD * t);
  const startT = Math.max(0, t - 10);
  const tt = Array.from({ length: 220 }, (_, index) => startT + ((t - startT) * index) / 219);
  const xx = tt.map((time) => amplitude * Math.exp(-alpha * time) * Math.cos(omegaD * time));
  const unitDx = Number(springMassAttachment.massPoint.x) - Number(fixedEndpoint.x);
  const unitDy = Number(springMassAttachment.massPoint.y) - Number(fixedEndpoint.y);
  const axisLength = Math.hypot(unitDx, unitDy) || 1;
  const axis = { x: unitDx / axisLength, y: unitDy / axisLength };
  const viewportScale = 92 / Math.max(amplitude, 0.35);
  const offset = {
    dx: axis.x * displacement * viewportScale,
    dy: axis.y * displacement * viewportScale,
  };

  return {
    active: true,
    semantics,
    springElementId: activeSpring.id,
    massElementId: activeMass.id,
    displacement,
    omegaN,
    omegaD,
    dampingRatio,
    springLength,
    k,
    m,
    c,
    t,
    tt,
    xx,
    offset,
    massAttachmentId: springMassAttachment.massAttachmentId,
    springAttachmentId: springMassAttachment.springAttachmentId,
  };
}

export function applyConstraintDrivenSpringMassPose(elements, model) {
  if (!model?.active || !Array.isArray(elements) || !elements.length) return elements;
  return elements.map((element) => {
    if (element.id === model.massElementId) {
      return translateSimElement(element, model.offset.dx, model.offset.dy);
    }
    if (element.id === model.springElementId && element.type === "line") {
      const movedMass = elements.find((entry) => entry.id === model.massElementId);
      const massPoint = movedMass ? getAttachmentPointById(movedMass, model.massAttachmentId) : null;
      const movedPoint = massPoint ? { x: massPoint.x + model.offset.dx, y: massPoint.y + model.offset.dy } : null;
      if (!movedPoint) return element;
      const suffix = model.springAttachmentId.replace(`${element.id}-`, "");
      if (suffix === "start") return { ...element, x1: movedPoint.x, y1: movedPoint.y };
      if (suffix === "end") return { ...element, x2: movedPoint.x, y2: movedPoint.y };
    }
    return element;
  });
}
