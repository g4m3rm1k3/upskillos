import { useEffect, useRef, useState } from "react";

// Which tabs are open, and how wide the right panel is.
export function useSimLayout() {
  const [leftTab, setLeftTab] = useState("dro");
  const [rightTab, setRightTab] = useState("tools");
  const [rightPanelWidth, setRightPanelWidth] = useState(460);
  const resizingRightRef = useRef(false);

  useEffect(() => {
    const onMove = (e) => {
      if (!resizingRightRef.current) return;
      const next = Math.max(320, Math.min(900, window.innerWidth - e.clientX));
      setRightPanelWidth(next);
    };
    const onUp = () => {
      resizingRightRef.current = false;
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, []);

  return { leftTab, setLeftTab, rightTab, setRightTab, rightPanelWidth, resizingRightRef };
}
