// The parts of a scene: making, converting, moving and comparing them.
import { SIM_SCENE_HEIGHT, SIM_SCENE_WIDTH } from "./sceneGeometry.js";

export function createSimElement(type) {
  const id = `sim-${type}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  if (type === "line") {
    return {
      id,
      type: "line",
      role: "rod",
      name: "Rod",
      x1: 120,
      y1: 92,
      x2: 300,
      y2: 156,
      stroke: "#63b8ff",
      density: 1,
    };
  }
  if (type === "rect") {
    return {
      id,
      type: "rect",
      role: "mass",
      name: "Mass",
      x: 190,
      y: 132,
      width: 84,
      height: 56,
      fill: "#63b8ff",
      density: 1,
    };
  }
  if (type === "circle") {
    return {
      id,
      type: "circle",
      role: "mass",
      name: "Body",
      cx: 240,
      cy: 152,
      r: 28,
      fill: "#31d0c4",
      density: 1,
    };
  }
  if (type === "force") {
    return {
      id,
      type: "force",
      role: "force",
      name: "Force",
      x1: 180,
      y1: 140,
      x2: 300,
      y2: 96,
      stroke: "#ff8b8b",
      magnitude: 120,
      label: "F",
    };
  }
  if (type === "support") {
    return {
      id,
      type: "support",
      role: "support",
      name: "Support",
      x: 220,
      y: 210,
      size: 28,
      fill: "#f0b44c",
    };
  }
  if (type === "moment") {
    return {
      id,
      type: "moment",
      role: "moment",
      name: "Moment",
      x: 240,
      y: 140,
      radius: 34,
      magnitude: 45,
      label: "M",
      stroke: "#b89cff",
    };
  }
  if (type === "dimension") {
    return {
      id,
      type: "dimension",
      role: "dimension",
      name: "Dimension",
      x1: 120,
      y1: 250,
      x2: 320,
      y2: 250,
      offset: 18,
      label: "L",
      stroke: "#90a4c2",
    };
  }
  return {
    id,
    type: "point",
    role: "anchor",
    name: "Joint",
      x: 240,
      y: 152,
      fill: "#f0b44c",
    };
}

export function convertScratchShapeToSimElement(shape, existing = null) {
  if (!shape?.type || !Array.isArray(shape.points)) return null;
  const id = existing?.id || `sim-import-${shape.id ?? Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const source = {
    kind: "scratch",
    shapeId: shape.id,
    linked: true,
  };

  if (shape.type === "segment") {
    const [x1, y1, x2, y2] = shape.points.map(Number);
    return {
      ...existing,
      id,
      type: "line",
      role: existing?.role || "rod",
      name: existing?.name || "Imported Segment",
      x1,
      y1,
      x2,
      y2,
      stroke: shape.color || existing?.stroke || "#63b8ff",
      density: existing?.density ?? 1,
      source,
    };
  }

  if (shape.type === "rect") {
    const [x1, y1, x2, y2] = shape.points.map(Number);
    return {
      ...existing,
      id,
      type: "rect",
      role: existing?.role || "mass",
      name: existing?.name || "Imported Rectangle",
      x: Math.min(x1, x2),
      y: Math.min(y1, y2),
      width: Math.abs(x2 - x1),
      height: Math.abs(y2 - y1),
      fill: shape.color || existing?.fill || "#63b8ff",
      density: existing?.density ?? 1,
      source,
    };
  }

  if (shape.type === "circle") {
    const [cx, cy, rx, ry] = shape.points.map(Number);
    return {
      ...existing,
      id,
      type: "circle",
      role: existing?.role || "mass",
      name: existing?.name || "Imported Circle",
      cx,
      cy,
      r: Math.hypot(rx - cx, ry - cy),
      fill: shape.color || existing?.fill || "#31d0c4",
      density: existing?.density ?? 1,
      source,
    };
  }

  if (shape.type === "triangle" || shape.type === "polygon") {
    return {
      ...existing,
      id,
      type: "polygon",
      role: existing?.role || "body",
      name: existing?.name || (shape.type === "triangle" ? "Imported Triangle" : "Imported Polygon"),
      points: shape.points.map(Number),
      fill: shape.color || existing?.fill || "#31d0c4",
      stroke: shape.color || existing?.stroke || "#31d0c4",
      density: existing?.density ?? 1,
      source,
    };
  }

  return null;
}

export function convertSimElementToScratchShape(element) {
  if (!element) return null;
  const id = `oc-openmat-${element.id}-${Date.now()}`;
  const color = element.stroke || element.fill || "#63b8ff";
  const sw = element.role === "rod" ? 5 : 3;

  if (element.type === "line") {
    return {
      id,
      type: "segment",
      points: [Number(element.x1), Number(element.y1), Number(element.x2), Number(element.y2)],
      color,
      sw,
      sourceOpenMatElementId: element.id,
    };
  }
  if (element.type === "rect") {
    return {
      id,
      type: "rect",
      points: [
        Number(element.x),
        Number(element.y),
        Number(element.x) + Number(element.width),
        Number(element.y) + Number(element.height),
      ],
      color,
      sw,
      sourceOpenMatElementId: element.id,
    };
  }
  if (element.type === "circle") {
    return {
      id,
      type: "circle",
      points: [
        Number(element.cx),
        Number(element.cy),
        Number(element.cx) + Number(element.r),
        Number(element.cy),
      ],
      color,
      sw,
      sourceOpenMatElementId: element.id,
    };
  }
  if (element.type === "polygon") {
    const points = Array.isArray(element.points) ? element.points.map(Number) : [];
    const type = points.length === 6 ? "triangle" : "polygon";
    return {
      id,
      type,
      points,
      color,
      sw,
      sourceOpenMatElementId: element.id,
    };
  }
  if (element.type === "point") {
    return {
      id,
      type: "circle",
      points: [Number(element.x), Number(element.y), Number(element.x) + 10, Number(element.y)],
      color,
      sw,
      sourceOpenMatElementId: element.id,
    };
  }
  return null;
}

function getElementBounds(element) {
  if (!element) return null;
  if (element.type === "line" || element.type === "force" || element.type === "dimension") {
    return {
      minX: Math.min(Number(element.x1), Number(element.x2)),
      maxX: Math.max(Number(element.x1), Number(element.x2)),
      minY: Math.min(Number(element.y1), Number(element.y2)),
      maxY: Math.max(Number(element.y1), Number(element.y2)),
    };
  }
  if (element.type === "rect") {
    return {
      minX: Number(element.x),
      maxX: Number(element.x) + Number(element.width),
      minY: Number(element.y),
      maxY: Number(element.y) + Number(element.height),
    };
  }
  if (element.type === "circle") {
    return {
      minX: Number(element.cx) - Number(element.r),
      maxX: Number(element.cx) + Number(element.r),
      minY: Number(element.cy) - Number(element.r),
      maxY: Number(element.cy) + Number(element.r),
    };
  }
  if (element.type === "point" || element.type === "support" || element.type === "moment") {
    const size = Number(element.size || element.radius || 8);
    return {
      minX: Number(element.x) - size,
      maxX: Number(element.x) + size,
      minY: Number(element.y) - size,
      maxY: Number(element.y) + size,
    };
  }
  if (element.type === "polygon") {
    const xs = [];
    const ys = [];
    for (let index = 0; index < element.points.length; index += 2) {
      xs.push(Number(element.points[index]));
      ys.push(Number(element.points[index + 1]));
    }
    return {
      minX: Math.min(...xs),
      maxX: Math.max(...xs),
      minY: Math.min(...ys),
      maxY: Math.max(...ys),
    };
  }
  return null;
}

export function translateSimElement(element, dx, dy) {
  if (!element) return element;
  if (element.type === "line" || element.type === "force" || element.type === "dimension") {
    return { ...element, x1: Number(element.x1) + dx, y1: Number(element.y1) + dy, x2: Number(element.x2) + dx, y2: Number(element.y2) + dy };
  }
  if (element.type === "rect") return { ...element, x: Number(element.x) + dx, y: Number(element.y) + dy };
  if (element.type === "circle") return { ...element, cx: Number(element.cx) + dx, cy: Number(element.cy) + dy };
  if (element.type === "polygon") {
    return {
      ...element,
      points: element.points.map((value, index) => Number(value) + (index % 2 === 0 ? dx : dy)),
    };
  }
  return { ...element, x: Number(element.x) + dx, y: Number(element.y) + dy };
}

export function centerSimulationElements(elements, width = SIM_SCENE_WIDTH, height = SIM_SCENE_HEIGHT) {
  if (!Array.isArray(elements) || !elements.length) return [];
  const bounds = elements.map(getElementBounds).filter(Boolean);
  if (!bounds.length) return elements;
  const minX = Math.min(...bounds.map((bound) => bound.minX));
  const maxX = Math.max(...bounds.map((bound) => bound.maxX));
  const minY = Math.min(...bounds.map((bound) => bound.minY));
  const maxY = Math.max(...bounds.map((bound) => bound.maxY));
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  const dx = width / 2 - centerX;
  const dy = height / 2 - centerY;
  return elements.map((element) => translateSimElement(element, dx, dy));
}

export function alignSimulationElementToTarget(element, target) {
  const sourceBounds = getElementBounds(element);
  const targetBounds = getElementBounds(target);
  if (!sourceBounds || !targetBounds) return element;
  const sourceCenterX = (sourceBounds.minX + sourceBounds.maxX) / 2;
  const sourceCenterY = (sourceBounds.minY + sourceBounds.maxY) / 2;
  const targetCenterX = (targetBounds.minX + targetBounds.maxX) / 2;
  const targetCenterY = (targetBounds.minY + targetBounds.maxY) / 2;
  return translateSimElement(element, targetCenterX - sourceCenterX, targetCenterY - sourceCenterY);
}

export function simulationElementsEqual(a, b) {
  if (a === b) return true;
  if (!a || !b) return false;
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  if (aKeys.length !== bKeys.length) return false;
  for (const key of aKeys) {
    const av = a[key];
    const bv = b[key];
    if (Array.isArray(av) || Array.isArray(bv)) {
      if (JSON.stringify(av) !== JSON.stringify(bv)) return false;
      continue;
    }
    if (av && typeof av === "object" || bv && typeof bv === "object") {
      if (JSON.stringify(av) !== JSON.stringify(bv)) return false;
      continue;
    }
    if (av !== bv) return false;
  }
  return true;
}
