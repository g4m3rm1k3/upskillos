import { C } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";
import ChannelPositions from "./ChannelPositions.jsx";
import TraceLines from "./TraceLines.jsx";

export default function TraceTab() {
  const { blocks, currentChannel, pStats, pointer } = useSim();

  return (
    <div className="trace-area">
      <div className="trace-hdr">
        Program Trace{" "}
        <span style={{ fontFamily: "monospace" }}>
          {currentChannel?.label || "CH1"} BLK {pointer}/
          {blocks.length}
        </span>
        <span
          style={{ fontSize: 9, color: C.txt3, marginLeft: "auto" }}
        >
          {Number(pStats.dist || 0).toFixed(3)}
          {pStats.units === "inch" ? "in" : "mm"} | {Number(pStats.time || 0).toFixed(2)}s
        </span>
      </div>
      <TraceLines />
      <ChannelPositions />
    </div>
  );
}
