// How another part of the app sends code to CodeLens. CodeLensPage.tsx reads `codelens-handoff`
// once when it opens, and shows a link back to `codelens_return_path` with its label. The labs
// that offer "Trace in CodeLens" (Project Studio, Lesson Engine, Dynamic Programming, ML
// Foundations) all go through here, so the format lives in one place.
//
// lang is CodeLens's own name for the language: 'py', 'js' or 'cpp'. C++ needs the desktop app
// (it compiles the file and steps through it under GDB).
export function sendToCodeLens(code, lang, back, { storage = globalThis.localStorage, session = globalThis.sessionStorage, diagrams = false } = {}) {
  storage.setItem('codelens-handoff', JSON.stringify({ code, lang, ...(diagrams ? { diagrams } : {}), ts: Date.now() }))
  if (back) {
    session.setItem('codelens_return_path', back.path)
    session.setItem('codelens_return_label', back.label)
  }
}
