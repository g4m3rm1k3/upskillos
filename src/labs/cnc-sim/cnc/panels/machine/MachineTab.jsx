import { MACHINE_DEFINITIONS } from "../../../../../engines/cnc/CNCEngine.js";
import { engineDefToMachCfg } from "../../sim/engineBridge.js";
import { C } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";
import { MiniReadout } from "../readouts.jsx";
import ControlBehavior from "./ControlBehavior.jsx";
import FixturesSection from "./FixturesSection.jsx";
import MachineBuilder from "./MachineBuilder.jsx";
import StockSection from "./StockSection.jsx";

export default function MachineTab() {
  const { mach, machDefId, setMach, setMachDefId } = useSim();

  return (
    <>
      <div className="sec">Machine Definition</div>
      <select
        value={machDefId}
        onChange={(e) => {
          setMachDefId(e.target.value);
          const def = MACHINE_DEFINITIONS[e.target.value];
          setMach(engineDefToMachCfg(def));
        }}
        style={{ width: "100%", marginBottom: 8 }}
      >
        {Object.entries(MACHINE_DEFINITIONS).map(([k, v]) => (
          <option key={k} value={k}>
            {v.label}
          </option>
        ))}
      </select>

      {MACHINE_DEFINITIONS[machDefId]?.channels?.length > 1 && (
        <div style={{ marginBottom: 8 }}>
          <div className="sec">Channels</div>
          {MACHINE_DEFINITIONS[machDefId].channels.map((ch, i) => (
            <MiniReadout key={i} label={ch.tag || `CH${i + 1}`}>{ch.label}</MiniReadout>
          ))}
        </div>
      )}
      <ControlBehavior />
      <div className="div" />
      <MachineBuilder />
      <div className="div" />
      <div className="sec">Active Config</div>
      <div
        style={{
          fontSize: 9,
          color: C.txt3,
          lineHeight: 1.9,
          fontFamily: "monospace",
        }}
      >
        {`Axes: ${mach.axes?.join(" ") || ""}\nRotary: ${mach.rotary?.join(" ") || "none"}\nBed: ${mach.bedType || "?"}\nTurret: ${mach.turret || "?"}\nLive: ${mach.liveTools ? "YES" : "no"}\nSub-Sp: ${mach.subSpindle ? "YES" : "no"}\n2nd Turret: ${mach.turret2 ? "YES" : "no"}`}
      </div>
      <div className="div" />
      <StockSection />
      <div className="div" />
      <FixturesSection />
    </>
  );
}
