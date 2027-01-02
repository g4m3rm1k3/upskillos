import { getWorkbenchEnrichment } from "../../data/enrichments.js";
import { SIMULATION_WORKSPACES } from "../../data/examples.js";
import { useStudio } from "../../state/studioContext.js";

export default function ModelsPanel() {
  const { C, activeSimulation, openSimulationWorkspace, workbenchPresetStore } = useStudio();

  return (
    <div className="space-y-3">
      {SIMULATION_WORKSPACES.map((simulation) => {
        const active = activeSimulation?.id === simulation.id;
        const enrichment = getWorkbenchEnrichment(simulation.id);
        const presetCount = (enrichment?.materials?.length || 0) + ((workbenchPresetStore?.[simulation.id] || []).length);
        const benchmarkCount = enrichment?.benchmarks?.length || 0;
        return (
          <button
            key={simulation.id}
            type="button"
            onClick={() => openSimulationWorkspace(simulation.id)}
            className="block w-full rounded-2xl border px-3 py-3 text-left"
            style={{ borderColor: active ? C.blue : C.border, background: active ? C.surface : C.surface2 }}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="text-sm font-semibold">{simulation.title}</div>
              <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ background: active ? "rgba(23, 105, 209, 0.14)" : C.surface, color: active ? C.blue : C.muted }}>
                {active ? "Loaded" : "Open"}
              </span>
            </div>
            <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
              {simulation.summary}
            </div>
            {(enrichment?.units || enrichment?.startHere?.length || benchmarkCount || presetCount) && (
              <div className="mt-3 flex flex-wrap gap-2">
                {enrichment?.units?.system && (
                  <span className="rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ background: C.surface, color: C.blue }}>
                    {enrichment.units.system}
                  </span>
                )}
                {benchmarkCount > 0 && (
                  <span className="rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ background: C.surface, color: C.text }}>
                    {benchmarkCount} benchmark{benchmarkCount === 1 ? "" : "s"}
                  </span>
                )}
                {presetCount > 0 && (
                  <span className="rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ background: C.surface, color: C.text }}>
                    {presetCount} preset{presetCount === 1 ? "" : "s"}
                  </span>
                )}
              </div>
            )}
            {enrichment?.startHere?.[0] && (
              <div className="mt-3 rounded-xl border px-3 py-2 text-[11px] leading-5" style={{ borderColor: C.border, background: C.surface, color: C.muted }}>
                {enrichment.startHere[0]}
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
