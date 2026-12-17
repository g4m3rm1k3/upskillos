// Shared by the Studio's components: the docs context (open a doc, the
// active file), the line offset of a rendered chunk, and dark mode.

import { useState, useEffect, createContext } from "react";

export function useIsDark() {
  const [dark, setDark] = useState(
    () =>
      typeof document !== "undefined" &&
      document.documentElement.classList.contains("dark"),
  );
  useEffect(() => {
    const obs = new MutationObserver(() =>
      setDark(document.documentElement.classList.contains("dark")),
    );
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => obs.disconnect();
  }, []);
  return dark;
}

export const DocsCtx = createContext({
  isDark: false,
  onRun: null,
  codeAlongOpen: false,
  activeFile: null,
  onDocLink: null,
  onNavigate: null,
  scrollToHeading: null,
});

// SectionedMarkdown splits one document into many independent <ReactMarkdown>
// calls (one per page title, one per prose/code chunk within a page), each
// parsing a standalone slice of the original text — so each call's own
// node.position.start.line always starts back at 1 for THAT slice, not the
// real line in the source document. This context carries "what line of the
// full document does this slice's line 1 correspond to" so headingId (below)
// can recover a true, globally-unique line number. A plain number set once
// per render (never mutated), so — unlike the counter this replaced — it's
// unaffected by React StrictMode's double-invoke. Defaults to 0 (i.e. "this
// slice already starts at the real line 1") for every other call site in
// this file that renders a whole, unsliced document directly.
export const ChunkLineOffsetCtx = createContext(0);

// ── "Open With" helpers ───────────────────────────────────────────────────────
