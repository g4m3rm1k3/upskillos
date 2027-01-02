import { useCallback, useEffect, useMemo, useState } from "react";
import { executeScript } from "../../../engines/openmat/openmatEngine.js";
import { useLocalStorage } from "../../../hooks/useLocalStorage.js";
import { getWorkspaceUnit } from "../data/enrichments.js";
import { listOpenMatExtensions } from "../session/extensions.js";
import { extractNumericValue, findWorkspaceValue } from "../workspace/values.js";

// A simulation's lesson, presets, benchmark checks and parameter studies.
export function useWorkbenchStudies(scripts, layout, results, scene, runner) {
  const { code } = scripts;
  const { setSimRightTab } = layout;
  const { controlSpecs, controlValuesRef, setControlValues, setOutput } = results;
  const {
    activeSimulation, activeSimulationId, activeWorkbenchEnrichment, displayWorkspaceItems,
  } = scene;
  const { runCode } = runner;

  const [workbenchLessonProgress, setWorkbenchLessonProgress] = useLocalStorage("openmat-workbench-lesson-progress", {});
  const [workbenchPresetStore, setWorkbenchPresetStore] = useLocalStorage("openmat-workbench-presets", {});
  const [parameterStudyStore, setParameterStudyStore] = useLocalStorage("openmat-parameter-study-store", {});
  const [benchmarkResults, setBenchmarkResults] = useState([]);
  const [parameterStudyResults, setParameterStudyResults] = useState([]);
  const activeLesson = activeSimulation?.lesson || null;

  const activeLessonStepIndex = Math.min(
    Math.max(Number(workbenchLessonProgress?.[activeSimulationId] ?? 0), 0),
    Math.max((activeLesson?.steps?.length || 1) - 1, 0),
  );

  const activeLessonStep = activeLesson?.steps?.[activeLessonStepIndex] || null;

  const activeCustomPresets = useMemo(
    () => Array.isArray(workbenchPresetStore?.[activeSimulationId]) ? workbenchPresetStore[activeSimulationId] : [],
    [activeSimulationId, workbenchPresetStore],
  );

  const activeWorkbenchPresets = useMemo(
    () => [...(activeWorkbenchEnrichment?.materials || []), ...activeCustomPresets],
    [activeCustomPresets, activeWorkbenchEnrichment],
  );

  const activeParameterStudy = useMemo(
    () => parameterStudyStore?.[activeSimulationId] || {},
    [activeSimulationId, parameterStudyStore],
  );

  const setActiveLessonStep = useCallback((nextIndex) => {
    setWorkbenchLessonProgress((current) => ({
      ...(current && typeof current === "object" ? current : {}),
      [activeSimulationId]: Math.max(0, Number(nextIndex) || 0),
    }));
  }, [activeSimulationId, setWorkbenchLessonProgress]);

  const parameterStudyControls = useMemo(
    () => controlSpecs.filter((control) => typeof control.min === "number" && typeof control.max === "number" && control.type !== "animate"),
    [controlSpecs],
  );

  const numericWorkspaceOutputs = useMemo(
    () => displayWorkspaceItems.filter((item) => typeof extractNumericValue(item.value) === "number"),
    [displayWorkspaceItems],
  );

  const parameterStudyReady = parameterStudyControls.length > 0 && numericWorkspaceOutputs.length > 0;

  useEffect(() => {
    setBenchmarkResults([]);
    setParameterStudyResults([]);
  }, [activeSimulationId]);

  const refreshSimulationModel = useCallback(() => {
    runCode();
    setOutput(`Refreshed ${activeSimulation.title} from the current script, sliders, and scene state.`);
  }, [activeSimulation.title, runCode]);

  const applyWorkbenchPreset = useCallback((preset) => {
    if (!preset?.controlOverrides) return;
    const nextValues = { ...controlValuesRef.current, ...preset.controlOverrides };
    setControlValues(nextValues);
    setSimRightTab("params");
    runCode(nextValues);
    setOutput(`Applied ${preset.label} to ${activeSimulation.title}.`);
  }, [activeSimulation.title, runCode, setControlValues, setSimRightTab]);

  const saveCurrentWorkbenchPreset = useCallback(() => {
    const snapshot = {};
    controlSpecs.forEach((control) => {
      snapshot[control.name] = Object.prototype.hasOwnProperty.call(controlValuesRef.current, control.name)
        ? Number(controlValuesRef.current[control.name])
        : control.value;
    });
    const nextPreset = {
      id: `custom-${Date.now()}`,
      label: `Custom ${activeCustomPresets.length + 1}`,
      description: `Saved from the current ${activeSimulation.title} control state.`,
      controlOverrides: snapshot,
    };
    setWorkbenchPresetStore((current) => ({
      ...(current && typeof current === "object" ? current : {}),
      [activeSimulationId]: [...activeCustomPresets, nextPreset],
    }));
    setOutput(`Saved a custom preset for ${activeSimulation.title}.`);
  }, [activeCustomPresets, activeSimulation.title, activeSimulationId, controlSpecs, setWorkbenchPresetStore]);

  const removeWorkbenchPreset = useCallback((presetId) => {
    setWorkbenchPresetStore((current) => ({
      ...(current && typeof current === "object" ? current : {}),
      [activeSimulationId]: activeCustomPresets.filter((preset) => preset.id !== presetId),
    }));
    setOutput("Removed the custom preset.");
  }, [activeCustomPresets, activeSimulationId, setWorkbenchPresetStore]);

  const runBenchmarkSuite = useCallback(() => {
    const benchmarks = activeWorkbenchEnrichment?.benchmarks || [];
    if (!benchmarks.length) {
      setBenchmarkResults([]);
      setOutput(`No benchmark checks are defined yet for ${activeSimulation.title}.`);
      return;
    }
    const results = benchmarks.map((benchmark) => {
      try {
        const result = executeScript(code, {
          extensions: listOpenMatExtensions(),
          controlValues: { ...controlValuesRef.current, ...(benchmark.controlOverrides || {}) },
        });
        const checks = (benchmark.workspaceExpectations || []).map((expectation) => {
          const actual = findWorkspaceValue(result.workspace, expectation.name);
          const error = actual == null ? null : Math.abs(actual - expectation.expected);
          const pass = actual != null && error <= expectation.tolerance;
          return {
            ...expectation,
            actual,
            error,
            pass,
          };
        });
        return {
          ...benchmark,
          pass: checks.every((item) => item.pass),
          checks,
        };
      } catch (error) {
        return {
          ...benchmark,
          pass: false,
          checks: [],
          error: error.message,
        };
      }
    });
    setBenchmarkResults(results);
    setSimRightTab("results");
    setOutput(`Ran ${results.length} benchmark check${results.length === 1 ? "" : "s"} for ${activeSimulation.title}.`);
  }, [activeSimulation.title, activeWorkbenchEnrichment, code, setSimRightTab]);

  const updateParameterStudyConfig = useCallback((field, value) => {
    setParameterStudyStore((current) => ({
      ...(current && typeof current === "object" ? current : {}),
      [activeSimulationId]: {
        ...(current?.[activeSimulationId] && typeof current[activeSimulationId] === "object" ? current[activeSimulationId] : {}),
        [field]: value,
      },
    }));
  }, [activeSimulationId, setParameterStudyStore]);

  const runParameterStudy = useCallback(() => {
    const studyControlName = activeParameterStudy?.controlName || controlSpecs.find((control) => control.type !== "animate")?.name;
    const studyOutputName = activeParameterStudy?.outputName || displayWorkspaceItems.find((item) => typeof item.value === "number")?.name;
    const sampleCount = Math.max(3, Math.min(9, Number(activeParameterStudy?.sampleCount) || 5));
    const control = controlSpecs.find((entry) => entry.name === studyControlName);
    if (!control || !studyOutputName) {
      setOutput("Choose one numeric control and one numeric output before running a parameter study.");
      return;
    }
    const results = [];
    for (let index = 0; index < sampleCount; index += 1) {
      const value = sampleCount === 1
        ? control.min
        : control.min + ((control.max - control.min) * index) / (sampleCount - 1);
      try {
        const runResult = executeScript(code, {
          extensions: listOpenMatExtensions(),
          controlValues: {
            ...controlValuesRef.current,
            [studyControlName]: Number(value.toFixed(6)),
          },
        });
        const outputValue = findWorkspaceValue(runResult.workspace, studyOutputName);
        results.push({
          controlName: studyControlName,
          controlValue: Number(value.toFixed(6)),
          outputName: studyOutputName,
          outputValue,
          unit: getWorkspaceUnit(activeWorkbenchEnrichment, studyOutputName),
        });
      } catch {
        results.push({
          controlName: studyControlName,
          controlValue: Number(value.toFixed(6)),
          outputName: studyOutputName,
          outputValue: null,
          unit: getWorkspaceUnit(activeWorkbenchEnrichment, studyOutputName),
        });
      }
    }
    setParameterStudyResults(results);
    setSimRightTab("results");
    setOutput(`Ran a ${sampleCount}-point parameter study on ${studyControlName} -> ${studyOutputName}.`);
  }, [activeParameterStudy, activeWorkbenchEnrichment, code, controlSpecs, displayWorkspaceItems, setSimRightTab]);

  return {
    workbenchLessonProgress, setWorkbenchLessonProgress, workbenchPresetStore, setWorkbenchPresetStore,
    parameterStudyStore, setParameterStudyStore, benchmarkResults, parameterStudyResults, activeLesson,
    activeLessonStepIndex, activeLessonStep, activeWorkbenchPresets, activeParameterStudy,
    setActiveLessonStep, parameterStudyControls, numericWorkspaceOutputs, parameterStudyReady,
    refreshSimulationModel, applyWorkbenchPreset, saveCurrentWorkbenchPreset, removeWorkbenchPreset,
    runBenchmarkSuite, updateParameterStudyConfig, runParameterStudy,
  };
}
