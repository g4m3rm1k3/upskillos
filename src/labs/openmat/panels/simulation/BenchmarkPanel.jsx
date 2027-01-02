import { formatUnit } from "../../data/enrichments.js";
import { useStudio } from "../../state/studioContext.js";

// Checks the simulation against the enrichment's known answers.
export default function BenchmarkPanel() {
  const { C, activeWorkbenchEnrichment, benchmarkResults, runBenchmarkSuite } = useStudio();

  return (
    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
      <div className="mb-2 flex items-center justify-between gap-3">
        <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
          Benchmark validation
        </div>
        <button
          type="button"
          onClick={runBenchmarkSuite}
          className="rounded-lg border px-3 py-1.5 text-[11px] font-semibold"
          style={{ borderColor: C.border, background: C.surface2, color: C.text }}
        >
          Run Benchmarks
        </button>
      </div>
      {activeWorkbenchEnrichment?.benchmarks?.length ? (
        <div className="space-y-2">
          {activeWorkbenchEnrichment.benchmarks.map((benchmark) => {
            const result = benchmarkResults.find((item) => item.id === benchmark.id);
            const pass = result?.pass;
            return (
              <div key={benchmark.id} className="rounded-xl border px-3 py-3" style={{ borderColor: C.border, background: C.surface2 }}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold">{benchmark.label}</div>
                    <div className="mt-1 text-[11px] leading-5" style={{ color: C.muted }}>
                      {benchmark.description}
                    </div>
                  </div>
                  <span
                    className="rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]"
                    style={{
                      background: pass == null ? C.surface : pass ? "rgba(44, 182, 125, 0.16)" : "rgba(220, 38, 38, 0.16)",
                      color: pass == null ? C.muted : pass ? C.green : C.red,
                    }}
                  >
                    {pass == null ? "Ready" : pass ? "Pass" : "Check"}
                  </span>
                </div>
                {result?.checks?.length > 0 && (
                  <div className="mt-3 grid gap-2">
                    {result.checks.map((check) => (
                      <div key={`${benchmark.id}-${check.name}`} className="rounded-lg border px-3 py-2 text-[11px]" style={{ borderColor: C.border, background: C.surface }}>
                        <div className="font-semibold" style={{ color: check.pass ? C.green : C.text }}>
                          {check.name}
                        </div>
                        <div className="mt-1 leading-5" style={{ color: C.muted }}>
                          expected {check.expected}{formatUnit(check.unit)} +/- {check.tolerance}{formatUnit(check.unit)}; actual {check.actual == null ? "n/a" : check.actual}{formatUnit(check.unit)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {result?.error && (
                  <div className="mt-3 rounded-lg border px-3 py-2 text-[11px]" style={{ borderColor: C.border, background: C.surface, color: C.red }}>
                    {result.error}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-sm" style={{ color: C.muted }}>
          No benchmark checks are defined for this workbench yet.
        </div>
      )}
    </div>
  );
}
