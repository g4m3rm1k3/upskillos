// The script tabs: making, naming, importing and restoring them.
import { DEFAULT_CODE } from "../data/examples.js";

function makeDocumentId() {
  return `doc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createOpenMatDocument(name = "untitled.m", code = "") {
  return {
    id: makeDocumentId(),
    name,
    code,
  };
}

export function getNextUntitledName(documents) {
  const untitledCount = documents.filter((doc) => /^untitled(?: \d+)?\.m$/i.test(doc.name)).length;
  return untitledCount === 0 ? "untitled.m" : `untitled ${untitledCount + 1}.m`;
}

export function normalizeImportedDocuments(value) {
  if (!Array.isArray(value) || value.length === 0) return null;
  const docs = value
    .map((doc, index) => ({
      id: typeof doc?.id === "string" ? doc.id : makeDocumentId(),
      name: typeof doc?.name === "string" && doc.name.trim() ? doc.name.trim() : `script ${index + 1}.m`,
      code: typeof doc?.code === "string" ? doc.code : "",
    }));
  return docs.length ? docs : null;
}

export function getInitialOpenMatDocuments() {
  if (typeof window === "undefined") {
    return [createOpenMatDocument("untitled.m", DEFAULT_CODE)];
  }
  try {
    const savedDocs = window.localStorage.getItem("openmat-documents");
    const parsedDocs = normalizeImportedDocuments(savedDocs ? JSON.parse(savedDocs) : null);
    if (parsedDocs) return parsedDocs;

    const legacyCode = window.localStorage.getItem("openmat-code");
    const parsedCode = legacyCode ? JSON.parse(legacyCode) : DEFAULT_CODE;
    return [createOpenMatDocument("untitled.m", typeof parsedCode === "string" ? parsedCode : DEFAULT_CODE)];
  } catch {
    return [createOpenMatDocument("untitled.m", DEFAULT_CODE)];
  }
}

export function getInitialActiveDocumentId(documents) {
  if (typeof window === "undefined") return documents[0]?.id || null;
  try {
    const savedId = window.localStorage.getItem("openmat-active-document-id");
    const parsedId = savedId ? JSON.parse(savedId) : null;
    if (typeof parsedId === "string" && documents.some((doc) => doc.id === parsedId)) {
      return parsedId;
    }
  } catch {
    // fall through to first document
  }
  return documents[0]?.id || null;
}

export function buildRecoverySnapshot({
  documents,
  activeDocumentId,
  browserTab,
  workspaceTab,
  controlValues,
  reason,
}) {
  return {
    documents,
    activeDocumentId,
    browserTab,
    workspaceTab,
    controlValues,
    reason,
    createdAt: new Date().toISOString(),
  };
}

export function compactDocumentLabel(name, crowded = false) {
  const safeName = typeof name === "string" && name.trim() ? name.trim() : "untitled.m";
  // project files keep their folder in the name (lib/beam.m): the tab shows the file's own name
  const fileName = safeName.split("/").pop() || safeName;
  if (!crowded) return fileName;
  // crowded: drop ".m" (scripts are the usual case) and let the tab's CSS cut the rest with an ellipsis
  return fileName.toLowerCase().endsWith(".m") ? fileName.slice(0, -2) : fileName;
}
