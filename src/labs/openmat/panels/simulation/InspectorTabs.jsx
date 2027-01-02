import { AlertCircle, Cpu, LineChart, Pencil, Rows3, Sigma } from "lucide-react";
import { useStudio } from "../../state/studioContext.js";

export default function InspectorTabs() {
  const { C, activeInteractiveTourTarget, setSimRightTab, simRightTab } = useStudio();

  return (
    <div className="flex w-14 shrink-0 flex-col border-l" style={{ borderColor: C.border, background: C.surface3 }}>
      {[
        { id: "params", label: "Params", icon: Cpu },
        { id: "properties", label: "Properties", icon: Pencil },
        { id: "assembly", label: "Assembly", icon: Rows3 },
        { id: "results", label: "Results", icon: LineChart },
        { id: "console", label: "Console", icon: Rows3 },
        { id: "workspace", label: "Workspace", icon: Sigma },
        { id: "reference", label: "Reference", icon: AlertCircle },
      ].map((tab) => {
        const Icon = tab.icon;
        const active = simRightTab === tab.id;
        const isTourTarget = tab.id === "params" && activeInteractiveTourTarget === "tour-params";
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSimRightTab((current) => current === tab.id ? "" : tab.id)}
            className={`m-2 inline-flex h-10 items-center justify-center rounded-xl border ${isTourTarget ? "animate-pulse" : ""}`}
            style={{
              borderColor: isTourTarget ? C.blue : active ? C.blue : C.border,
              background: active ? C.surface2 : C.surface,
              color: active || isTourTarget ? C.blue : C.muted,
              ...(isTourTarget
                ? {
                    boxShadow: `0 0 0 2px rgba(99, 184, 255, 0.45), 0 0 28px rgba(99, 184, 255, 0.2)`,
                  }
                : {}),
            }}
            title={tab.label}
          >
            <Icon className="h-4 w-4" />
          </button>
        );
      })}
    </div>
  );
}
