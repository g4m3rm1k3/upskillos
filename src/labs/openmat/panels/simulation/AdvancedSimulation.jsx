import { Pencil, Rows3, Waves } from "lucide-react";
import PaneDivider from "../../components/PaneDivider.jsx";
import { useStudio } from "../../state/studioContext.js";
import InspectorTabs from "./InspectorTabs.jsx";
import SimulationBrowser from "./SimulationBrowser.jsx";
import SimulationEditor from "./SimulationEditor.jsx";
import SimulationInspector from "./SimulationInspector.jsx";
import SimulationStage from "./SimulationStage.jsx";

// Simulation mode with every panel: models, editor, viewport and inspector.
export default function AdvancedSimulation() {
  const { C, startSimEditorDrag, setSimLeftTab, simLeftTab, simRightTab } = useStudio();

  return (
    <div className="flex min-h-0 flex-1">
      <div className="flex w-14 shrink-0 flex-col border-r" style={{ borderColor: C.border, background: C.surface3 }}>
        {[
          { id: "models", label: "Models", icon: Waves },
          { id: "project", label: "Project", icon: Rows3 },
          { id: "geometry", label: "Geometry", icon: Pencil },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = simLeftTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSimLeftTab((current) => current === tab.id ? "" : tab.id)}
              className="m-2 inline-flex h-10 items-center justify-center rounded-xl border"
              style={{ borderColor: active ? C.blue : C.border, background: active ? C.surface2 : C.surface, color: active ? C.blue : C.muted }}
              title={tab.label}
            >
              <Icon className="h-4 w-4" />
            </button>
          );
        })}
      </div>

      {simLeftTab && <SimulationBrowser />}

      <div className="flex min-w-0 flex-1">
        <SimulationEditor />

        <PaneDivider onMouseDown={startSimEditorDrag} title="Drag to resize editor and viewport" />

        <SimulationStage />
      </div>

      {simRightTab && <SimulationInspector />}

      <InspectorTabs />
    </div>
  );
}
