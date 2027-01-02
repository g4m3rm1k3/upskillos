import { CircleHelp, Download, Pencil, Play, RefreshCw, Square, Upload, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { OpenMatTooltip } from "../components/OpenMatTooltip.jsx";
import { normalizeImportedDocuments } from "../session/documents.js";
import { useStudio } from "../state/studioContext.js";

// The top bar: mode, level, session commands and Run.
export default function StudioHeader() {
  const {
    C, activeDocument, activeSimulation, applyMatlabClassroomFixes, backgroundRunner, dataImportRef,
    exportActiveDocument, exportWorkspace, importRef, interfaceLevel, openGrapher, recoverySnapshot,
    renameActiveDocument, resetWorkspace, restoreRecoverySnapshot, runButtonHighlight, runCode, running,
    setActiveSimulationId, setHelpOpen, setInterfaceLevel, setSidebarOpen, setWorkspaceMode, sidebarOpen,
    startInteractiveTour, surfaceConfig, workspaceMode,
  } = useStudio();
  const navigate = useNavigate();

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-2"
      style={{ background: C.surface3, borderColor: C.border }}
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <div
            className="rounded-md px-2 py-1 text-[11px] font-bold uppercase tracking-[0.22em]"
            style={{ background: C.surface2, color: C.blue }}
          >
            OpenMAT
          </div>
          <div className="min-w-0">
            <div className="flex min-w-0 items-center gap-2">
              <div className="truncate text-sm font-semibold">{activeDocument?.name || "untitled.m"}</div>
              <button
                type="button"
                onClick={renameActiveDocument}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold"
                style={{ borderColor: C.border, background: C.surface, color: C.text }}
                title="Rename current script"
              >
                <Pencil className="h-3 w-3" />
                Rename
              </button>
            </div>
            <div className="text-[11px]" style={{ color: C.muted }}>
              Write MATLAB-style code, inspect variables, and explore simulations.
            </div>
          </div>
          <div className="ml-2 inline-flex rounded-lg border p-1" style={{ borderColor: C.border, background: C.surface }}>
            {[
              { id: "script", label: interfaceLevel === "guided" ? "Code" : "Script Mode" },
              { id: "sim", label: interfaceLevel === "guided" ? "Simulations" : "Simulation Mode" },
            ].map((mode) => {
              const active = workspaceMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => {
                    setWorkspaceMode(mode.id);
                    if (mode.id === "sim" && activeSimulation?.id) {
                      setActiveSimulationId(activeSimulation.id);
                    }
                  }}
                  className="rounded-md px-2.5 py-1 text-[11px] font-semibold"
                  style={{
                    background: active ? C.surface2 : "transparent",
                    color: active ? C.text : C.muted,
                  }}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>
          <div className="inline-flex rounded-lg border p-1" style={{ borderColor: C.border, background: C.surface }} aria-label="Interface level">
            {[{ id: "guided", label: "Guided" }, { id: "advanced", label: "Advanced" }].map((level) => {
              const active = interfaceLevel === level.id;
              return (
                <button
                  key={level.id}
                  type="button"
                  onClick={() => setInterfaceLevel(level.id)}
                  className="rounded-md px-2.5 py-1 text-[11px] font-semibold"
                  style={{ background: active ? C.surface2 : "transparent", color: active ? C.text : C.muted }}
                  aria-pressed={active}
                >
                  {level.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        {interfaceLevel === "advanced" && (
          <>
            <button
              type="button"
              onClick={() => startInteractiveTour()}
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
              style={{ borderColor: C.border, background: C.surface, color: C.text }}
              title="Launch the interactive OpenMAT getting-started tour"
            >
              <Play className="h-3.5 w-3.5" />
              Start Tour
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen((value) => !value)}
              className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
              style={{ borderColor: C.border, background: C.surface, color: C.text }}
            >
              {sidebarOpen ? "Hide Browser" : "Show Browser"}
            </button>
            <button
              type="button"
              onClick={exportWorkspace}
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
              style={{ borderColor: C.border, background: C.surface, color: C.text }}
            >
              <Download className="h-3.5 w-3.5" />
              Export Session
            </button>
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
              style={{ borderColor: C.border, background: C.surface, color: C.text }}
            >
              <Upload className="h-3.5 w-3.5" />
              Import Session
            </button>
            <button
              type="button"
              onClick={exportActiveDocument}
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
              style={{ borderColor: C.border, background: C.surface, color: C.text }}
            >
              <Download className="h-3.5 w-3.5" />
              Export .m
            </button>
            <button
              type="button"
              onClick={() => dataImportRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
              style={{ borderColor: C.border, background: C.surface, color: C.text }}
            >
              <Upload className="h-3.5 w-3.5" />
              Import .m / CSV
            </button>
            <button
              type="button"
              onClick={applyMatlabClassroomFixes}
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
              style={{ borderColor: C.border, background: C.surface, color: C.text }}
              title="Normalize common pasted MATLAB or ZyBooks syntax before running it in OpenMAT"
            >
              <Pencil className="h-3.5 w-3.5" />
              Fix MATLAB
            </button>
            {normalizeImportedDocuments(recoverySnapshot?.documents) && (
              <button
                type="button"
                onClick={restoreRecoverySnapshot}
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                style={{ borderColor: C.border, background: C.surface, color: C.text }}
                title={recoverySnapshot?.reason ? `Restore: ${recoverySnapshot.reason}` : "Restore last snapshot"}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Restore
              </button>
            )}
            <button
              type="button"
              onClick={resetWorkspace}
              className="inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold"
              style={{ background: C.surface, borderColor: C.border, color: C.text }}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reset
            </button>
            {surfaceConfig && (
              <button
                type="button"
                onClick={() => openGrapher(surfaceConfig)}
                className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                style={{ borderColor: C.border, background: C.surface, color: C.text }}
              >
                Separate 3D
              </button>
            )}
          </>
        )}
        <button
          type="button"
          onClick={() => setHelpOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
          style={{ borderColor: C.border, background: C.surface, color: C.text }}
          title="Open OpenMAT help"
        >
          <CircleHelp className="h-3.5 w-3.5" />
          Help
        </button>
        <OpenMatTooltip content={workspaceMode === "sim" ? "Run the current workbench model. Static workbenches use Run plus sliders instead of a Play button." : "Run the current OpenMAT script and refresh the figure, workspace, and console."}>
          <button
            type="button"
            onClick={running ? () => backgroundRunner.stop() : () => runCode()}
            title={running ? "Stop the script that is running" : undefined}
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50 ${runButtonHighlight.className}`}
            style={{ background: running ? "linear-gradient(135deg, #b4233a, #c2410c)" : "linear-gradient(135deg, #0f8d85, #1769d1)", borderColor: "transparent", ...runButtonHighlight.style }}
          >
            {running ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {running ? "Stop" : "Run"}
          </button>
        </OpenMatTooltip>
        <button
          type="button"
          onClick={() => navigate("/")}
          className="inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold"
          style={{ borderColor: C.border, background: C.surface, color: C.text }}
          title="Close OpenMAT"
        >
          <X className="h-3.5 w-3.5" />
          Close
        </button>
      </div>
    </div>
  );
}
