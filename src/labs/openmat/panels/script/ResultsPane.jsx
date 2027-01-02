import { Cpu, LineChart, Rows3, Sigma, Waves } from "lucide-react";
import { useStudio } from "../../state/studioContext.js";
import ConsoleTab from "./ConsoleTab.jsx";
import FigureTab from "./FigureTab.jsx";
import ReferenceTab from "./ReferenceTab.jsx";
import WorkspaceTab from "./WorkspaceTab.jsx";

// The right pane: figure, console, workspace and reference.
export default function ResultsPane() {
  const {
    C, interfaceLevel, normalizedPreview, rightPaneCssWidth, setWorkspaceTab, workspaceTab,
  } = useStudio();
  const workspaceTabs = [
    { id: "plot", label: "Figure", icon: LineChart },
    { id: "console", label: "Console", icon: Rows3 },
    { id: "workspace", label: "Workspace", icon: Waves },
    ...(interfaceLevel === "advanced" ? [
      { id: "reference", label: "Reference", icon: Sigma },
      { id: "normalized", label: "Normalized", icon: Cpu },
    ] : []),
  ];

  return (
    <div
      className="flex min-h-[420px] w-full min-w-0 shrink-0 flex-col border-t lg:min-h-0 lg:w-[var(--right-pane-width)] lg:border-t-0"
      style={{
        borderColor: C.border,
        background: C.surface2,
        "--right-pane-width": rightPaneCssWidth,
      }}
    >
      <div
        className="flex items-center gap-1 border-b px-3 py-2"
        style={{ borderColor: C.border }}
      >
        {workspaceTabs.map((tab) => {
          const Icon = tab.icon;
          const active = workspaceTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setWorkspaceTab(tab.id)}
              className="inline-flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-semibold"
              style={{
                background: active ? C.surface : "transparent",
                color: active ? C.text : C.muted,
                border: active ? `1px solid ${C.border}` : "1px solid transparent",
              }}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="min-h-0 flex-1 overflow-auto p-3">
        {workspaceTab === "plot" && <FigureTab />}

          {workspaceTab === "console" && <ConsoleTab />}

        {workspaceTab === "workspace" && <WorkspaceTab />}

        {workspaceTab === "reference" && <ReferenceTab />}

        {workspaceTab === "normalized" && (
          <pre
            className="max-h-full overflow-auto rounded-2xl border p-4 text-xs leading-6"
            style={{ borderColor: C.border, background: C.surface, color: C.text }}
          >
            {normalizedPreview || "Run a script to inspect the normalized form."}
          </pre>
        )}
      </div>
    </div>
  );
}
