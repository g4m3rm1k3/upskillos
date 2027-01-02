// Reading and writing CSV-like files, and downloading text.
import { toPlain } from "../workspace/values.js";

export function downloadTextFile(filename, content, type = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function normalizeTabularRows(value) {
  const plain = toPlain(value);
  if (plain == null) return [];
  if (!Array.isArray(plain)) return [[plain]];
  if (!plain.length) return [];
  if (Array.isArray(plain[0])) return plain.map((row) => (Array.isArray(row) ? row : [row]));
  return plain.map((entry) => [entry]);
}

function csvCell(value) {
  if (value == null) return "";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
  const text = typeof value === "string" ? value : JSON.stringify(value);
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function valueToCsv(value) {
  const rows = normalizeTabularRows(value);
  if (!rows.length) return "";
  return rows.map((row) => row.map(csvCell).join(",")).join("\n");
}

export function tableToMatlabLiteral(rows) {
  if (!rows.length) return "[]";
  return `[${rows.map((row) => row.join(" ")).join("; ")}]`;
}

export function parseDelimitedRows(text) {
  const lines = String(text || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (!lines.length) return [];
  return lines.map((line) =>
    line
      .split(/[\t,;]+/)
      .map((entry) => Number(entry.trim()))
      .filter((value) => Number.isFinite(value)),
  ).filter((row) => row.length > 0);
}
