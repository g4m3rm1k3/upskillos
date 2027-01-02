// Workspace variables: their plain value, class, size, bytes and preview.
import { format as mathFormat } from "mathjs";

export function toPlain(value) {
  // Check re/im (complex) shape before valueOf(): mathjs's Complex.valueOf()
  // returns a display string like "2 + i", not the numeric value.
  if (value && typeof value === "object" && !Array.isArray(value) &&
      "re" in value && "im" in value && Object.keys(value).length <= 3) {
    return value;
  }
  if (value && typeof value.valueOf === "function") {
    const plain = value.valueOf();
    if (plain !== value) return toPlain(plain);
  }
  if (Array.isArray(value)) return value.map(toPlain);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, toPlain(v)]));
  }
  return value;
}

function isComplexLike(value) {
  return value && typeof value === "object" && "re" in value && "im" in value;
}

export function realValue(value) {
  if (typeof value === "number") return value;
  if (typeof value === "bigint") return Number(value);
  if (isComplexLike(value)) return Number(value.re ?? 0);
  return Number(value);
}

export function normalizeVector(value) {
  const plain = toPlain(value);
  if (!Array.isArray(plain)) return [realValue(plain)];
  if (Array.isArray(plain[0]) && plain[0].length === 1) {
    return plain.map((row) => realValue(row[0]));
  }
  return plain.flat().map(realValue);
}

export function clampValue(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function formatValue(value) {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (value && value.__multi) {
    return value.__multi.map((item) => formatValue(item)).join("\n\n");
  }
  const plain = toPlain(value);
  try {
    return mathFormat(plain, { precision: 6, notation: "auto" });
  } catch {
    return JSON.stringify(plain, null, 2);
  }
}

function inferClass(value) {
  const plain = toPlain(value);
  if (plain == null) return "null";
  if (typeof plain === "number") return Number.isInteger(plain) ? "double" : "double";
  if (typeof plain === "string") return "char";
  if (typeof plain === "boolean") return "logical";
  if (isComplexLike(plain)) return "complex double";
  if (Array.isArray(plain)) return "double array";
  if (plain?.__multi) return "tuple";
  return typeof plain;
}

export function inferSize(value) {
  const plain = toPlain(value);
  if (plain == null) return [0, 0];
  if (!Array.isArray(plain)) return [1, 1];
  if (!plain.length) return [0, 0];
  if (Array.isArray(plain[0])) {
    return [plain.length, Math.max(...plain.map((row) => row.length), 0)];
  }
  return [1, plain.length];
}

function estimateBytes(value) {
  const plain = toPlain(value);
  try {
    return new Blob([JSON.stringify(plain)]).size;
  } catch {
    return 0;
  }
}

function summarizeValue(value) {
  const text = formatValue(value).replace(/\s+/g, " ").trim();
  return text.length > 90 ? `${text.slice(0, 87)}...` : text || "(empty)";
}

export function makeWorkspaceItem(name, value) {
  const plain = toPlain(value);
  return {
    name,
    className: inferClass(plain),
    size: inferSize(plain),
    bytes: estimateBytes(plain),
    preview: summarizeValue(plain),
    value: plain,
  };
}

export function getWorkspaceItemValue(workspaceItems, name, fallback = null) {
  return workspaceItems.find((item) => item.name === name)?.value ?? fallback;
}

export function toFiniteNumber(value, fallback = 0) {
  if (Array.isArray(value)) return toFiniteNumber(value[0], fallback);
  const next = Number(value);
  return Number.isFinite(next) ? next : fallback;
}

export function finiteNumbers(value) {
  const list = Array.isArray(value) ? value.flat(Infinity) : [value];
  return list.map(Number).filter(Number.isFinite);
}

export function extractNumericValue(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (Array.isArray(value) && value.length === 1) {
    return extractNumericValue(value[0]);
  }
  return null;
}

export function findWorkspaceValue(items, name) {
  const item = (items || []).find((entry) => entry?.name === name);
  return item ? extractNumericValue(item.value) : null;
}
