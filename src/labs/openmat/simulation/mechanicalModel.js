// Masses, springs and forces worked out from the parts of a scene.
function sanitizeName(value) {
  return String(value || "item")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "") || "item";
}

export function polygonMetrics(points) {
  if (!Array.isArray(points) || points.length < 6) return { area: 0, centroidX: 0, centroidY: 0 };
  let signedArea = 0;
  let cx = 0;
  let cy = 0;
  const vertexCount = points.length / 2;
  for (let index = 0; index < vertexCount; index += 1) {
    const next = (index + 1) % vertexCount;
    const x0 = Number(points[index * 2]);
    const y0 = Number(points[index * 2 + 1]);
    const x1 = Number(points[next * 2]);
    const y1 = Number(points[next * 2 + 1]);
    const cross = x0 * y1 - x1 * y0;
    signedArea += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }
  const area = Math.abs(signedArea) / 2;
  if (Math.abs(signedArea) < 1e-8) {
    const coords = Array.from({ length: vertexCount }, (_, index) => ({
      x: Number(points[index * 2]),
      y: Number(points[index * 2 + 1]),
    }));
    return {
      area,
      centroidX: coords.reduce((sum, point) => sum + point.x, 0) / Math.max(coords.length, 1),
      centroidY: coords.reduce((sum, point) => sum + point.y, 0) / Math.max(coords.length, 1),
    };
  }
  return {
    area,
    centroidX: cx / (3 * signedArea),
    centroidY: cy / (3 * signedArea),
  };
}

export function deriveMechanicalModel(elements, constraints = []) {
  const entities = [];
  const workspace = [];
  let bodyCount = 0;
  let springCount = 0;
  let supportCount = 0;
  let constraintCount = Array.isArray(constraints) ? constraints.length : 0;
  let totalMass = 0;
  let totalForceMagnitude = 0;

  elements.forEach((element) => {
    if (!element) return;
    if (element.type === "line" && element.role !== "force" && element.role !== "dimension") {
      const length = Math.hypot(Number(element.x2) - Number(element.x1), Number(element.y2) - Number(element.y1));
      const model = {
        id: element.id,
        kind: element.role === "spring" ? "spring" : "member",
        name: element.name,
        length,
        stiffness: Number(element.stiffness ?? 1),
        damping: Number(element.damping ?? 0),
      };
      entities.push(model);
      workspace.push({ name: `${sanitizeName(element.name || element.id)}_length`, value: Number(length.toFixed(3)) });
      if (element.role === "spring") {
        springCount += 1;
        workspace.push({ name: `${sanitizeName(element.name || element.id)}_k`, value: model.stiffness });
      }
      return;
    }
    if (element.type === "rect" || element.type === "circle" || element.type === "polygon") {
      let area = 0;
      let centroidX = 0;
      let centroidY = 0;
      if (element.type === "rect") {
        area = Number(element.width) * Number(element.height);
        centroidX = Number(element.x) + Number(element.width) / 2;
        centroidY = Number(element.y) + Number(element.height) / 2;
      } else if (element.type === "circle") {
        area = Math.PI * Number(element.r) * Number(element.r);
        centroidX = Number(element.cx);
        centroidY = Number(element.cy);
      } else {
        const polygon = polygonMetrics(element.points);
        area = polygon.area;
        centroidX = polygon.centroidX;
        centroidY = polygon.centroidY;
      }
      const density = Number(element.density ?? 1);
      const mass = area * density;
      totalMass += mass;
      bodyCount += 1;
      entities.push({
        id: element.id,
        kind: element.role === "mass" ? "mass" : "body",
        name: element.name,
        area,
        density,
        mass,
        centroidX,
        centroidY,
      });
      const safeName = sanitizeName(element.name || element.id);
      workspace.push({ name: `${safeName}_area`, value: Number(area.toFixed(3)) });
      workspace.push({ name: `${safeName}_mass`, value: Number(mass.toFixed(3)) });
      return;
    }
    if (element.type === "point" || element.type === "support") {
      supportCount += 1;
      entities.push({
        id: element.id,
        kind: element.type === "support" ? "support" : "anchor",
        name: element.name,
        x: Number(element.x),
        y: Number(element.y),
      });
      return;
    }
    if (element.type === "force") {
      const magnitude = Number(element.magnitude) || Math.hypot(Number(element.x2) - Number(element.x1), Number(element.y2) - Number(element.y1));
      totalForceMagnitude += magnitude;
      entities.push({
        id: element.id,
        kind: "force",
        name: element.name,
        magnitude,
        fx: Number(element.x2) - Number(element.x1),
        fy: Number(element.y2) - Number(element.y1),
      });
      workspace.push({ name: `${sanitizeName(element.name || element.id)}_force`, value: Number(magnitude.toFixed(3)) });
    }
  });

  return {
    entities,
    summary: {
      bodyCount,
      springCount,
      supportCount,
      constraintCount,
      totalMass: Number(totalMass.toFixed(3)),
      totalForceMagnitude: Number(totalForceMagnitude.toFixed(3)),
    },
    workspace,
  };
}
