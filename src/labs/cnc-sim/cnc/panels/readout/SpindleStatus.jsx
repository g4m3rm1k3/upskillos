import { C } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";

export default function SpindleStatus() {
  const { mach, ms } = useSim();

  return (
    <>
    <div className="sec">Spindle / Feed</div>
    <div className="sgrid">
      <div className="sbox">
        <div className="sbox-l">Spindle</div>
        <div className="sbox-v" style={{ color: C.blue2 }}>
          {ms.rpm} RPM
        </div>
      </div>
      <div className="sbox">
        <div className="sbox-l">Dir</div>
        <div
          className="sbox-v"
          style={{
            color:
              ms.dir === "CW"
                ? C.green2
                : ms.dir === "CCW"
                  ? C.amber2
                  : C.txt3,
          }}
        >
          {ms.dir || "OFF"}
        </div>
      </div>
      <div className="sbox">
        <div className="sbox-l">Feed</div>
        <div className="sbox-v" style={{ color: C.amber2 }}>
          {ms.feed}
        </div>
      </div>
      <div className="sbox">
        <div className="sbox-l">Coolant</div>
        <div
          className="sbox-v"
          style={{ color: ms.coolant ? C.teal : C.txt3 }}
        >
          {ms.coolant ? "ON" : "OFF"}
        </div>
      </div>
    </div>
    {mach.liveTools && (
      <>
        <div className="sec">Live Tool Status</div>
        <div className="sgrid">
          <div className="sbox">
            <div className="sbox-l">LT RPM</div>
            <div className="sbox-v" style={{ color: C.teal }}>
              —
            </div>
          </div>
          <div className="sbox">
            <div className="sbox-l">LT Dir</div>
            <div className="sbox-v" style={{ color: C.txt3 }}>
              —
            </div>
          </div>
        </div>
      </>
    )}
    </>
  );
}
