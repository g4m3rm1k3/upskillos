// The open doc's outline: its headings (table of contents), the Terms and
// Objects reference sections, the heading being read, and returning to the
// saved reading position.
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  TERMS_LABEL_PATTERNS,
  OBJECTS_LABEL_PATTERNS,
  headingId,
  extractHeaderListSection,
  splitTopLevelBlocks,
  highlightMatches,
} from "./markdownText";
import { saveScrollPosition } from "./hubStorage.js";

export function useDocOutline({ tab, activeFile, content, loading, sidebarTab, docSearch, contentScrollRef }) {
  const headings = useMemo(() => {
    if (!content) return [];
    // Id scheme matches headingIdFromNode's, above: text slug + 1-indexed
    // source line number, since a line number is unique with no counting
    // needed. Fenced code blocks are the catch for the scan itself: a
    // shell/Python sample's `# comment` line matches the bare heading regex
    // but is never rendered as a real <h1-4>, so a naive per-line scan
    // invents phantom ToC entries with no matching DOM id (click does
    // nothing) — skip anything between fence markers.
    const result = [];
    let inFence = false;
    let fenceMarker = null;
    const lines = content.split("\n");
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
      if (fenceMatch) {
        const marker = fenceMatch[1][0].repeat(3);
        if (!inFence) {
          inFence = true;
          fenceMarker = marker;
        } else if (line.trim().startsWith(fenceMarker)) {
          inFence = false;
        }
        continue;
      }
      if (inFence) continue;
      const m = line.match(/^(#{1,4}) (.+)/);
      if (!m) continue;
      const text = m[2]
        .replace(/\*\*/g, "")
        .replace(/`/g, "")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .trim();
      result.push({ level: m[1].length, text, id: `${headingId(text)}-${i + 1}` });
    }
    return result;
  }, [content]);
  const visibleHeadings = useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    if (sidebarTab !== "toc" || !q) return headings;
    return headings.filter((h) => h.text.toLowerCase().includes(q));
  }, [headings, docSearch, sidebarTab]);
  // Duplicated into the Reference tab so a reader mid-way through a
  // lesson's code can look a term or an object/method (What it is /
  // Implementation / Its use / CRC breakdown) back up without scrolling to
  // the Header — see extractHeaderListSection's own comment for the exact
  // format this matches.
  const termsSection = useMemo(
    () => extractHeaderListSection(content, TERMS_LABEL_PATTERNS),
    [content],
  );
  const objectsSection = useMemo(
    () => extractHeaderListSection(content, OBJECTS_LABEL_PATTERNS),
    [content],
  );
  // The shared doc-search box doubles as the Reference tab's own filter —
  // typing there narrows Terms/Objects down to entries that actually
  // match (name or definition, either one) instead of leaving every
  // non-matching card in the way, with the surviving matches highlighted
  // in place. Scoped to only fire while Reference is the active tab so
  // leftover text from a Documents/On-This-Page search doesn't silently
  // filter this list before it's even been looked at.
  const referenceQuery =
    sidebarTab === "reference" ? docSearch.trim().toLowerCase() : "";
  const filteredTermsMd = useMemo(() => {
    const blocks = splitTopLevelBlocks(termsSection);
    const kept = referenceQuery
      ? blocks.filter((b) => b.toLowerCase().includes(referenceQuery))
      : blocks;
    return highlightMatches(kept.join(""), referenceQuery);
  }, [termsSection, referenceQuery]);
  const filteredObjectsMd = useMemo(() => {
    const blocks = splitTopLevelBlocks(objectsSection);
    const kept = referenceQuery
      ? blocks.filter((b) => b.toLowerCase().includes(referenceQuery))
      : blocks;
    return highlightMatches(kept.join(""), referenceQuery);
  }, [objectsSection, referenceQuery]);
  const scrollToHeading = useCallback((id) => {
    const el = contentScrollRef.current?.querySelector(
      `[id="${CSS.escape(id)}"]`,
    );
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);
  // Heading id (or the '__TOP__' sentinel) to jump to, instantly, once the
  // doc we're about to load finishes rendering — set by selectTutorial,
  // consumed below.
  const scrollRestoreRef = useRef(null);
  const scrollSaveTimerRef = useRef(null);
  // The heading currently crossing the vertical middle of the reading pane —
  // drives both the ToC's "you are here" highlight and its "already read"
  // progress marks, further down.
  const [activeHeadingId, setActiveHeadingId] = useState(null);

  // Jump to the saved reading position (or the top, for "Next Lesson") right
  // after a tutorial finishes loading.
  useEffect(() => {
    if (tab !== "tutorials" || loading || !content) return;
    const target = scrollRestoreRef.current;
    if (!target) return;
    const raf = requestAnimationFrame(() => {
      if (target === "__TOP__") {
        if (contentScrollRef.current) contentScrollRef.current.scrollTop = 0;
        setActiveHeadingId(null);
      } else {
        const el = contentScrollRef.current?.querySelector(
          `[id="${CSS.escape(target)}"]`,
        );
        el?.scrollIntoView({ behavior: "auto", block: "start" });
      }
    });
    scrollRestoreRef.current = null;
    return () => cancelAnimationFrame(raf);
  }, [tab, loading, content]);

  // Track whichever heading is crossing the vertical middle of the reading
  // pane and remember it per-doc, so a reload can restore "where I was" —
  // not just "which lesson I was on." Also drives the live ToC highlight.
  useEffect(() => {
    if (tab !== "tutorials" || loading || !content) return;
    const container = contentScrollRef.current;
    if (!container) return;
    const headingEls = container.querySelectorAll("h1[id], h2[id], h3[id], h4[id]");
    if (!headingEls.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (!visible) return;
        setActiveHeadingId(visible.target.id);
        clearTimeout(scrollSaveTimerRef.current);
        scrollSaveTimerRef.current = setTimeout(() => {
          saveScrollPosition(activeFile, visible.target.id);
        }, 300);
      },
      { root: container, rootMargin: "-50% 0px -50% 0px", threshold: 0 },
    );

    headingEls.forEach((el) => observer.observe(el));
    return () => {
      observer.disconnect();
      clearTimeout(scrollSaveTimerRef.current);
    };
  }, [tab, loading, content, activeFile]);

  return {
    headings, visibleHeadings, termsSection, objectsSection, filteredTermsMd, filteredObjectsMd,
    scrollToHeading, scrollRestoreRef, activeHeadingId, setActiveHeadingId,
  };
}
