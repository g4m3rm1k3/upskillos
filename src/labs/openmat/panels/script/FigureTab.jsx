import { Grid3X3, Maximize2, Scan, ZoomIn, ZoomOut } from "lucide-react";
import { scaleFigureBounds, toggleFigureGrid } from "../../figures/figureJson.js";
import { renderOpenMatFigure } from "../../figures/renderOpenMatFigure.jsx";
import OpenMatGrapher3D from "../../OpenMatGrapher3D.jsx";
import { useStudio } from "../../state/studioContext.js";
import FigureControls from "./FigureControls.jsx";

export default function FigureTab() {
  const {
    C, baseFigureJson, controlSpecs, displayFigureJson, figureMeta, isPlotFocused, openGrapher, plotKind,
    setFigureJson, setIsPlotWindowOpen, setPlotKind, setSurfaceConfig, surfaceConfig, togglePlotFocus,
  } = useStudio();

  return (
    <div className="space-y-3">
      <div
        className="rounded-2xl border p-3"
        style={{ borderColor: C.border, background: C.surface }}
      >
        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
          Figure
        </div>
        {displayFigureJson || surfaceConfig ? (
          <>
            <div className="mb-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={togglePlotFocus}
                className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                style={{ borderColor: isPlotFocused ? C.blue : C.border, background: C.surface2, color: isPlotFocused ? C.blue : C.text }}
              >
                <Maximize2 className="h-3.5 w-3.5" />
                {isPlotFocused ? "Exit Focus" : "Focus Plot"}
              </button>
              {surfaceConfig && (
                <button
                  type="button"
                  onClick={() => setPlotKind((current) => current === "3d" ? "2d" : "3d")}
                  className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                  style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                >
                  {plotKind === "3d" ? "Show 2D" : "Show 3D"}
                </button>
              )}
              <button
                type="button"
                onClick={() => setFigureJson((current) => scaleFigureBounds(current, 0.8))}
                className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                style={{ borderColor: C.border, background: C.surface2, color: C.text }}
              >
                <ZoomIn className="h-3.5 w-3.5" />
                Zoom In
              </button>
              <button
                type="button"
                onClick={() => setFigureJson((current) => scaleFigureBounds(current, 1.25))}
                className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                style={{ borderColor: C.border, background: C.surface2, color: C.text }}
              >
                <ZoomOut className="h-3.5 w-3.5" />
                Zoom Out
              </button>
              <button
                type="button"
                onClick={() => setFigureJson(baseFigureJson)}
                className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                style={{ borderColor: C.border, background: C.surface2, color: C.text }}
              >
                <Scan className="h-3.5 w-3.5" />
                Reset View
              </button>
              <button
                type="button"
                onClick={() => setFigureJson((current) => toggleFigureGrid(current))}
                className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                style={{
                  borderColor: figureMeta.hasGrid ? C.blue : C.border,
                  background: figureMeta.hasGrid ? C.surface : C.surface2,
                  color: figureMeta.hasGrid ? C.blue : C.text,
                }}
              >
                <Grid3X3 className="h-3.5 w-3.5" />
                Grid
              </button>
              <button
                type="button"
                onClick={() => setIsPlotWindowOpen(true)}
                disabled={!(displayFigureJson || surfaceConfig)}
                className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                style={{ borderColor: C.border, background: C.surface2, color: C.text, opacity: displayFigureJson || surfaceConfig ? 1 : 0.5 }}
              >
                <Maximize2 className="h-3.5 w-3.5" />
                Full Screen
              </button>
            </div>
            <div className="mb-2 flex items-center justify-between gap-3 text-[11px]" style={{ color: C.muted }}>
              <span>{plotKind === "3d" ? "OpenMAT 3D viewport" : `Axis mode: ${figureMeta.axisMode}`}</span>
              <span>{plotKind === "3d" ? "Use `surf`, `mesh`, `surfc`, `plot3`, `scatter3`, and `animate(...)` to drive the local 3D view." : "Use `axis equal`, `axis tight`, `xlim`, and `ylim` in scripts."}</span>
            </div>
            {plotKind === "3d" && surfaceConfig ? (
              <div className="h-[72vh] min-h-[680px] overflow-hidden rounded-2xl border" style={{ borderColor: C.border }}>
                <OpenMatGrapher3D
                  embedded
                  isOpen
                  launchConfig={surfaceConfig}
                  onClose={() => {
                    setSurfaceConfig(null);
                    setPlotKind("2d");
                  }}
                  onSwitchTo2D={() => setPlotKind("2d")}
                  onSwitchToJSX={() => openGrapher({ mode: "pro" })}
                />
              </div>
            ) : renderOpenMatFigure(displayFigureJson, C)}
            {controlSpecs.length > 0 && <FigureControls />}
          </>
        ) : (
          <div
            className="rounded-xl border px-3 py-10 text-center text-sm"
            style={{ borderColor: C.border, color: C.muted }}
          >
            Run a script with `plot`, `stem`, `area`, `scatter`, or `bar` to render a figure here.
          </div>
        )}
      </div>
      {surfaceConfig && (
        <button
          type="button"
          onClick={() => openGrapher(surfaceConfig)}
          className="w-full rounded-xl border px-3 py-2 text-sm font-semibold"
          style={{ borderColor: C.border, background: C.surface, color: C.text }}
        >
          Open Separate 3D Window
        </button>
      )}
    </div>
  );
}
