import { C } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";
import FixtureTools from "./FixtureTools.jsx";

// Cycle start, speed, view and layer buttons.
export default function ControlBar() {
  const {
    custSpeed, isPlaying, layers, mach, resetProg, sbk, selectedFixtureId, setCustSpeed, setLayers,
    setSbk, setSnapGrid, setSpeedMode, setVPView, snapGrid, speedMode, step, toggleCycle,
  } = useSim();

  return (
    <div className="ctrlbar">
      <button
        className={`btn lg${isPlaying ? " btn-am" : " btn-gr"}`}
        style={{ minWidth: 120 }}
        onClick={toggleCycle}
      >
        {isPlaying ? "⏹ Feed Hold" : "▶ Cycle Start"}
      </button>
      <button className="btn" onClick={step}>
        Step ▸
      </button>
      <button
        className={`btn${sbk ? " btn-bl" : ""}`}
        onClick={() => setSbk((s) => !s)}
      >
        SBK {sbk ? "ON" : "OFF"}
      </button>
      <button className="btn" onClick={resetProg}>
        ↺ Reset
      </button>
      <div className="ctrl-div" />
      <span style={{ fontSize: 9, color: C.txt3 }}>Speed</span>
      {["max", "rt", "custom"].map((m) => (
        <button
          key={m}
          className={`btn${speedMode === m ? " btn-bl" : ""}`}
          style={{ fontSize: 9, padding: "3px 7px" }}
          onClick={() => setSpeedMode(m)}
        >
          {m === "max" ? "MAX" : m === "rt" ? "REAL-TIME" : "CUSTOM"}
        </button>
      ))}
      {speedMode === "custom" && (
        <>
          <input
            type="range"
            min={1}
            max={5000}
            value={custSpeed}
            onChange={(e) => setCustSpeed(+e.target.value)}
            style={{ width: 70 }}
          />
          <span style={{ fontSize: 9, color: C.blue2, minWidth: 36 }}>
            {custSpeed}×
          </span>
        </>
      )}
      <div className="ctrl-div" />
      <div style={{ flex: 1 }} />
      {mach.isLathe ? (
        <>
          <button className="vp-btn" onClick={() => setVPView("iso")}>
            ISO
          </button>
          <button className="vp-btn" onClick={() => setVPView("lathe")}>
            ZX
          </button>
        </>
      ) : (
        ["top", "front", "side", "iso"].map((v) => (
          <button
            key={v}
            className="vp-btn"
            onClick={() => setVPView(v)}
          >
            {v.toUpperCase()}
          </button>
        ))
      )}
      <div className="ctrl-div" />
      {Object.entries(layers).map(([l, on]) => (
        <button
          key={l}
          className={`vp-btn${on ? " on" : ""}`}
          onClick={() => setLayers((v) => ({ ...v, [l]: !v[l] }))}
        >
          {l === "removal"
            ? "Cut"
            : l.charAt(0).toUpperCase() + l.slice(1)}
        </button>
      ))}
      {selectedFixtureId && <FixtureTools />}
      <div className="ctrl-div" />
      <button
        className={`vp-btn${snapGrid ? " on" : ""}`}
        title="Toggle 1 mm grid snap for transform gizmo"
        onClick={() => setSnapGrid((v) => (v ? 0 : 1))}
      >
        Snap{snapGrid ? ` ${snapGrid}mm` : ""}
      </button>
    </div>
  );
}
