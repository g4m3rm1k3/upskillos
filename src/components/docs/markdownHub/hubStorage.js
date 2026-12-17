// What the Studio keeps in localStorage: personal docs, notes, the last
// reading position and each editor's view state.

export const LS_KEY = "markdownhub_personal";

export const NOTES_LS_KEY = "mdhub_notes";

export function loadPersonal() {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || "[]");
  } catch {
    return [];
  }
}

export function savePersonal(files) {
  localStorage.setItem(LS_KEY, JSON.stringify(files));
}

export function loadNotes() {
  try {
    return JSON.parse(localStorage.getItem(NOTES_LS_KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveNotes(notes) {
  localStorage.setItem(NOTES_LS_KEY, JSON.stringify(notes));
}

// Persisted "where was I" state, so a Vite full reload (or a manual browser
// refresh) restores the same tab, the same doc, and the same scroll/cursor
// position instead of always snapping back to a blank Editor tab.
export const SCROLL_LS_KEY = "mdhub_tutorial_scroll";

export const EDITOR_VIEWSTATE_PREFIX = "mdhub_editor_viewstate_";

export function readScrollMap() {
  try {
    return JSON.parse(localStorage.getItem(SCROLL_LS_KEY) || "{}");
  } catch {
    return {};
  }
}

export function saveScrollPosition(path, headingIdValue) {
  if (!path || !headingIdValue) return;
  try {
    const map = readScrollMap();
    map[path] = headingIdValue;
    localStorage.setItem(SCROLL_LS_KEY, JSON.stringify(map));
  } catch {}
}

export function saveEditorViewState(docKey, viewState) {
  if (!docKey || !viewState) return;
  try {
    localStorage.setItem(EDITOR_VIEWSTATE_PREFIX + docKey, JSON.stringify(viewState));
  } catch {}
}

export function loadEditorViewState(docKey) {
  if (!docKey) return null;
  try {
    const raw = localStorage.getItem(EDITOR_VIEWSTATE_PREFIX + docKey);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function createLocalDoc() {
  const id = Date.now().toString();
  return {
    id,
    name: "Untitled",
    content: "# New Document\n\nStart writing here...",
    source: "user",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

// ── TTS reader helpers ────────────────────────────────────────────────────────
