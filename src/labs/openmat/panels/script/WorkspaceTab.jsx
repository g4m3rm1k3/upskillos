import { useMemo } from "react";
import { useStudio } from "../../state/studioContext.js";
import { summarizeMatrix } from "../../workspace/matrixSummary.js";
import { formatValue } from "../../workspace/values.js";

export default function WorkspaceTab() {
  const {
    C, displayWorkspaceItems, exportSelectedVariableCsv, selectedVariable, setSelectedVariable,
  } = useStudio();
  const workspaceOverview = useMemo(() => {
    const bytes = displayWorkspaceItems.reduce((sum, item) => sum + Number(item.bytes || 0), 0);
    const matrixCount = displayWorkspaceItems.filter((item) => Array.isArray(item.value)).length;
    const scalarCount = displayWorkspaceItems.filter((item) => !Array.isArray(item.value)).length;
    return {
      variableCount: displayWorkspaceItems.length,
      matrixCount,
      scalarCount,
      bytes,
    };
  }, [displayWorkspaceItems]);
  const selectedVariableMatrixSummary = useMemo(() => {
    if (!selectedVariable || !Array.isArray(selectedVariable.value)) return null;
    try {
      return summarizeMatrix(selectedVariable.value);
    } catch {
      return null;
    }
  }, [selectedVariable]);

  return (
    <div className="grid gap-3">
      <div
        className="rounded-2xl border p-3"
        style={{ borderColor: C.border, background: C.surface }}
      >
        <div className="mb-2 flex items-center justify-between gap-3">
          <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
            Workspace Overview
          </div>
          <button
            type="button"
            onClick={exportSelectedVariableCsv}
            className="rounded-md border px-2.5 py-1 text-[11px] font-semibold"
            style={{ borderColor: C.border, background: C.surface2, color: C.text }}
          >
            Export Selected CSV
          </button>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            `${workspaceOverview.variableCount} live variable${workspaceOverview.variableCount === 1 ? "" : "s"}`,
            `${workspaceOverview.matrixCount} matrix/array item${workspaceOverview.matrixCount === 1 ? "" : "s"}`,
            `${workspaceOverview.scalarCount} scalar/string item${workspaceOverview.scalarCount === 1 ? "" : "s"}`,
            `${workspaceOverview.bytes} total bytes estimated`,
          ].map((item) => (
            <div
              key={item}
              className="rounded-xl border px-3 py-2 text-xs"
              style={{ borderColor: C.border, background: C.surface2, color: C.muted }}
            >
              {item}
            </div>
          ))}
        </div>
      </div>
      <div
        className="rounded-2xl border p-3"
        style={{ borderColor: C.border, background: C.surface }}
      >
        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
          Workspace
        </div>
        {displayWorkspaceItems.length ? (
          <div className="space-y-2">
            {displayWorkspaceItems.map((item) => {
              const active = selectedVariable?.name === item.name;
              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => setSelectedVariable(item)}
                  className="block w-full rounded-xl border px-3 py-2 text-left"
                  style={{
                    borderColor: active ? C.blue : C.border,
                    background: active ? C.surface2 : C.surface,
                  }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-sm font-semibold">{item.name}</span>
                    <span className="text-[11px]" style={{ color: C.muted }}>
                      {item.size.join("x")}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px]" style={{ color: C.muted }}>
                    {item.className} • {item.bytes} bytes
                  </div>
                  <div className="mt-1 text-xs" style={{ color: C.text }}>
                    {item.preview}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border px-3 py-6 text-center text-sm" style={{ borderColor: C.border, color: C.muted }}>
            Run a script to populate the workspace browser.
          </div>
        )}
      </div>

      {selectedVariable && (
        <div
          className="rounded-2xl border p-3"
          style={{ borderColor: C.border, background: C.surface }}
        >
          <div className="mb-2 flex items-center justify-between gap-3">
            <div className="font-mono text-sm font-semibold">{selectedVariable.name}</div>
            <div className="text-[11px]" style={{ color: C.muted }}>
              {selectedVariable.className}
            </div>
          </div>
          <div className="mb-2 text-[11px]" style={{ color: C.muted }}>
            Size {selectedVariable.size.join(" x ")} • {selectedVariable.bytes} bytes
          </div>
          {selectedVariableMatrixSummary && (
            <div className="mb-3 grid gap-2 sm:grid-cols-2">
              {[
                `rank = ${selectedVariableMatrixSummary.rank}`,
                selectedVariableMatrixSummary.square
                  ? `det = ${selectedVariableMatrixSummary.determinant == null ? "n/a" : Number(selectedVariableMatrixSummary.determinant.toFixed(6))}`
                  : "det = rectangular",
                selectedVariableMatrixSummary.square
                  ? `invertible = ${selectedVariableMatrixSummary.invertible ? "yes" : "no"}`
                  : `nullity = ${selectedVariableMatrixSummary.nullity}`,
                selectedVariableMatrixSummary.square
                  ? `symmetric = ${selectedVariableMatrixSummary.symmetric ? "yes" : "no"}`
                  : `orth cols = ${selectedVariableMatrixSummary.orthBasisColumns}`,
                selectedVariableMatrixSummary.square
                  ? `orthogonal = ${selectedVariableMatrixSummary.orthogonal ? "yes" : "no"}`
                  : `pivot cols = ${selectedVariableMatrixSummary.pivots.map((pivot) => pivot.col + 1).join(", ") || "none"}`,
                selectedVariableMatrixSummary.square
                  ? `cond = ${Number.isFinite(selectedVariableMatrixSummary.condition) ? Number(selectedVariableMatrixSummary.condition.toFixed(4)) : "inf"}`
                  : `null basis = ${selectedVariableMatrixSummary.nullBasisColumns}`,
              ].map((item) => (
                <div
                  key={item}
                  className="rounded-xl border px-3 py-2 text-xs"
                  style={{ borderColor: C.border, background: C.surface2, color: C.muted }}
                >
                  {item}
                </div>
              ))}
            </div>
          )}
          <pre
            className="max-h-[240px] overflow-auto rounded-xl border p-3 text-xs leading-6"
            style={{ borderColor: C.border, background: C.surface2, color: C.text }}
          >
            {formatValue(selectedVariable.value)}
          </pre>
          {selectedVariableMatrixSummary?.rrefMatrix?.length > 0 && (
            <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <div>
                <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                  RREF
                </div>
                <pre
                  className="max-h-[220px] overflow-auto rounded-xl border p-3 text-xs leading-6"
                  style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                >
                  {formatValue(selectedVariableMatrixSummary.rrefMatrix)}
                </pre>
              </div>
              <div>
                <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
                  Row reduction steps
                </div>
                <div className="max-h-[220px] space-y-2 overflow-auto">
                  {(selectedVariableMatrixSummary.rrefSteps.length ? selectedVariableMatrixSummary.rrefSteps : [{ label: "Matrix was already in reduced row echelon form." }])
                    .slice(0, 8)
                    .map((step, index) => (
                      <div
                        key={`${step.label}-${index}`}
                        className="rounded-xl border px-3 py-2 text-xs leading-5"
                        style={{ borderColor: C.border, background: C.surface2, color: C.muted }}
                      >
                        <div className="font-semibold" style={{ color: C.text }}>
                          Step {index + 1}
                        </div>
                        <div>{step.label}</div>
                      </div>
                    ))}
                  {selectedVariableMatrixSummary.rrefSteps.length > 8 && (
                    <div className="rounded-xl border px-3 py-2 text-xs" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                      {selectedVariableMatrixSummary.rrefSteps.length - 8} more elimination step(s) omitted for readability.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
