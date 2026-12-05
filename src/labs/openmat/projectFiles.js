// Multi-file projects in the OpenMAT studio: the open tabs are the project's files.
// Running a tab sends the other tabs along, so the script finds function files by name
// and data files by path (readmatrix('data/loads.csv')); files the script writes come back as tabs.

/** Extensions read as project files when a folder is opened. Anything else (images, .slx, .fig) is skipped. */
export const PROJECT_EXTENSIONS = [".m", ".csv", ".txt", ".dat", ".mat", ".json", ".tsv"];

/** Data files open as tabs but are not run. */
const DATA_EXTENSIONS = PROJECT_EXTENSIONS.filter((ext) => ext !== ".m");

export function isProjectFile(path) {
  const lower = String(path).toLowerCase();
  return PROJECT_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function isDataFile(path) {
  const lower = String(path).toLowerCase();
  return DATA_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

/** A folder picked in the browser gives paths like 'bracket/lib/f.m': drop the shared top folder. */
export function stripCommonRoot(paths) {
  const parts = paths.map((path) => path.replace(/\\/g, "/").split("/"));
  const first = parts[0]?.[0];
  const shared = parts.length > 0 && parts.every((segments) => segments.length > 1 && segments[0] === first);
  return new Map(paths.map((path, index) => [path, (shared ? parts[index].slice(1) : parts[index]).join("/")]));
}

/** A function file starts (after comments and blank lines) with `function`. */
export function isFunctionFile(text) {
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.trim();
    if (line === "" || line.startsWith("%")) continue;
    return /^function\b/.test(line);
  }
  return false;
}

/** The script to run first: a top-level script (not a function file), preferring main*.m, then run*.m, then the shallowest. */
export function guessMain(files) {
  const scripts = Object.keys(files).filter((path) => path.toLowerCase().endsWith(".m") && !isFunctionFile(files[path]));
  if (!scripts.length) return null;
  const name = (path) => path.split("/").pop().toLowerCase();
  const score = (path) => (/^main/.test(name(path)) ? 0 : /^run/.test(name(path)) ? 1 : 2) * 100 + path.split("/").length;
  return [...scripts].sort((a, b) => score(a) - score(b) || a.localeCompare(b))[0];
}

/** Read files picked with <input type="file" webkitdirectory> (or a plain multi-select) into { path: text }. */
export async function readPickedFiles(list) {
  const picked = Array.from(list).filter((file) => isProjectFile(file.name));
  const paths = picked.map((file) => file.webkitRelativePath || file.name);
  const renamed = stripCommonRoot(paths);
  const out = {};
  await Promise.all(picked.map(async (file, index) => {
    out[renamed.get(paths[index])] = await file.text();
  }));
  return out;
}

/** The other open tabs as the run's project files ({ name: text }); the first tab of a name wins. */
export function projectFilesFor(documents, activeId) {
  const files = {};
  for (const doc of documents || []) {
    if (doc.id === activeId || !doc.name || doc.name in files) continue;
    files[doc.name] = String(doc.code ?? "");
  }
  return files;
}

/**
 * Put files into the tab list: a tab with the same name gets the new text, others are added.
 * Returns the same array when nothing changed (so a rerun that writes the same file does not re-render).
 */
export function upsertDocuments(documents, files, createDocument) {
  let changed = false;
  const next = [...documents];
  for (const [name, text] of Object.entries(files || {})) {
    const index = next.findIndex((doc) => doc.name === name);
    if (index >= 0) {
      if (next[index].code !== text) {
        next[index] = { ...next[index], code: text };
        changed = true;
      }
    } else {
      next.push(createDocument(name, text));
      changed = true;
    }
  }
  return changed ? next : documents;
}
