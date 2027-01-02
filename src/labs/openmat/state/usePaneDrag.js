import { useCallback, useEffect, useState } from "react";

// Dragging a divider: returns its onMouseDown handler. While the button is down, `resize` gets the pointer's x
// and the studio's rectangle.
export function usePaneDrag(shellRef, resize) {
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (!dragging) return undefined;

    const handleMove = (event) => {
      const shellRect = shellRef.current?.getBoundingClientRect();
      if (shellRect) resize(event.clientX, shellRect);
    };
    const handleUp = () => setDragging(false);

    document.body.style.cursor = "ew-resize";
    document.body.style.userSelect = "none";
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [dragging, resize, shellRef]);

  return useCallback((event) => {
    event.preventDefault();
    setDragging(true);
  }, []);
}
