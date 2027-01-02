import { useStudio } from "../../state/studioContext.js";
import BenchmarkPanel from "./BenchmarkPanel.jsx";
import ParameterStudyPanel from "./ParameterStudyPanel.jsx";

export default function SimulationResultsTab() {
  const { C, activeWorkbenchEnrichment, simulationMetricCards } = useStudio();

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
          Solver transparency
        </div>
        {activeWorkbenchEnrichment?.solver ? (
          <div className="space-y-3">
            <div>
              <div className="text-sm font-semibold">{activeWorkbenchEnrichment.solver.label}</div>
              <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                {activeWorkbenchEnrichment.solver.summary}
              </div>
            </div>
            {activeWorkbenchEnrichment.solver.assumptions?.length > 0 && (
              <div className="grid gap-2">
                {activeWorkbenchEnrichment.solver.assumptions.map((item) => (
                  <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                    {item}
                  </div>
                ))}
              </div>
            )}
            {activeWorkbenchEnrichment.solver.outputs?.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {activeWorkbenchEnrichment.solver.outputs.map((item) => (
                  <span key={item} className="rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ background: C.surface2, color: C.text }}>
                    {item}
                  </span>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="text-sm" style={{ color: C.muted }}>
            Run the active workbench to inspect solver assumptions and outputs.
          </div>
        )}
      </div>
      <div className="grid gap-2">
      {simulationMetricCards.length ? simulationMetricCards.map((item) => (
        <div key={item.name} className="rounded-2xl border px-3 py-3" style={{ borderColor: C.border, background: C.surface }}>
          <div className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: C.hint }}>
            {item.name}
          </div>
          <div className="mt-1 text-sm font-semibold">{item.preview}</div>
          <div className="mt-1 text-[11px]" style={{ color: C.muted }}>
            {item.className} • {item.size[0]}×{item.size[1]}
          </div>
        </div>
      )) : (
        <div className="rounded-2xl border p-4 text-sm" style={{ borderColor: C.border, background: C.surface, color: C.muted }}>
          Run the model to populate result cards.
        </div>
      )}
      </div>
      <BenchmarkPanel />
      <ParameterStudyPanel />
    </div>
  );
}
