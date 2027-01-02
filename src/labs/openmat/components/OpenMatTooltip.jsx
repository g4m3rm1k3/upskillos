import { useEffect, useRef, useState } from "react";

export function OpenMatTooltip({ content, children, delay = 700, fullWidth = false }) {
  const [open, setOpen] = useState(false);
  const timerRef = useRef(null);

  const show = () => {
    if (!content) return;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setOpen(true);
    }, delay);
  };

  const hide = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setOpen(false);
  };

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  return (
    <div
      className={fullWidth ? "relative w-full" : "relative inline-flex"}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {children}
      {open && content && (
        <div
          className="pointer-events-none absolute bottom-full left-1/2 z-[120] mb-2 w-64 -translate-x-1/2 rounded-xl border px-3 py-2 text-[11px] leading-5 shadow-2xl"
          style={{
            borderColor: "rgba(125, 211, 252, 0.28)",
            background: "rgba(8, 15, 31, 0.96)",
            color: "#d8f0ff",
            backdropFilter: "blur(10px)",
          }}
        >
          {content}
        </div>
      )}
    </div>
  );
}
