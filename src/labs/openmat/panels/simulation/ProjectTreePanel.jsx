import { useMemo } from "react";
import { useStudio } from "../../state/studioContext.js";

export default function ProjectTreePanel() {
  const {
    C, activeConstraints, activeSimulation, controlSpecs, derivedMechanicalModel, displayWorkspaceItems,
    liveSimElements, surfaceConfig,
  } = useStudio();
  const simulationTreeItems = useMemo(() => ([
    {
      id: "model",
      title: "Model",
      detail: activeSimulation?.title || "Simulation model",
      lines: [
        "Shared OpenMAT session",
        surfaceConfig ? "3D surface attached" : "Scene viewport active",
        `${liveSimElements.length} authored element${liveSimElements.length === 1 ? "" : "s"}`,
        `${activeConstraints.length} assembly constraint${activeConstraints.length === 1 ? "" : "s"}`,
        `${derivedMechanicalModel.summary.bodyCount} bodies • ${derivedMechanicalModel.summary.springCount} springs`,
      ],
    },
    {
      id: "inputs",
      title: "Inputs",
      detail: `${controlSpecs.length} interactive parameter${controlSpecs.length === 1 ? "" : "s"}`,
      lines: controlSpecs.length
        ? controlSpecs.slice(0, 4).map((control) => `${control.name}: ${control.type}`)
        : ["Run the lab to populate control inputs"],
    },
    {
      id: "solver",
      title: "Solver",
      detail: "Local browser engine",
      lines: [
        "MATLAB-like preprocessing",
        "Numerics + plotting on the same run cycle",
      ],
    },
    {
      id: "results",
      title: "Results",
      detail: `${displayWorkspaceItems.length} workspace variable${displayWorkspaceItems.length === 1 ? "" : "s"}`,
      lines: displayWorkspaceItems.length
        ? displayWorkspaceItems.slice(0, 4).map((item) => `${item.name}: ${item.preview}`)
        : derivedMechanicalModel.workspace.length
          ? derivedMechanicalModel.workspace.slice(0, 4).map((item) => `${item.name}: ${item.value}`)
          : ["No results yet"],
    },
    {
      id: "bridge",
      title: "Bridge",
      detail: "Script + console workflow",
      lines: [
        "Use the lower bridge to edit code",
        "Promote console experiments back into the script",
      ],
    },
  ]), [activeConstraints.length, activeSimulation?.title, controlSpecs, derivedMechanicalModel, displayWorkspaceItems, liveSimElements.length, surfaceConfig]);

  return (
    <div className="space-y-3">
      {simulationTreeItems.map((section) => (
        <div key={section.id} className="rounded-2xl border p-3" style={{ borderColor: C.border, background: C.surface }}>
          <div className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: C.hint }}>
            {section.title}
          </div>
          <div className="mt-1 text-sm font-semibold">{section.detail}</div>
          <div className="mt-2 grid gap-2">
            {section.lines.map((line) => (
              <div key={line} className="rounded-xl border px-3 py-2 text-xs" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                {line}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
