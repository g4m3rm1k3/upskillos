// Joints between parts, and what they mean for the assembly.
import { getAttachmentPointById } from "./attachments.js";

function makeConstraintId(type = "constraint") {
  return `sim-${type}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createMateConstraint(sourceElementId, sourceAttachmentId, targetElementId, targetAttachmentId) {
  return {
    id: makeConstraintId("mate"),
    type: "mate",
    sourceElementId,
    sourceAttachmentId,
    targetElementId,
    targetAttachmentId,
  };
}

export function describeConstraint(constraint, elements) {
  if (!constraint) return "Constraint";
  const source = elements.find((element) => element.id === constraint.sourceElementId);
  const target = elements.find((element) => element.id === constraint.targetElementId);
  if (constraint.type === "mate") {
    return `${source?.name || "Part"} -> ${target?.name || "Part"} mate`;
  }
  return constraint.type || "Constraint";
}

export function deriveConstraintSemantics(elements, constraints = []) {
  const byId = new Map((elements || []).map((element) => [element.id, element]));
  const semantics = {
    fixed: [],
    springConnections: [],
    massBodies: [],
    drivenInputs: [],
  };

  elements.forEach((element) => {
    if (!element) return;
    if (element.role === "mass" && ["rect", "circle", "polygon"].includes(element.type)) {
      semantics.massBodies.push({ id: element.id, name: element.name || element.id, element });
    }
    if (element.role === "anchor" || element.role === "support" || element.type === "support" || element.type === "point") {
      semantics.fixed.push({ id: element.id, name: element.name || element.id, element });
    }
  });

  constraints.forEach((constraint) => {
    if (!constraint || constraint.type !== "mate") return;
    const source = byId.get(constraint.sourceElementId);
    const target = byId.get(constraint.targetElementId);
    if (!source || !target) return;
    const sourcePoint = getAttachmentPointById(source, constraint.sourceAttachmentId);
    const targetPoint = getAttachmentPointById(target, constraint.targetAttachmentId);
    if (!sourcePoint || !targetPoint) return;

    const sourceFixed = source.role === "anchor" || source.role === "support" || source.type === "support" || source.type === "point";
    const targetFixed = target.role === "anchor" || target.role === "support" || target.type === "support" || target.type === "point";
    const sourceMass = source.role === "mass";
    const targetMass = target.role === "mass";
    const sourceSpring = source.role === "spring" && source.type === "line";
    const targetSpring = target.role === "spring" && target.type === "line";

    if (sourceSpring) {
      semantics.springConnections.push({
        springElementId: source.id,
        springAttachmentId: constraint.sourceAttachmentId,
        counterpartElementId: target.id,
        counterpartAttachmentId: constraint.targetAttachmentId,
        kind: targetFixed ? "fixed" : targetMass ? "mass" : "other",
        springPoint: sourcePoint,
        counterpartPoint: targetPoint,
      });
    }
    if (targetSpring) {
      semantics.springConnections.push({
        springElementId: target.id,
        springAttachmentId: constraint.targetAttachmentId,
        counterpartElementId: source.id,
        counterpartAttachmentId: constraint.sourceAttachmentId,
        kind: sourceFixed ? "fixed" : sourceMass ? "mass" : "other",
        springPoint: targetPoint,
        counterpartPoint: sourcePoint,
      });
    }
  });

  return semantics;
}
