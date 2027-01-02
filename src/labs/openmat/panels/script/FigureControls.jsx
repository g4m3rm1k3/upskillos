import { Pause, Play, RefreshCw } from "lucide-react";
import { useStudio } from "../../state/studioContext.js";

// The sliders and animations a script declared.
export default function FigureControls() {
  const {
    C, controlPlayback, controlSpecs, controlValues, resetAnimatedControl, toggleAnimatedControl,
    updateControlValue,
  } = useStudio();

  return (
    <div
      className="mt-4 rounded-2xl border p-3"
      style={{ borderColor: C.border, background: C.surface2 }}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
          Controls
        </div>
        <div className="text-[11px]" style={{ color: C.muted }}>
          Slider changes rerun the script.
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {controlSpecs.map((control) => {
          const currentValue = Object.prototype.hasOwnProperty.call(controlValues, control.name)
            ? Number(controlValues[control.name])
            : control.value;
          return (
            <div
              key={control.name}
              className="rounded-xl border px-3 py-3"
              style={{ borderColor: C.border, background: C.surface }}
            >
              <div className="mb-2 flex items-center justify-between gap-3">
                <div>
                  <span className="font-mono text-sm font-semibold">{control.name}</span>
                  <div className="text-[11px]" style={{ color: C.muted }}>
                    {control.type === "animate" ? "Animated parameter" : "Interactive parameter"}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {control.type === "animate" && (
                    <>
                      <button
                        type="button"
                        onClick={() => toggleAnimatedControl(control.name)}
                        className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold"
                        style={{
                          borderColor: controlPlayback[control.name]?.playing ? C.blue : C.border,
                          background: C.surface2,
                          color: controlPlayback[control.name]?.playing ? C.blue : C.text,
                        }}
                      >
                        {controlPlayback[control.name]?.playing ? (
                          <Pause className="h-3 w-3" />
                        ) : (
                          <Play className="h-3 w-3" />
                        )}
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
                    </>
                  )}
                  <input
                    type="number"
                    value={currentValue}
                    min={control.min}
                    max={control.max}
                    step={control.step}
                    onChange={(event) => updateControlValue(control.name, event.target.value)}
                    className="w-24 rounded-md border px-2 py-1 text-xs"
                    style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                  />
                </div>
              </div>
              <input
                type="range"
                min={control.min}
                max={control.max}
                step={control.step}
                value={currentValue}
                onChange={(event) => updateControlValue(control.name, event.target.value)}
                className="w-full accent-cyan-500"
              />
              <div className="mt-2 flex items-center justify-between text-[11px]" style={{ color: C.muted }}>
                <span>{control.min}</span>
                <span>
                  step {control.step}
                  {control.type === "animate" ? ` • speed ${control.speed || 1}x` : ""}
                </span>
                <span>{control.max}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
