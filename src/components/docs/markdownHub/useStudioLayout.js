// The Studio's layout: the sidebar (open, width, narrow mode), the panel's
// own width, and the draggable splitters for the sidebar and code-along pane.
import { useState, useEffect, useCallback, useRef } from "react";

export function useStudioLayout({ codeAlongOpen }) {
  const [docsNavOpen, setDocsNavOpen] = useState(
    () => typeof window !== "undefined" && window.innerWidth >= 640,
  );
  // Tracks the Studio panel's own rendered width, not the viewport's — when
  // code-along is docked, the panel is squeezed to 50vw of the window while
  // window.innerWidth stays desktop-sized, so a `sm:` media query alone
  // can't tell the sidebar to stop shoving that already-narrow content over.
  const panelRef = useRef(null);
  const [panelWidth, setPanelWidth] = useState(
    () => (typeof window !== "undefined" ? window.innerWidth : 1024),
  );
  useEffect(() => {
    const el = panelRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      setPanelWidth(entry.contentRect.width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const [codeAlongPx, setCodeAlongPx] = useState(560);
  const [splitterDragging, setSplitterDragging] = useState(false);
  const [explorerWidth, setExplorerWidth] = useState(() => {
    try {
      return Number(localStorage.getItem("mdhub_explorer_width")) || 300;
    } catch {
      return 300;
    }
  });
  // "Narrow" means there isn't room for the sidebar's current width plus a
  // reasonably readable content column beside it — true on phones, and also
  // on a desktop once this panel itself gets docked/squeezed down (e.g.
  // sharing the screen with a code-along window), even though the browser
  // window itself is nowhere near mobile-sized.
  const effectiveSidebarWidth = codeAlongOpen
    ? Math.min(explorerWidth, 240)
    : explorerWidth;
  const isNarrowPanel = panelWidth < effectiveSidebarWidth + 480;
  const [explorerSplitterDragging, setExplorerSplitterDragging] = useState(false);
  const handleSplitterDrag = useCallback(
    (e) => {
      e.preventDefault();
      const startX = e.clientX;
      const startW = codeAlongPx;
      setSplitterDragging(true);
      const onMove = (ev) => {
        const delta = startX - ev.clientX;
        setCodeAlongPx(
          Math.max(300, Math.min(startW + delta, window.innerWidth - 350)),
        );
      };
      const onUp = () => {
        setSplitterDragging(false);
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
      };
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    },
    [codeAlongPx],
  );
  const handleExplorerSplitterDrag = useCallback(
    (e) => {
      e.preventDefault();
      const startX = e.clientX;
      const startW = explorerWidth;
      setExplorerSplitterDragging(true);
      const onMove = (ev) => {
        const delta = ev.clientX - startX;
        setExplorerWidth(
          Math.max(200, Math.min(startW + delta, window.innerWidth - 400)),
        );
      };
      const onUp = () => {
        setExplorerSplitterDragging(false);
        setExplorerWidth((width) => {
          try {
            localStorage.setItem("mdhub_explorer_width", String(width));
          } catch {}
          return width;
        });
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
      };
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    },
    [explorerWidth],
  );

  return {
    docsNavOpen, setDocsNavOpen, panelRef, codeAlongPx, setCodeAlongPx, splitterDragging,
    effectiveSidebarWidth, isNarrowPanel, explorerSplitterDragging, handleSplitterDrag, handleExplorerSplitterDrag,
  };
}
