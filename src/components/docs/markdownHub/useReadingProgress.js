// How far the reader is through each doc (remembered per doc), and hiding
// the top bar while scrolling down.
import { useState, useEffect, useCallback, useRef } from "react";

export function useReadingProgress({ activeFile }) {
  const [docProgress, setDocProgress] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("mdhub_doc_progress") || "{}");
    } catch {
      return {};
    }
  });
  const scrollPercentageRef = useRef(0);
  const prevActiveFileRef = useRef(activeFile);
  const [hideTopBar, setHideTopBar] = useState(false);
  const lastScrollTopRef = useRef(0);
  const hideTopBarRef = useRef(false);
  useEffect(() => {
    if (prevActiveFileRef.current && prevActiveFileRef.current !== activeFile) {
      const prevPath = prevActiveFileRef.current;
      const percentage = scrollPercentageRef.current;
      setDocProgress((prev) => {
        const next = { ...prev, [prevPath]: percentage };
        try {
          localStorage.setItem("mdhub_doc_progress", JSON.stringify(next));
        } catch {}
        return next;
      });
    }
    prevActiveFileRef.current = activeFile;
    scrollPercentageRef.current = 0;
  }, [activeFile]);
  const handleContentScroll = useCallback(() => {
    const el = contentScrollRef.current;
    if (!el) return;
    const scrollHeight = el.scrollHeight;
    const clientHeight = el.clientHeight;
    const scrollTop = el.scrollTop;
    
    let percentage = 0;
    if (scrollHeight <= clientHeight) {
      percentage = 100;
    } else {
      percentage = Math.max(0, Math.min(100, (scrollTop / (scrollHeight - clientHeight)) * 100));
    }
    scrollPercentageRef.current = percentage;

    // Auto-hide the top bar on scroll-down, bring it back on scroll-up, so
    // the sticky lesson heading takes over that space while reading — only
    // once past a small threshold so the bar doesn't flicker right at the top.
    const delta = scrollTop - lastScrollTopRef.current;
    lastScrollTopRef.current = scrollTop;
    if (scrollTop < 40) {
      if (hideTopBarRef.current) {
        hideTopBarRef.current = false;
        setHideTopBar(false);
      }
    } else if (delta > 4 && !hideTopBarRef.current) {
      hideTopBarRef.current = true;
      setHideTopBar(true);
    } else if (delta < -4 && hideTopBarRef.current) {
      hideTopBarRef.current = false;
      setHideTopBar(false);
    }

    // Direct DOM manipulation for real-time 60fps progress bar updates
    if (prevActiveFileRef.current) {
      const safeId = prevActiveFileRef.current.replace(/[^a-zA-Z0-9-]/g, '-');
      const progressEl = document.getElementById(`progress-${safeId}`);
      if (progressEl) {
        progressEl.style.width = `${percentage}%`;
        // Optionally update color if reaching 100% (done via state on tab switch, but we can fake it here)
        // Usually, users don't mind the color snapping when they leave, but the width update is crucial.
      }
    }
  }, []);
  const contentScrollRef = useRef(null);

  return {
    docProgress, hideTopBar, handleContentScroll, contentScrollRef,
  };
}
