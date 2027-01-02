import { useStudio } from "../state/studioContext.js";

// The bar between two panes, dragged to resize them.
export default function PaneDivider({ onMouseDown, title, borders = "border-l border-r" }) {
  const { C } = useStudio();

  return (
    <div
      className={`hidden w-2 shrink-0 cursor-ew-resize ${borders} lg:flex lg:items-center lg:justify-center`}
      style={{ borderColor: C.border, background: C.surface3 }}
      onMouseDown={onMouseDown}
      title={title}
    >
      <div className="h-12 w-1 rounded-full" style={{ background: C.border }} />
    </div>
  );
}
