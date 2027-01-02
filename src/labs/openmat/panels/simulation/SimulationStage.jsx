import { OpenMatSimulationViewport } from "../../simulation/OpenMatSimulationViewport.jsx";
import { useStudio } from "../../state/studioContext.js";
import TourCard from "./TourCard.jsx";

// The viewport, with the tour card over it.
export default function SimulationStage() {
  const {
    C, activeInteractiveTour, activeSimulation, activeSimulationId, activeSimulationTour,
    completeMateToAttachment, displayFigureJson, displayWorkspaceItems, displayedSimElements,
    dragSimulationAttachment, interactiveTour, openGrapher, openSelectedElementInScratchPad,
    pendingMateSource, plotKind, refreshSimulationModel, reloadLabHighlight, revertSimulationScene,
    selectedAttachmentId, selectedSimElementId, setPendingMateSource, setPlotKind,
    setSelectedAttachmentId, setSelectedSimElementId, setSimRightTab, startInteractiveTour,
    surfaceConfig, viewportHighlight,
  } = useStudio();

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <div className="border-b px-4 py-3" style={{ borderColor: C.border, background: C.surface2 }}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
              Viewport
            </div>
            <div className="mt-1 text-sm font-semibold">{activeSimulation?.title || "Simulation"}</div>
            <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
              {activeSimulation?.summary || "A guided simulation scene built on the same plotting and workspace engine."}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {activeSimulationTour && (
              <button
                type="button"
                onClick={() => startInteractiveTour(activeSimulationTour.id)}
                className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                style={{ borderColor: C.border, background: C.surface, color: C.text }}
                title="Start an interactive tour for this workbench"
              >
                {interactiveTour?.active && activeInteractiveTour?.id === activeSimulationTour.id ? "Restart Tour" : "Start Tour"}
              </button>
            )}
            {surfaceConfig && (
              <button
                type="button"
                onClick={() => setPlotKind((current) => current === "3d" ? "2d" : "3d")}
                className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                style={{ borderColor: C.border, background: C.surface, color: C.text }}
              >
                {plotKind === "3d" ? "Show 2D" : "Show 3D"}
              </button>
            )}
            <button
              type="button"
              onClick={revertSimulationScene}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${reloadLabHighlight.className}`}
              style={{ borderColor: C.border, background: C.surface, color: C.text, ...reloadLabHighlight.style }}
              title="Restore the default editable scene for this workbench"
            >
              Reload Lab
            </button>
            <button
              type="button"
              onClick={refreshSimulationModel}
              className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
              style={{ borderColor: C.blue, background: "rgba(23, 105, 209, 0.12)", color: C.blue }}
              title="Rerun the current script and slider state without wiping your scene edits"
            >
              Refresh Model
            </button>
          </div>
        </div>
      </div>
      <div className="relative min-h-0 flex-1 p-3">
        {interactiveTour?.active && activeInteractiveTour && activeInteractiveTour.simulationId === activeSimulationId && <TourCard />}
        <div
          className={`rounded-[28px] ${viewportHighlight.className}`}
          style={viewportHighlight.style}
        >
          <OpenMatSimulationViewport
            activeSimulation={activeSimulation}
            workspaceItems={displayWorkspaceItems}
            figureJson={displayFigureJson}
            surfaceConfig={surfaceConfig}
            plotKind={plotKind}
            setPlotKind={setPlotKind}
            C={C}
            openGrapher={openGrapher}
            authoredElements={displayedSimElements}
            selectedElementId={selectedSimElementId}
            selectedAttachmentId={selectedAttachmentId}
            mateSource={pendingMateSource}
            onSelectElement={(id) => {
              setSelectedSimElementId(id);
              setSelectedAttachmentId("");
              setPendingMateSource(null);
              setSimRightTab("properties");
            }}
            onDoubleSelectElement={openSelectedElementInScratchPad}
            onSelectAttachment={(id) => {
              setSelectedAttachmentId(id);
              setSimRightTab("properties");
            }}
            onCompleteMate={completeMateToAttachment}
            onDragAttachment={dragSimulationAttachment}
            onClearSelection={() => {
              setSelectedSimElementId("");
              setSelectedAttachmentId("");
              setPendingMateSource(null);
            }}
          />
        </div>
      </div>
    </div>
  );
}
