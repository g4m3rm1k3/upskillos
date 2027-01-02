import { Play } from "lucide-react";
import { formatUnit, getControlUnit, getWorkspaceUnit } from "../data/enrichments.js";
import { OpenMatSimulationViewport } from "./OpenMatSimulationViewport.jsx";

export function OpenMatGuidedSimulation({
  simulations,
  activeSimulation,
  onOpenSimulation,
  onRun,
  running,
  controlSpecs,
  controlValues,
  onUpdateControl,
  enrichment,
  workspaceItems,
  metricCards,
  figureJson,
  surfaceConfig,
  plotKind,
  setPlotKind,
  C,
  openGrapher,
  authoredElements,
  onOpenAdvanced,
}) {
  const hasRun = controlSpecs.length > 0 || workspaceItems.length > 0 || Boolean(figureJson || surfaceConfig);
  return (
    <div className="min-h-0 flex-1 overflow-auto p-3 md:p-5" style={{ background: C.surface2 }}>
      <div className="mx-auto max-w-[1500px] space-y-4">
        <div className="rounded-2xl border p-4 md:p-5" style={{ borderColor: C.heroBorder, background: C.heroBg, color: C.heroText }}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl">
              <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.heroMuted }}>Guided simulation</div>
              <div className="mt-1 text-xl font-semibold">Choose a model, run it, then change one input.</div>
              <div className="mt-2 text-sm leading-6" style={{ color: C.heroMuted }}>
                The picture, graph, inputs, and results all come from the same OpenMAT script. You can open the full workbench when you are ready to edit geometry or assembly details.
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenAdvanced}
              className="rounded-lg border px-3 py-2 text-xs font-semibold"
              style={{ borderColor: C.heroBadgeBorder, background: C.heroPillBg, color: C.heroPillText }}
            >
              Open full workbench
            </button>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            {["1. Pick a model", "2. Press Load & Run", "3. Move one slider"].map((step) => (
              <div key={step} className="rounded-xl border px-3 py-2 text-xs font-semibold" style={{ borderColor: C.heroBadgeBorder, background: C.heroPillBg }}>
                {step}
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-4 xl:grid-cols-[260px_minmax(0,1fr)_320px]">
          <section className="rounded-2xl border p-3" style={{ borderColor: C.border, background: C.surface }}>
            <div className="px-1 pb-2 text-xs font-semibold uppercase tracking-[0.16em]" style={{ color: C.hint }}>Models</div>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
              {simulations.map((simulation) => {
                const active = simulation.id === activeSimulation?.id;
                return (
                  <button
                    key={simulation.id}
                    type="button"
                    onClick={() => onOpenSimulation(simulation.id)}
                    className="rounded-xl border px-3 py-3 text-left"
                    style={{ borderColor: active ? C.blue : C.border, background: active ? C.surface2 : C.surface }}
                  >
                    <div className="text-sm font-semibold">{simulation.title}</div>
                    <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>{simulation.summary}</div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="min-h-[520px] rounded-2xl border p-3 md:p-4" style={{ borderColor: C.border, background: C.surface }}>
            <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.16em]" style={{ color: C.hint }}>Current model</div>
                <div className="mt-1 text-lg font-semibold">{activeSimulation?.title || "Choose a model"}</div>
                <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>{activeSimulation?.summary}</div>
              </div>
              <button
                type="button"
                onClick={() => hasRun ? onRun() : onOpenSimulation(activeSimulation.id)}
                disabled={running || !activeSimulation}
                className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                style={{ background: "linear-gradient(135deg, #0f8d85, #1769d1)", borderColor: "transparent" }}
              >
                <Play className="h-3.5 w-3.5" />
                {running ? "Running..." : hasRun ? "Run again" : "Load & Run"}
              </button>
            </div>
            <OpenMatSimulationViewport
              activeSimulation={activeSimulation}
              workspaceItems={workspaceItems}
              figureJson={figureJson}
              surfaceConfig={surfaceConfig}
              plotKind={plotKind}
              setPlotKind={setPlotKind}
              C={C}
              openGrapher={openGrapher}
              authoredElements={authoredElements}
              onSelectElement={() => {}}
              onDoubleSelectElement={() => {}}
              onSelectAttachment={() => {}}
              onCompleteMate={() => {}}
              onClearSelection={() => {}}
              onDragAttachment={() => {}}
            />
          </section>

          <section className="space-y-3">
            <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
              <div className="text-xs font-semibold uppercase tracking-[0.16em]" style={{ color: C.hint }}>Inputs</div>
              {!controlSpecs.length ? (
                <div className="mt-3 rounded-xl border px-3 py-3 text-sm leading-6" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                  Choose a model and press <strong style={{ color: C.text }}>Load & Run</strong>. Its adjustable inputs will appear here with real values and units.
                </div>
              ) : (
                <div className="mt-3 space-y-4">
                  {controlSpecs.map((control) => {
                    const value = Object.prototype.hasOwnProperty.call(controlValues, control.name) ? Number(controlValues[control.name]) : control.value;
                    const unit = getControlUnit(enrichment, control.name);
                    return (
                      <label key={control.name} className="block">
                        <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                          <span className="font-semibold">{control.name}{formatUnit(unit)}</span>
                          <span style={{ color: C.blue }}>{Number(value).toFixed(3).replace(/\.?0+$/, "")}</span>
                        </div>
                        <input
                          type="range"
                          min={control.min}
                          max={control.max}
                          step={control.step || 0.01}
                          value={value}
                          onChange={(event) => onUpdateControl(control.name, event.target.value)}
                          className="w-full accent-sky-500"
                        />
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
            <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
              <div className="text-xs font-semibold uppercase tracking-[0.16em]" style={{ color: C.hint }}>Results</div>
              {!hasRun ? (
                <div className="mt-3 text-sm leading-6" style={{ color: C.muted }}>Results appear after the model runs.</div>
              ) : (
                <div className="mt-3 grid gap-2">
                  {metricCards.slice(0, 6).map((item) => (
                    <div key={item.name} className="rounded-xl border px-3 py-2" style={{ borderColor: C.border, background: C.surface2 }}>
                      <div className="text-[11px]" style={{ color: C.hint }}>{item.name}</div>
                      <div className="mt-1 text-sm font-semibold">{item.preview}{formatUnit(getWorkspaceUnit(enrichment, item.name))}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
