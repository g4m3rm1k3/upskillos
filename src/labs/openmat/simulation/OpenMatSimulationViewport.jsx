import OpenMatGrapher3D from "../OpenMatGrapher3D.jsx";
import { renderOpenMatFigure } from "../figures/renderOpenMatFigure.jsx";
import { buildSimulationScene } from "./buildSimulationScene.js";
import { SimulationSceneRenderer } from "./SimulationSceneRenderer.jsx";

export function OpenMatSimulationViewport({
  activeSimulation,
  workspaceItems,
  figureJson,
  surfaceConfig,
  plotKind,
  setPlotKind,
  C,
  openGrapher,
  authoredElements = [],
  selectedElementId = "",
  selectedAttachmentId = "",
  mateSource = null,
  onSelectElement,
  onDoubleSelectElement,
  onSelectAttachment,
  onCompleteMate,
  onClearSelection,
  onDragAttachment,
}) {
  if (plotKind === "3d" && surfaceConfig) {
    return (
      <div className="flex h-full min-h-[420px] flex-col">
        <div className="mb-3 flex items-center justify-between gap-3 text-xs" style={{ color: C.muted }}>
          <div>Embedded 3D simulation viewport</div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPlotKind("2d")}
              className="rounded-lg border px-2.5 py-1.5 font-semibold"
              style={{ borderColor: C.border, background: C.surface2, color: C.text }}
            >
              Show 2D
            </button>
            <button
              type="button"
              onClick={() => openGrapher(surfaceConfig)}
              className="rounded-lg border px-2.5 py-1.5 font-semibold"
              style={{ borderColor: C.border, background: C.surface2, color: C.text }}
            >
              Open Separate 3D
            </button>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-hidden rounded-2xl border" style={{ borderColor: C.border }}>
          <OpenMatGrapher3D
            embedded
            isOpen
            launchConfig={surfaceConfig}
            onClose={() => setPlotKind("2d")}
            onSwitchTo2D={() => setPlotKind("2d")}
            onSwitchToJSX={() => openGrapher({ mode: "pro" })}
          />
        </div>
      </div>
    );
  }

  const scene = buildSimulationScene(activeSimulation, workspaceItems, C, authoredElements);
  if (scene) {
    return (
      <SimulationSceneRenderer
        scene={scene}
        C={C}
        showFigureNote={Boolean(figureJson)}
        authoredElements={authoredElements}
        selectedElementId={selectedElementId}
        selectedAttachmentId={selectedAttachmentId}
        mateSource={mateSource}
        onSelectElement={onSelectElement}
        onDoubleSelectElement={onDoubleSelectElement}
        onSelectAttachment={onSelectAttachment}
        onCompleteMate={onCompleteMate}
        onClearSelection={onClearSelection}
        onDragAttachment={onDragAttachment}
      />
    );
  }

  if (figureJson) {
    return (
      <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
        {renderOpenMatFigure(figureJson, C, 280)}
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-[420px] items-center justify-center rounded-2xl border p-8 text-center" style={{ borderColor: C.border, background: C.surface }}>
      <div>
        <div className="text-sm font-semibold">Simulation viewport ready</div>
        <div className="mt-2 text-xs leading-6" style={{ color: C.muted }}>
          Load a guided lab and run it to populate the model scene, controls, and result panels.
        </div>
      </div>
    </div>
  );
}
