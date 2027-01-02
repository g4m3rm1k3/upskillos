import { useMemo } from "react";
import { getWorkbenchEnrichment } from "../../data/enrichments.js";
import { SIMULATION_WORKSPACES } from "../../data/examples.js";
import { useStudio } from "../../state/studioContext.js";

export default function BenchmarksTab() {
  const { C, openSimulationWorkspace } = useStudio();
  const benchmarkShowcases = useMemo(
    () =>
      SIMULATION_WORKSPACES
        .filter((workspace) => getWorkbenchEnrichment(workspace.id)?.benchmarks?.length)
        .map((workspace) => ({
          id: workspace.id,
          title: workspace.title,
          summary: workspace.summary,
          benchmarkCount: getWorkbenchEnrichment(workspace.id)?.benchmarks?.length || 0,
          solverLabel: getWorkbenchEnrichment(workspace.id)?.solver?.label || "Guided workbench",
        })),
    [],
  );

  return (
    <div className="space-y-3">
      <div
        className="rounded-2xl border p-4 text-sm leading-6"
        style={{ borderColor: C.border, background: C.surface }}
      >
        <div className="mb-2 font-semibold">Benchmark-backed workbenches</div>
        <div style={{ color: C.muted }}>
          These benches have solver notes, benchmark checks, and guided presets. They are the fastest way to show that OpenMAT is not just a toy script editor.
        </div>
      </div>
      <div className="grid gap-3">
        {benchmarkShowcases.map((bench) => (
          <div
            key={bench.id}
            className="rounded-2xl border p-4"
            style={{ borderColor: C.border, background: C.surface }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-semibold">{bench.title}</div>
                <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                  {bench.summary}
                </div>
              </div>
              <span
                className="rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]"
                style={{ background: C.surface2, color: C.text }}
              >
                {bench.benchmarkCount} checks
              </span>
            </div>
            <div className="mt-3 text-[11px]" style={{ color: C.muted }}>
              {bench.solverLabel}
            </div>
            <button
              type="button"
              onClick={() => openSimulationWorkspace(bench.id)}
              className="mt-3 w-full rounded-lg border px-3 py-2 text-xs font-semibold"
              style={{ borderColor: C.border, background: C.surface2, color: C.text }}
            >
              Open Workbench
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
