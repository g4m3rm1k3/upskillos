import { C } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";
import { Readout } from "../readouts.jsx";

export default function VariablesTab() {
  const { mach, ms } = useSim();

  return (
    <>
      <div className="sec">Macro Variables</div>
      {Object.entries(ms.vars || {}).length ? (
        Object.entries(ms.vars).map(([k, v]) => (
          <Readout key={k} label={`#${k}`}>{typeof v === "number" ? v.toFixed(4) : v}</Readout>
        ))
      ) : (
        <div style={{ color: C.txt3, fontSize: 9 }}>
          No variables set
        </div>
      )}
      <div className="div" />
      <div className="sec">System Variables</div>
      {mach.axes.map((ax, i) => (
        <Readout key={ax} label={`#${5041 + i} ${ax}`}>{(ms.pos[ax] || 0).toFixed(4)}</Readout>
      ))}
      <Readout label="#_DATE">{new Date().toLocaleDateString()}</Readout>
      <Readout label="#_TIME">{new Date().toLocaleTimeString()}</Readout>
    </>
  );
}
