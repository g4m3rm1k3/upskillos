import { useSim } from "../state/simContext.js";
import DrawTab from "./draw/DrawTab.jsx";
import CodeTab from "./program/CodeTab.jsx";
import ProgramsTab from "./program/ProgramsTab.jsx";
import SetupTab from "./program/SetupTab.jsx";
import TraceTab from "./program/TraceTab.jsx";
import ToolsTab from "./tools/ToolsTab.jsx";

export default function RightPanel() {
  const { rightTab, setRightTab } = useSim();

  return (
    <div className="panel panel-r" style={{ minWidth: 0 }}>
      <div className="tabrow">
        {["trace", "code", "progs", "tools", "draw", "setup"].map((t) => (
          <div
            key={t}
            className={`tab${rightTab === t ? " on" : ""}`}
            onClick={() => setRightTab(t)}
          >
            {t.toUpperCase()}
          </div>
        ))}
      </div>

      {rightTab === "trace" && <TraceTab />}

      {rightTab === "tools" && <ToolsTab />}

      {rightTab === "draw" && <DrawTab />}

      {rightTab === "code" && <CodeTab />}

      {rightTab === "progs" && <ProgramsTab />}

      {rightTab === "setup" && <SetupTab />}
    </div>
  );
}
