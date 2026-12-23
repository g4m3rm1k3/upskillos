import type React from "react";

interface Props {
  /** What the divider resizes, for screen readers: "Resize the code panel". */
  label: string;
  value: number;
  min: number;
  max: number;
  /** 1 when dragging right makes the panel wider, -1 when it makes it narrower. */
  direction: 1 | -1;
  onChange: (width: number) => void;
  className: string;
}

// A column divider. The drag follows the pointer with pointer capture, so it
// still ends when the button is released over the page preview: an iframe
// swallows mouse events, which used to leave the divider stuck to the mouse.
// Arrow keys resize too.
export default function PanelDivider({ label, value, min, max, direction, onChange, className }: Props) {
  const clamp = (w: number) => Math.round(Math.max(min, Math.min(max, w)));

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>): void => {
    if (e.button !== 0) return;
    e.preventDefault();
    const handle = e.currentTarget;
    const startX = e.clientX;
    const start = value;
    handle.setPointerCapture(e.pointerId);
    const frames = Array.from(document.querySelectorAll("iframe"));
    frames.forEach((f) => { f.style.pointerEvents = "none"; });
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    const move = (ev: PointerEvent): void => onChange(clamp(start + direction * (ev.clientX - startX)));
    const end = (): void => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", end);
      handle.removeEventListener("pointercancel", end);
      handle.removeEventListener("lostpointercapture", end);
      frames.forEach((f) => { f.style.pointerEvents = ""; });
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
    handle.addEventListener("lostpointercapture", end);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>): void => {
    const step = e.shiftKey ? 64 : 16;
    if (e.key === "ArrowRight") onChange(clamp(value + direction * step));
    else if (e.key === "ArrowLeft") onChange(clamp(value - direction * step));
    else if (e.key === "Home") onChange(min);
    else if (e.key === "End") onChange(max);
    else return;
    e.preventDefault();
  };

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      className={className}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
    />
  );
}
