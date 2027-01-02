// The fields the Properties panel shows for each type and role of part.
export function getSimulationRoleMeta(role) {
  if (role === "anchor") return { label: "Fixed", description: "Locked support or wall" };
  if (role === "spring") return { label: "Spring", description: "Flexible connector" };
  if (role === "mass") return { label: "Mass", description: "Body with area and mass" };
  if (role === "support") return { label: "Support", description: "Support symbol / reaction point" };
  if (role === "force") return { label: "Force", description: "Applied load" };
  if (role === "dimension") return { label: "Dimension", description: "Measurement marker" };
  if (role === "body") return { label: "Body", description: "General geometry body" };
  return { label: "Member", description: "Structural member / rod" };
}

const SIMULATION_TYPE_PROPERTY_SCHEMAS = {
  line: [
    { field: "x1", label: "x1", type: "number", min: -600, max: 1200, step: 1, unit: "scene px" },
    { field: "y1", label: "y1", type: "number", min: -600, max: 1200, step: 1, unit: "scene px" },
    { field: "x2", label: "x2", type: "number", min: -600, max: 1200, step: 1, unit: "scene px" },
    { field: "y2", label: "y2", type: "number", min: -600, max: 1200, step: 1, unit: "scene px" },
  ],
  rect: [
    { field: "x", label: "x", type: "number", min: -600, max: 1200, step: 1, unit: "scene px" },
    { field: "y", label: "y", type: "number", min: -600, max: 1200, step: 1, unit: "scene px" },
    { field: "width", label: "width", type: "number", min: 4, max: 800, step: 1, slider: true, unit: "scene px" },
    { field: "height", label: "height", type: "number", min: 4, max: 800, step: 1, slider: true, unit: "scene px" },
  ],
  circle: [
    { field: "cx", label: "cx", type: "number", min: -600, max: 1200, step: 1, unit: "scene px" },
    { field: "cy", label: "cy", type: "number", min: -600, max: 1200, step: 1, unit: "scene px" },
    { field: "r", label: "radius", type: "number", min: 2, max: 240, step: 1, slider: true, unit: "scene px" },
  ],
  point: [
    { field: "x", label: "x", type: "number", min: -600, max: 1200, step: 1, unit: "scene px" },
    { field: "y", label: "y", type: "number", min: -600, max: 1200, step: 1, unit: "scene px" },
  ],
  force: [
    { field: "x1", label: "x1", type: "number", min: -600, max: 1200, step: 1 },
    { field: "y1", label: "y1", type: "number", min: -600, max: 1200, step: 1 },
    { field: "x2", label: "x2", type: "number", min: -600, max: 1200, step: 1 },
    { field: "y2", label: "y2", type: "number", min: -600, max: 1200, step: 1 },
    { field: "magnitude", label: "magnitude", type: "number", min: -5000, max: 5000, step: 1, slider: true, unit: "N" },
    { field: "label", label: "label", type: "text" },
  ],
  dimension: [
    { field: "x1", label: "x1", type: "number", min: -600, max: 1200, step: 1 },
    { field: "y1", label: "y1", type: "number", min: -600, max: 1200, step: 1 },
    { field: "x2", label: "x2", type: "number", min: -600, max: 1200, step: 1 },
    { field: "y2", label: "y2", type: "number", min: -600, max: 1200, step: 1 },
    { field: "offset", label: "offset", type: "number", min: -200, max: 200, step: 1, slider: true, unit: "scene px" },
    { field: "label", label: "label", type: "text" },
  ],
  support: [
    { field: "x", label: "x", type: "number", min: -600, max: 1200, step: 1 },
    { field: "y", label: "y", type: "number", min: -600, max: 1200, step: 1 },
    { field: "size", label: "size", type: "number", min: 8, max: 240, step: 1, slider: true, unit: "scene px" },
  ],
  moment: [
    { field: "x", label: "x", type: "number", min: -600, max: 1200, step: 1 },
    { field: "y", label: "y", type: "number", min: -600, max: 1200, step: 1 },
    { field: "radius", label: "radius", type: "number", min: 8, max: 240, step: 1, slider: true, unit: "scene px" },
    { field: "magnitude", label: "magnitude", type: "number", min: -5000, max: 5000, step: 1, slider: true, unit: "N*m" },
  ],
};

const SIMULATION_ROLE_PROPERTY_SCHEMAS = {
  anchor: [
    { field: "stiffness", label: "support stiffness", type: "number", min: 0, max: 50000, step: 10, slider: true, unit: "N/m" },
    { field: "damping", label: "support damping", type: "number", min: 0, max: 2000, step: 1, slider: true, unit: "N*s/m" },
  ],
  rod: [
    { field: "density", label: "density", type: "number", min: 0, max: 20000, step: 10, slider: true, unit: "kg/m^3" },
    { field: "stiffness", label: "axial stiffness", type: "number", min: 0, max: 50000, step: 10, slider: true, unit: "N/m" },
    { field: "damping", label: "damping", type: "number", min: 0, max: 2000, step: 1, slider: true, unit: "N*s/m" },
    { field: "youngsModulus", label: "Young's modulus", type: "number", min: 0, max: 400000000000, step: 1000000000, unit: "Pa" },
    { field: "area", label: "area", type: "number", min: 0, max: 10000, step: 1, unit: "m^2" },
  ],
  spring: [
    { field: "stiffness", label: "spring constant", type: "number", min: 0, max: 50000, step: 10, slider: true, unit: "N/m" },
    { field: "damping", label: "damping", type: "number", min: 0, max: 5000, step: 1, slider: true, unit: "N*s/m" },
    { field: "restLength", label: "rest length", type: "number", min: 0, max: 800, step: 1, slider: true, unit: "scene px" },
  ],
  mass: [
    { field: "density", label: "density", type: "number", min: 0, max: 20000, step: 10, slider: true, unit: "kg/m^3" },
    { field: "massValue", label: "mass", type: "number", min: 0, max: 10000, step: 0.1, slider: true, unit: "kg" },
    { field: "damping", label: "damping", type: "number", min: 0, max: 2000, step: 1, slider: true, unit: "N*s/m" },
    { field: "centerOfMassOffset", label: "center of mass offset", type: "number", min: -200, max: 200, step: 1, unit: "scene px" },
  ],
  support: [
    { field: "size", label: "support size", type: "number", min: 8, max: 240, step: 1, slider: true, unit: "scene px" },
    { field: "stiffness", label: "reaction stiffness", type: "number", min: 0, max: 50000, step: 10, slider: true, unit: "N/m" },
  ],
  force: [
    { field: "magnitude", label: "load magnitude", type: "number", min: -5000, max: 5000, step: 1, slider: true, unit: "N" },
  ],
};

export function getSimulationPropertySchema(element) {
  if (!element) return [];
  const baseFields = [
    { field: "name", label: "name", type: "text" },
  ];
  const typeFields = SIMULATION_TYPE_PROPERTY_SCHEMAS[element.type] || [];
  const roleFields = SIMULATION_ROLE_PROPERTY_SCHEMAS[element.role] || [];
  const schema = [...baseFields, ...typeFields, ...roleFields];
  const seen = new Set();
  return schema.filter((item) => {
    if (seen.has(item.field)) return false;
    seen.add(item.field);
    return true;
  });
}

export function getSimulationPropertyValue(element, field) {
  if (!element) return "";
  const value = element[field];
  return value ?? "";
}
