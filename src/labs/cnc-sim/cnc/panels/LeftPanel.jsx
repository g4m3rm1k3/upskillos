import { useSim } from "../state/simContext.js";
import MachineTab from "./machine/MachineTab.jsx";
import JogTab from "./offsets/JogTab.jsx";
import OffsetsTab from "./offsets/OffsetsTab.jsx";
import ReadoutTab from "./readout/ReadoutTab.jsx";
import VariablesTab from "./readout/VariablesTab.jsx";

export default function LeftPanel() {
  const { leftTab, setLeftTab } = useSim();

  return (
    <div className="panel">
      <div className="tabrow">
        {["dro", "mach", "wcs", "jog", "vars"].map((t) => (
          <div
            key={t}
            className={`tab${leftTab === t ? " on" : ""}`}
            onClick={() => setLeftTab(t)}
          >
            {t.toUpperCase()}
          </div>
        ))}
      </div>
      <div className="pscroll">
        {leftTab === "dro" && <ReadoutTab />}

        {leftTab === "mach" && <MachineTab />}

        {leftTab === "wcs" && <OffsetsTab />}

        {leftTab === "jog" && <JogTab />}

        {leftTab === "vars" && <VariablesTab />}
      </div>
    </div>
  );
}
