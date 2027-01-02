import { X } from "lucide-react";
import OpenMatGrapher3D from "../OpenMatGrapher3D.jsx";
import { renderOpenMatFigure } from "./renderOpenMatFigure.jsx";

export function OpenMatPlotWindow({
  isOpen,
  onClose,
  figureJson,
  figureMeta,
  surfaceConfig,
  plotKind,
  onOpenSeparate3D,
  C,
}) {
  const showing3D = plotKind === "3d" && surfaceConfig;
  if (!isOpen || (!figureJson && !showing3D)) return null;

  return (
    <div className="fixed inset-0 z-[1800] bg-slate-950/55 backdrop-blur-md">
      <div
        className="flex h-full w-full flex-col"
        style={{ background: C.isDark ? "#020817" : "#f8fafc" }}
      >
        <div
          className="flex items-center justify-between border-b px-4 py-3"
          style={{ borderColor: C.border, background: C.surface }}
        >
          <div>
            <div className="text-sm font-semibold" style={{ color: C.text }}>
              {showing3D ? "OpenMAT 3D Window" : "OpenMAT Plot Window"}
            </div>
            <div className="text-xs" style={{ color: C.muted }}>
              {showing3D
                ? "Full-size 3D scene with persistent controls and room to inspect animated motion."
                : "Larger figure view for dense plots and subplot layouts."}
            </div>
          </div>
          <div className="flex items-center gap-3">
            {showing3D ? (
              <button
                type="button"
                onClick={onOpenSeparate3D}
                className="hidden rounded-xl border px-3 py-2 text-sm font-semibold md:inline-flex"
                style={{ borderColor: C.border, background: C.surface2, color: C.text }}
              >
                Open Separate 3D
              </button>
            ) : (
              <div className="hidden text-xs md:block" style={{ color: C.muted }}>
                Axis mode: {figureMeta.axisMode}
              </div>
            )}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold"
              style={{ borderColor: C.border, background: C.surface2, color: C.text }}
            >
              <X className="h-4 w-4" />
              Close
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-auto p-4 md:p-6">
          <div
            className={`rounded-3xl border ${showing3D ? "h-full min-h-[78vh] overflow-hidden p-0" : "min-h-full p-4 md:p-6"}`}
            style={{ borderColor: C.border, background: C.surface }}
          >
            {showing3D ? (
              <OpenMatGrapher3D
                embedded
                isOpen
                launchConfig={surfaceConfig}
              />
            ) : (
              renderOpenMatFigure(figureJson, C, 280)
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
