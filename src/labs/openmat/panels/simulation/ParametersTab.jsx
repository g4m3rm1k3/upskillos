import { Pause, Play, RefreshCw } from "lucide-react";
import { formatUnit, getControlUnit, getPropertyFieldUnit } from "../../data/enrichments.js";
import { getSimulationPropertyValue, getSimulationRoleMeta } from "../../simulation/elementProperties.js";
import { getSimulationQuickStart } from "../../simulation/guidedScenes.js";
import { useStudio } from "../../state/studioContext.js";

export default function ParametersTab() {
  const {
    C, activeInteractiveTourTarget, activeSimulation, activeWorkbenchEnrichment, activeWorkbenchPresets,
    applyWorkbenchPreset, controlPlayback, controlSpecs, controlValues, removeWorkbenchPreset,
    resetAnimatedControl, saveCurrentWorkbenchPreset, selectedControlsHighlight, selectedSimElement,
    selectedSimElementSliderControls, toggleAnimatedControl, updateControlValue,
    updateSelectedSimulationSliderValue,
  } = useStudio();

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
          Use this workbench
        </div>
        <div className="grid gap-2">
          {getSimulationQuickStart(activeSimulation, controlSpecs.some((control) => control.type === "animate")).slice(0, 2).map((item) => (
            <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
              {item}
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
        <div className="text-sm font-semibold">{activeSimulation.title}</div>
        <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
          {activeSimulation.summary}
        </div>
      </div>
      {activeWorkbenchEnrichment?.startHere?.length > 0 && (
        <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
          <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
            Start Here
          </div>
          <div className="grid gap-2">
            {activeWorkbenchEnrichment.startHere.map((item) => (
              <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                {item}
              </div>
            ))}
          </div>
        </div>
      )}
      {activeWorkbenchEnrichment?.units && (
        <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
          <div className="mb-1 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
            Units
          </div>
          <div className="text-xs leading-5" style={{ color: C.muted }}>
            {activeWorkbenchEnrichment.units.system}
          </div>
        </div>
      )}
      {activeWorkbenchPresets.length > 0 && (
        <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
          <div className="mb-2 flex items-center justify-between gap-3">
            <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
              Materials & Presets
            </div>
            <button
              type="button"
              onClick={saveCurrentWorkbenchPreset}
              className="rounded-lg border px-2.5 py-1 text-[11px] font-semibold"
              style={{ borderColor: C.border, background: C.surface2, color: C.text }}
            >
              Save Current
            </button>
          </div>
          <div className="grid gap-2">
            {activeWorkbenchPresets.map((preset) => {
              const isCustom = String(preset.id || "").startsWith("custom-");
              return (
                <div key={preset.id || preset.label} className="rounded-xl border px-3 py-3" style={{ borderColor: C.border, background: C.surface2 }}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold">{preset.label}</div>
                      <div className="mt-1 text-[11px] leading-5" style={{ color: C.muted }}>
                        {preset.description}
                      </div>
                    </div>
                    {isCustom && (
                      <button
                        type="button"
                        onClick={() => removeWorkbenchPreset(preset.id)}
                        className="rounded-lg border px-2 py-1 text-[11px] font-semibold"
                        style={{ borderColor: C.border, background: C.surface, color: C.red }}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => applyWorkbenchPreset(preset)}
                    className="mt-3 w-full rounded-lg border px-3 py-2 text-xs font-semibold"
                    style={{ borderColor: C.border, background: C.surface, color: C.text }}
                  >
                    Apply Preset
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {!controlSpecs.some((control) => control.type === "animate") && (
        <div className="rounded-2xl border p-4 text-xs leading-5" style={{ borderColor: C.border, background: C.surface, color: C.muted }}>
          This workbench is a static analysis setup, so there is no Play button here. Use <span style={{ color: C.text, fontWeight: 700 }}>Run</span> once, then adjust the sliders to refresh the model.
        </div>
      )}
      {selectedSimElementSliderControls.length > 0 && (
        <div
          className={`rounded-2xl border p-4 ${selectedControlsHighlight.className}`}
          style={{ borderColor: C.border, background: C.surface, ...selectedControlsHighlight.style }}
        >
          <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
            Selected Part Controls
          </div>
          <div className="text-[11px] leading-5" style={{ color: C.muted }}>
            Slider-ready properties from the selected simulation object appear here automatically.
          </div>
        </div>
      )}
      {controlSpecs.map((control) => {
        const currentValue = Object.prototype.hasOwnProperty.call(controlValues, control.name)
          ? Number(controlValues[control.name])
          : control.value;
        const controlUnit = getControlUnit(activeWorkbenchEnrichment, control.name);
        return (
          <div key={control.name} className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
            <div className="mb-2 flex items-center justify-between gap-3">
              <div>
                <div className="font-mono text-sm font-semibold">{control.name}</div>
                <div className="text-[11px]" style={{ color: C.muted }}>
                  {control.type === "animate" ? "Animated driver" : "Interactive input"}
                  {formatUnit(controlUnit)}
                </div>
              </div>
              <div className="text-xs font-semibold" style={{ color: C.blue }}>
                {Number(currentValue).toFixed(3).replace(/\.?0+$/, "")}
                {formatUnit(controlUnit)}
              </div>
            </div>
            <input
              type="range"
              min={control.min}
              max={control.max}
              step={control.step || 0.01}
              value={currentValue}
              onChange={(event) => updateControlValue(control.name, event.target.value)}
              className="w-full accent-sky-500"
            />
            <div className="mt-2 flex items-center justify-between text-[11px]" style={{ color: C.muted }}>
              <span>{control.min}{formatUnit(controlUnit)}</span>
              <span>step {control.step}{formatUnit(controlUnit)}</span>
              <span>{control.max}{formatUnit(controlUnit)}</span>
            </div>
            {control.type === "animate" && (
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleAnimatedControl(control.name)}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold ${activeInteractiveTourTarget === "tour-play" ? "animate-pulse" : ""}`}
                  style={{
                    borderColor: controlPlayback[control.name]?.playing ? C.blue : C.border,
                    background: C.surface2,
                    color: controlPlayback[control.name]?.playing ? C.blue : C.text,
                    ...(activeInteractiveTourTarget === "tour-play"
                      ? {
                          borderColor: C.blue,
                          boxShadow: `0 0 0 2px rgba(99, 184, 255, 0.45), 0 0 28px rgba(99, 184, 255, 0.2)`,
                        }
                      : {}),
                  }}
                >
                  {controlPlayback[control.name]?.playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                  {controlPlayback[control.name]?.playing ? "Pause" : "Play"}
                </button>
                <button
                  type="button"
                  onClick={() => resetAnimatedControl(control.name)}
                  className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold"
                  style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                >
                  <RefreshCw className="h-3 w-3" />
                  Reset
                </button>
              </div>
            )}
          </div>
        );
      })}
      {selectedSimElementSliderControls.map((control) => {
        const currentValue = Number(getSimulationPropertyValue(selectedSimElement, control.field) || 0);
        const controlUnit = getPropertyFieldUnit(control);
        return (
          <div key={`${selectedSimElement?.id}-${control.field}`} className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
            <div className="mb-2 flex items-center justify-between gap-3">
              <div>
                <div className="font-mono text-sm font-semibold">{control.label}</div>
                <div className="text-[11px]" style={{ color: C.muted }}>
                  {getSimulationRoleMeta(selectedSimElement?.role).label} property{formatUnit(controlUnit)}
                </div>
              </div>
              <div className="text-xs font-semibold" style={{ color: C.blue }}>
                {Number(currentValue).toFixed(3).replace(/\.?0+$/, "")}
                {formatUnit(controlUnit)}
              </div>
            </div>
            <input
              type="range"
              min={control.min}
              max={control.max}
              step={control.step || 0.01}
              value={currentValue}
              onChange={(event) => updateSelectedSimulationSliderValue(control.field, event.target.value, control)}
              className="w-full accent-sky-500"
            />
            <div className="mt-2 flex items-center justify-between text-[11px]" style={{ color: C.muted }}>
              <span>{control.min}{formatUnit(controlUnit)}</span>
              <span>step {control.step}{formatUnit(controlUnit)}</span>
              <span>{control.max}{formatUnit(controlUnit)}</span>
            </div>
          </div>
        );
      })}
      {!controlSpecs.length && !selectedSimElementSliderControls.length && (
        <div className="rounded-2xl border p-4 text-sm" style={{ borderColor: C.border, background: C.surface, color: C.muted }}>
          Run the current model to populate interactive parameters.
        </div>
      )}
    </div>
  );
}
