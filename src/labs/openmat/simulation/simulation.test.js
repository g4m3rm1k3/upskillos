import { describe, expect, it } from "vitest";
import { getSimElementAttachmentPoints } from "./attachments.js";
import { createMateConstraint, deriveConstraintSemantics, describeConstraint } from "./constraints.js";
import { centerSimulationElements, createSimElement, translateSimElement } from "./elements.js";
import { deriveMechanicalModel, polygonMetrics } from "./mechanicalModel.js";
import { deriveConstraintDrivenSpringMassModel } from "./springMassAssembly.js";

const wall = { id: "wall", name: "Wall", type: "point", role: "anchor", x: 0, y: 0 };
const spring = { id: "spring", name: "Spring", type: "line", role: "spring", x1: 0, y1: 0, x2: 100, y2: 0 };
const block = { id: "block", name: "Block", type: "rect", role: "mass", x: 100, y: -20, width: 40, height: 40 };
const points = element => getSimElementAttachmentPoints(element).map(point => point.id);
// wall - spring - block
const mates = [
  createMateConstraint("spring", points(spring)[0], "wall", points(wall)[0]),
  createMateConstraint("spring", points(spring)[1], "block", points(block)[0]),
];

describe("parts of a scene", () => {
  it("moves a part without changing its size", () => {
    expect(translateSimElement(block, 10, 5)).toMatchObject({ x: 110, y: -15, width: 40, height: 40 });
  });

  it("centres a part in the scene", () => {
    expect(centerSimulationElements([block], 200, 100)[0]).toMatchObject({ x: 80, y: 30 });
  });

  it("gives each new part an id of its own", () => {
    expect(createSimElement("rect").id).not.toBe(createSimElement("rect").id);
  });

  it("finds the area and centre of a polygon", () => {
    expect(polygonMetrics([0, 0, 4, 0, 4, 2, 0, 2])).toEqual({ area: 8, centroidX: 2, centroidY: 1 });
  });
});

describe("joining parts", () => {
  it("reads a spring joined to a wall and to a mass", () => {
    const { springConnections, massBodies, fixed } = deriveConstraintSemantics([wall, spring, block], mates);
    expect(springConnections.map(c => c.kind)).toEqual(["fixed", "mass"]);
    expect(massBodies.map(b => b.id)).toEqual(["block"]);
    expect(fixed.map(f => f.id)).toEqual(["wall"]);
  });

  it("names both parts of a joint", () => {
    expect(describeConstraint(mates[0], [wall, spring, block])).toBe("Spring -> Wall mate");
  });

  it("counts bodies, springs and joints", () => {
    expect(deriveMechanicalModel([wall, spring, block], mates).summary).toMatchObject({ bodyCount: 1, springCount: 1 });
  });

  it("needs a wall, a spring and a mass before it is a spring-mass system", () => {
    expect(deriveConstraintDrivenSpringMassModel([wall, spring], []).active).toBe(false);
    const model = deriveConstraintDrivenSpringMassModel([wall, spring, block], mates);
    expect(model.active).toBe(true);
    expect(model.omegaN).toBeCloseTo(Math.sqrt(model.k / model.m));
  });
});
