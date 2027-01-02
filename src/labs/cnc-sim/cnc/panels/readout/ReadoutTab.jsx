import { C, axisColor } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";
import { MiniReadout } from "../readouts.jsx";
import ChannelMonitor from "./ChannelMonitor.jsx";
import ProgramProgress from "./ProgramProgress.jsx";
import SpindleStatus from "./SpindleStatus.jsx";

// Positions and what the machine is doing.
export default function ReadoutTab() {
  const { channelStates, mach, ms } = useSim();

  return (
    <>
      {channelStates.length > 1 && <ChannelMonitor />}
      <div className="sec">Work Position</div>
      {mach.axes.map((ax) => (
        <div className="dro" key={ax}>
          <span className="dro-ax" style={{ color: axisColor(ax) }}>
            {ax}
          </span>
          <span
            className="dro-num"
            style={{ color: ax === "Z" ? C.blue2 : C.txt }}
          >
            {(ms.pos[ax] || 0).toFixed(4)}
          </span>
          <span className="dro-unit">
            {mach.rotary.includes(ax) ? "°" : "mm"}
          </span>
        </div>
      ))}
      <div className="sec">Machine (G53)</div>
      {["X", "Y", "Z"]
        .filter((ax) => mach.axes.includes(ax))
        .map((ax) => (
          <MiniReadout key={ax} label={`M${ax}`}>{(ms.mpos[ax] || 0).toFixed(4)}</MiniReadout>
        ))}
      {mach.subSpindle && (
        <MiniReadout label="SS-Z">0.0000</MiniReadout>
      )}
      <SpindleStatus />
      <ProgramProgress />
    </>
  );
}
