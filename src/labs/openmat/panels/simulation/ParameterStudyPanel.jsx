import { formatUnit, getControlUnit, getWorkspaceUnit } from "../../data/enrichments.js";
import { useStudio } from "../../state/studioContext.js";

// Sweeps one slider and records one output.
export default function ParameterStudyPanel() {
  const {
    C, activeParameterStudy, activeWorkbenchEnrichment, numericWorkspaceOutputs, parameterStudyControls,
    parameterStudyReady, parameterStudyResults, runParameterStudy, updateParameterStudyConfig,
  } = useStudio();

  return (
    <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
      <div className="mb-2 flex items-center justify-between gap-3">
        <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
          Parameter study
        </div>
        <button
          type="button"
          onClick={runParameterStudy}
          disabled={!parameterStudyReady}
          className="rounded-lg border px-3 py-1.5 text-[11px] font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          style={{ borderColor: C.border, background: C.surface2, color: C.text }}
        >
          Run Study
        </button>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="grid gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.hint }}>
            Sweep control
          </span>
          <select
            value={activeParameterStudy?.controlName || parameterStudyControls[0]?.name || ""}
            onChange={(event) => updateParameterStudyConfig("controlName", event.target.value)}
            disabled={!parameterStudyControls.length}
            className="rounded-xl border px-3 py-2 text-sm"
            style={{ borderColor: C.border, background: C.surface2, color: C.text }}
          >
            {!parameterStudyControls.length && <option value="">Run the model to load controls</option>}
            {parameterStudyControls.map((control) => (
              <option key={control.name} value={control.name}>
                {control.name}{formatUnit(getControlUnit(activeWorkbenchEnrichment, control.name))}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.hint }}>
            Track output
          </span>
          <select
            value={activeParameterStudy?.outputName || numericWorkspaceOutputs[0]?.name || ""}
            onChange={(event) => updateParameterStudyConfig("outputName", event.target.value)}
            disabled={!numericWorkspaceOutputs.length}
            className="rounded-xl border px-3 py-2 text-sm"
            style={{ borderColor: C.border, background: C.surface2, color: C.text }}
          >
            {!numericWorkspaceOutputs.length && <option value="">Run the model to load results</option>}
            {numericWorkspaceOutputs.map((item) => (
              <option key={item.name} value={item.name}>
                {item.name}{formatUnit(getWorkspaceUnit(activeWorkbenchEnrichment, item.name))}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 md:col-span-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.hint }}>
            Samples
          </span>
          <input
            type="range"
            min={3}
            max={9}
            step={1}
            value={Math.max(3, Math.min(9, Number(activeParameterStudy?.sampleCount) || 5))}
            onChange={(event) => updateParameterStudyConfig("sampleCount", Number(event.target.value))}
            className="w-full accent-sky-500"
          />
        </label>
      </div>
      {parameterStudyResults.length > 0 && (
        <div className="mt-3 grid gap-2">
          {parameterStudyResults.map((row, index) => (
            <div key={`${row.controlName}-${index}`} className="rounded-xl border px-3 py-2 text-[11px]" style={{ borderColor: C.border, background: C.surface2 }}>
              <div className="font-semibold">
                {row.controlName} = {row.controlValue}{formatUnit(getControlUnit(activeWorkbenchEnrichment, row.controlName))}
              </div>
              <div className="mt-1" style={{ color: C.muted }}>
                {row.outputName}: {row.outputValue == null ? "n/a" : row.outputValue}{formatUnit(row.unit)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
