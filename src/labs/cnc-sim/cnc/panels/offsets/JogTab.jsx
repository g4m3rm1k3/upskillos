import { C } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";
import { MiniReadout } from "../readouts.jsx";

export default function JogTab() {
  const {
    feedOvr, jog, jogAxis, jogStep, mach, ms, rpmOvr, setFeedOvr, setJogAxis, setJogStep, setMs,
    setRpmOvr,
  } = useSim();

  return (
    <>
      <div className="sec">Jog / MPG</div>
      <div className="lbl">Axis</div>
      <div
        style={{
          display: "flex",
          gap: 3,
          marginBottom: 8,
          flexWrap: "wrap",
        }}
      >
        {mach.axes.map((ax) => (
          <button
            key={ax}
            className={`btn${jogAxis === ax ? " btn-bl" : ""}`}
            style={{ flex: 1, minWidth: 32 }}
            onClick={() => setJogAxis(ax)}
          >
            {ax}
          </button>
        ))}
      </div>
      <div className="lbl">Increment</div>
      <div
        style={{
          display: "flex",
          gap: 3,
          marginBottom: 8,
          flexWrap: "wrap",
        }}
      >
        {[0.001, 0.01, 0.1, 1, 10].map((s) => (
          <button
            key={s}
            className={`btn${jogStep === s ? " btn-bl" : ""}`}
            style={{ flex: 1, minWidth: 36, fontSize: 9 }}
            onClick={() => setJogStep(s)}
          >
            {s}
          </button>
        ))}
      </div>
      <div style={{ fontSize: 9, color: C.txt3, marginBottom: 8 }}>
        Step:{" "}
        <span style={{ color: C.txt, fontFamily: "monospace" }}>
          {jogStep}mm
        </span>{" "}
        | Axis:{" "}
        <span style={{ color: C.blue2, fontFamily: "monospace" }}>
          {jogAxis}
        </span>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 6,
          marginBottom: 8,
        }}
      >
        <button
          className="btn btn-rd lg"
          style={{ padding: 10, textAlign: "center" }}
          onClick={() => jog(-1)}
        >
          − {jogAxis}
        </button>
        <button
          className="btn btn-gr lg"
          style={{ padding: 10, textAlign: "center" }}
          onClick={() => jog(+1)}
        >
          + {jogAxis}
        </button>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3,1fr)",
          gap: 3,
          marginBottom: 10,
        }}
      >
        {["X", "Y", "Z"]
          .filter((a) => mach.axes.includes(a))
          .map((ax) => (
            <MiniReadout key={ax} label={ax}>{(ms.pos[ax] || 0).toFixed(3)}</MiniReadout>
          ))}
      </div>
      <div className="div" />
      <div className="sec">Feed Override: {feedOvr}%</div>
      <input
        type="range"
        min={0}
        max={200}
        value={feedOvr}
        onChange={(e) => setFeedOvr(+e.target.value)}
        style={{ width: "100%" }}
      />
      <div className="sec">Spindle Override: {rpmOvr}%</div>
      <input
        type="range"
        min={50}
        max={150}
        value={rpmOvr}
        onChange={(e) => setRpmOvr(+e.target.value)}
        style={{ width: "100%" }}
      />
      <div className="div" />
      <button
        className="btn btn-am full lg"
        onClick={() => setMs((m) => ({ ...m, pos: { ...m.home } }))}
      >
        ⌂ Reference All Axes
      </button>
    </>
  );
}
