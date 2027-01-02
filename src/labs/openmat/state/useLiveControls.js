import { useCallback, useEffect } from "react";
import { clampValue } from "../workspace/values.js";

// Sliders and animations: each change runs the script again with the new values.
export function useLiveControls(results, runner) {
  const {
    controlPlayback, controlSpecs, controlValues, controlValuesRef, setControlPlayback, setControlValues,
  } = results;
  const { runCode } = runner;

  const updateControlValue = useCallback((name, nextValue) => {
    const spec = controlSpecs.find((control) => control.name === name);
    if (!spec) return;
    const clamped = clampValue(Number(nextValue), spec.min, spec.max);
    const snapped = spec.step > 0
      ? Number((Math.round((clamped - spec.min) / spec.step) * spec.step + spec.min).toFixed(6))
      : clamped;
    const nextControls = { ...controlValues, [name]: snapped };
    setControlValues(nextControls);
    runCode(nextControls);
  }, [controlSpecs, controlValues, runCode, setControlValues]);

  const toggleAnimatedControl = useCallback((name) => {
    setControlPlayback((current) => ({
      ...current,
      [name]: {
        playing: !(current[name]?.playing ?? false),
      },
    }));
  }, [setControlPlayback]);

  const resetAnimatedControl = useCallback((name) => {
    const spec = controlSpecs.find((control) => control.name === name);
    if (!spec) return;
    const resetValue = spec.defaultValue ?? spec.min;
    const nextControls = { ...controlValuesRef.current, [name]: resetValue };
    setControlPlayback((current) => ({
      ...current,
      [name]: {
        playing: false,
      },
    }));
    setControlValues(nextControls);
    runCode(nextControls);
  }, [controlSpecs, runCode, setControlPlayback, setControlValues]);

  const stepAnimatedControls = useCallback(() => {
    const animatedControls = controlSpecs.filter(
      (control) => control.type === "animate" && controlPlayback[control.name]?.playing,
    );
    if (!animatedControls.length) return;

    const nextControls = { ...controlValuesRef.current };
    const stoppedNames = [];

    animatedControls.forEach((control) => {
      const currentValue = Object.prototype.hasOwnProperty.call(nextControls, control.name)
        ? Number(nextControls[control.name])
        : control.value;
      let nextValue = currentValue + control.step * (control.speed || 1);
      if (nextValue > control.max + 1e-9) {
        if (control.loop) {
          nextValue = control.min;
        } else {
          nextValue = control.max;
          stoppedNames.push(control.name);
        }
      }
      nextControls[control.name] = Number(nextValue.toFixed(6));
    });

    if (stoppedNames.length) {
      setControlPlayback((current) => {
        const next = { ...current };
        stoppedNames.forEach((name) => {
          next[name] = { playing: false };
        });
        return next;
      });
    }

    setControlValues(nextControls);
    runCode(nextControls);
  }, [controlPlayback, controlSpecs, runCode, setControlPlayback, setControlValues]);

  useEffect(() => {
    const hasActiveAnimation = controlSpecs.some(
      (control) => control.type === "animate" && controlPlayback[control.name]?.playing,
    );
    if (!hasActiveAnimation) return undefined;

    const timer = window.setInterval(() => {
      stepAnimatedControls();
    }, 80);

    return () => window.clearInterval(timer);
  }, [controlPlayback, controlSpecs, stepAnimatedControls]);

  return { updateControlValue, toggleAnimatedControl, resetAnimatedControl };
}
