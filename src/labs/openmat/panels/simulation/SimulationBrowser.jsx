import { useStudio } from "../../state/studioContext.js";
import GeometryPanel from "./GeometryPanel.jsx";
import ModelsPanel from "./ModelsPanel.jsx";
import ProjectTreePanel from "./ProjectTreePanel.jsx";

// The left panel: models, project tree or geometry.
export default function SimulationBrowser() {
  const { C, simLeftTab } = useStudio();

  return (
    <div className="flex w-[280px] shrink-0 flex-col border-r" style={{ borderColor: C.border, background: C.surface3 }}>
      <div className="border-b px-4 py-3" style={{ borderColor: C.border }}>
        <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
          {simLeftTab === "models" ? "Simulation Browser" : simLeftTab === "project" ? "Project Tree" : "Geometry Authoring"}
        </div>
        <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
          {simLeftTab === "models"
            ? "Choose guided labs and swap between simulation families."
            : simLeftTab === "project"
              ? "Toggle the support panels you need instead of showing everything at once."
              : "Place simple scene geometry, then convert it into rods, springs, masses, and anchors."}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-3">
        {simLeftTab === "models" ? <ModelsPanel /> : simLeftTab === "project" ? <ProjectTreePanel /> : <GeometryPanel />}
      </div>
    </div>
  );
}
