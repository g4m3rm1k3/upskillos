import { useStudio } from "../../state/studioContext.js";
import AssemblyTab from "./AssemblyTab.jsx";
import CommandBridgeTab from "./CommandBridgeTab.jsx";
import ParametersTab from "./ParametersTab.jsx";
import PropertiesTab from "./PropertiesTab.jsx";
import SimulationResultsTab from "./SimulationResultsTab.jsx";
import VariablesTab from "./VariablesTab.jsx";
import WorkbenchReferenceTab from "./WorkbenchReferenceTab.jsx";

// The right panel: one of the tabs below.
export default function SimulationInspector() {
  const { C, simRightTab } = useStudio();

  return (
    <div className="flex w-[340px] shrink-0 flex-col border-l" style={{ borderColor: C.border, background: C.surface2 }}>
      <div className="border-b px-4 py-3" style={{ borderColor: C.border }}>
        <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
          {simRightTab === "params" ? "Parameters" : simRightTab === "results" ? "Results" : simRightTab === "assembly" ? "Assembly" : simRightTab === "console" ? "Console" : simRightTab === "workspace" ? "Workspace" : simRightTab === "properties" ? "Properties" : "Reference"}
        </div>
        <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
          Toggle only the panel you need while keeping the editor and viewport side by side.
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-3">
        {simRightTab === "params" && <ParametersTab />}

        {simRightTab === "results" && <SimulationResultsTab />}

        {simRightTab === "assembly" && <AssemblyTab />}

        {simRightTab === "console" && <CommandBridgeTab />}

        {simRightTab === "workspace" && <VariablesTab />}

        {simRightTab === "properties" && <PropertiesTab />}

        {simRightTab === "reference" && <WorkbenchReferenceTab />}
      </div>
    </div>
  );
}
