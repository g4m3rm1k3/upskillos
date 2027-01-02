import { INTERACTION_MODEL_ITEMS, MATLAB_COMPATIBILITY } from "../../data/catalog.js";
import { formatUnit } from "../../data/enrichments.js";
import { getSimulationQuickStart } from "../../simulation/guidedScenes.js";
import { useStudio } from "../../state/studioContext.js";

export default function WorkbenchReferenceTab() {
  const {
    C, activeLesson, activeLessonStep, activeLessonStepIndex, activeSimulation,
    activeWorkbenchEnrichment, controlSpecs, setActiveLessonStep,
  } = useStudio();

  return (
    <div className="grid gap-3">
      <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
          Use this workbench
        </div>
        <div className="grid gap-2">
          {getSimulationQuickStart(activeSimulation, controlSpecs.some((control) => control.type === "animate")).map((item) => (
            <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
              {item}
            </div>
          ))}
        </div>
      </div>
      {activeWorkbenchEnrichment?.units && (
        <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
          <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
            Units and properties
          </div>
          <div className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
            {activeWorkbenchEnrichment.units.system}
          </div>
          {Object.entries(activeWorkbenchEnrichment.units.controls || {}).length > 0 && (
            <div className="mt-3 grid gap-2">
              {Object.entries(activeWorkbenchEnrichment.units.controls).map(([name, unit]) => (
                <div key={name} className="rounded-xl border px-3 py-2 text-[11px]" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                  <span style={{ color: C.text, fontWeight: 600 }}>{name}</span>
                  {formatUnit(unit)}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {activeWorkbenchEnrichment?.materials?.length > 0 && (
        <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
          <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
            Material presets
          </div>
          <div className="grid gap-2">
            {activeWorkbenchEnrichment.materials.map((preset) => (
              <div key={preset.label} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                <div className="font-semibold" style={{ color: C.text }}>{preset.label}</div>
                <div className="mt-1">{preset.description}</div>
              </div>
            ))}
          </div>
        </div>
      )}
      {activeWorkbenchEnrichment?.solver && (
        <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
          <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
            Solver assumptions
          </div>
          <div className="text-sm font-semibold">{activeWorkbenchEnrichment.solver.label}</div>
          <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
            {activeWorkbenchEnrichment.solver.summary}
          </div>
          {activeWorkbenchEnrichment.solver.assumptions?.length > 0 && (
            <div className="mt-3 grid gap-2">
              {activeWorkbenchEnrichment.solver.assumptions.map((item) => (
                <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                  {item}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {activeWorkbenchEnrichment?.benchmarks?.length > 0 && (
        <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
          <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
            Validation benches
          </div>
          <div className="grid gap-2">
            {activeWorkbenchEnrichment.benchmarks.map((benchmark) => (
              <div key={benchmark.id} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                <div className="font-semibold" style={{ color: C.text }}>{benchmark.label}</div>
                <div className="mt-1">{benchmark.description}</div>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
          MATLAB compatibility
        </div>
        <div className="text-xs leading-5" style={{ color: C.muted }}>
          OpenMAT is intentionally MATLAB-like, but it is not a drop-in MATLAB runtime. Use this panel to see where current compatibility is strong and where scripts will likely need rewriting.
        </div>
        <div className="mt-3 grid gap-3">
          {[
            { title: "Works well", items: MATLAB_COMPATIBILITY.worksWell, color: C.green },
            { title: "Works, but differently", items: MATLAB_COMPATIBILITY.different, color: C.blue },
            { title: "Not supported yet", items: MATLAB_COMPATIBILITY.notYet, color: C.red },
            { title: "Rewrite tips", items: MATLAB_COMPATIBILITY.rewriteTips, color: C.amber },
          ].map((section) => (
            <div key={section.title} className="rounded-xl border p-3" style={{ borderColor: C.border, background: C.surface2 }}>
              <div className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: section.color }}>
                {section.title}
              </div>
              <div className="mt-2 grid gap-2">
                {section.items.map((item) => (
                  <div key={item} className="rounded-lg border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface, color: C.muted }}>
                    {item}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      {activeLesson && activeLessonStep && (
        <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
          <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
            Lesson
          </div>
          <div className="text-sm font-semibold">{activeLesson.title}</div>
          <div className="mt-1 text-xs" style={{ color: C.muted }}>
            Step {activeLessonStepIndex + 1} of {activeLesson.steps.length}
          </div>
          <div className="mt-3 rounded-xl border px-3 py-3" style={{ borderColor: C.border, background: C.surface2 }}>
            <div className="text-sm font-semibold">{activeLessonStep.title}</div>
            <div className="mt-1 text-xs leading-6" style={{ color: C.muted }}>
              {activeLessonStep.body}
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveLessonStep(activeLessonStepIndex - 1)}
              disabled={activeLessonStepIndex <= 0}
              className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
              style={{ borderColor: C.border, background: C.surface2, color: activeLessonStepIndex <= 0 ? C.hint : C.text, opacity: activeLessonStepIndex <= 0 ? 0.55 : 1 }}
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => setActiveLessonStep(activeLessonStepIndex + 1)}
              disabled={activeLessonStepIndex >= activeLesson.steps.length - 1}
              className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
              style={{ borderColor: activeLessonStepIndex >= activeLesson.steps.length - 1 ? C.border : C.blue, background: C.surface2, color: activeLessonStepIndex >= activeLesson.steps.length - 1 ? C.hint : C.blue, opacity: activeLessonStepIndex >= activeLesson.steps.length - 1 ? 0.55 : 1 }}
            >
              Next
            </button>
          </div>
        </div>
      )}
      <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
          Interaction model
        </div>
        <div className="grid gap-2">
          {INTERACTION_MODEL_ITEMS.map((item) => (
            <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
              {item}
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
          Learning prompts
        </div>
        <div className="grid gap-2">
          {activeSimulation.prompts.map((item) => (
            <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
              {item}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
