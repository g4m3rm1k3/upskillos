// "Open with" for a doc's code block: send it to OpenMAT or CodeLens.

import { CODELENS_LANG_MAP } from "./languages.js";

export function openInOpenMat(code, fileName) {
  try {
    const docs = (() => {
      try {
        return JSON.parse(localStorage.getItem("openmat-documents") || "[]");
      } catch {
        return [];
      }
    })();
    const id = `doc-studio-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const name = fileName || "studio-import.m";
    const updated = Array.isArray(docs)
      ? [...docs, { id, name, code }]
      : [{ id, name, code }];
    localStorage.setItem("openmat-documents", JSON.stringify(updated));
    localStorage.setItem("openmat-active-document-id", JSON.stringify(id));
    window.location.href = "/#/openmat";
  } catch (e) {
    console.error("Failed to hand off to OpenMAT:", e);
  }
}

export function openInCodeLens(code, language, navigateFn) {
  try {
    const clLang = CODELENS_LANG_MAP[language] ?? "js";
    const payload = { code, lang: clLang, ts: Date.now() };
    localStorage.setItem("codelens-handoff", JSON.stringify(payload));
    navigateFn("/codelens");
  } catch (e) {
    console.error("Failed to hand off to CodeLens:", e);
  }
}
