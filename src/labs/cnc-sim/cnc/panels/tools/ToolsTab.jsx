import { C } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";
import ToolCard from "./ToolCard.jsx";
import ToolForm from "./ToolForm.jsx";

export default function ToolsTab() {
  const { exportToolLibrary, importToolLibrary, mach, visibleTools } = useSim();

  return (
    <div className="pscroll">
      <div className="sec">
        Tool Table ({mach.isLathe && !mach.isMill ? "Lathe" : "Mill"}
        {mach.liveTools ? " + Live" : ""})
      </div>
      <div className="btnrow" style={{ marginBottom: 6 }}>
        <button className="btn" onClick={exportToolLibrary}>
          Export Tool JSON
        </button>
        <label className="btn" style={{ cursor: "pointer" }}>
          Import Tool JSON
          <input
            type="file"
            accept=".json"
            style={{ display: "none" }}
            onChange={(e) => importToolLibrary(e.target.files?.[0])}
          />
        </label>
      </div>
      {visibleTools.map(([n, t]) => <ToolCard key={n} n={n} t={t} />)}
      {visibleTools.length === 0 && (
        <div style={{ color: C.txt3, fontSize: 9, padding: "8px 0" }}>
          No {mach.isLathe ? "lathe" : "mill"} tools defined. Add
          tools below.
        </div>
      )}
      <div className="div" />
      <ToolForm />
    </div>
  );
}
