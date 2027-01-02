import { describeConstraint } from "../../simulation/constraints.js";
import { useStudio } from "../../state/studioContext.js";

export default function AssemblyTab() {
  const { C, activeConstraints, deleteConstraint, derivedMechanicalModel, liveSimElements } = useStudio();

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
          Constraint Summary
        </div>
        <div className="grid gap-2">
          {[
            `${activeConstraints.length} saved constraint${activeConstraints.length === 1 ? "" : "s"}`,
            `${derivedMechanicalModel.summary.supportCount} supports / anchors`,
            `${derivedMechanicalModel.summary.springCount} springs`,
          ].map((item) => (
            <div key={item} className="rounded-xl border px-3 py-2 text-xs" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
              {item}
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
          Constraints
        </div>
        <div className="mb-3 text-[11px] leading-5" style={{ color: C.muted }}>
          Mates created from attachment points are stored here as assembly relationships for this workbench.
        </div>
        {activeConstraints.length ? (
          <div className="grid gap-2">
            {activeConstraints.map((constraint) => (
              <div key={constraint.id} className="rounded-xl border px-3 py-3" style={{ borderColor: C.border, background: C.surface2 }}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold" style={{ color: C.text }}>
                      {describeConstraint(constraint, liveSimElements)}
                    </div>
                    <div className="mt-1 text-[11px] leading-5" style={{ color: C.muted }}>
                      {`${constraint.sourceAttachmentId} -> ${constraint.targetAttachmentId}`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteConstraint(constraint.id)}
                    className="rounded-lg border px-2.5 py-1 text-xs font-semibold"
                    style={{ borderColor: C.border, background: C.surface, color: C.text }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border px-3 py-3 text-sm leading-6" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
            Select a part, choose an attachment point, then use <span style={{ color: C.text, fontWeight: 700 }}>Start Mate</span> to create a saved assembly constraint.
          </div>
        )}
      </div>
    </div>
  );
}
