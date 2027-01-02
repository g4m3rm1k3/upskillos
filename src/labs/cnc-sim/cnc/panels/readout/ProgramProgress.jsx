import { C } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";
import { Readout } from "../readouts.jsx";

export default function ProgramProgress() {
  const { blocks, pStats, pointer } = useSim();

  return (
    <>
    <div className="sec">Progress</div>
    <div className="progbar">
      <div
        className="progfill"
        style={{
          width: `${blocks.length ? Math.round((pointer / blocks.length) * 100) : 0}%`,
        }}
      />
    </div>
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        fontSize: 9,
        color: C.txt3,
        marginTop: 3,
      }}
    >
      <span>
        BLK {pointer} / {blocks.length}
      </span>
      <span>
        {blocks.length
          ? Math.round((pointer / blocks.length) * 100)
          : 0}
        %
      </span>
    </div>
    <div className="sec">Diagnostics</div>
    <Readout label="Rapid">{pStats.rapid}</Readout>
    <Readout label="Linear cut">{pStats.cut}</Readout>
    <Readout label="Arc moves">{pStats.arc}</Readout>
    <Readout label="Est. time">{Number(pStats.time || 0).toFixed(2)}s</Readout>
    <Readout label="Path length">{Number(pStats.dist || 0).toFixed(3)}{pStats.units === "inch" ? "in" : "mm"}</Readout>
    </>
  );
}
