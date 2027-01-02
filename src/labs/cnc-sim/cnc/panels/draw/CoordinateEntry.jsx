import { C } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";

// Placing the points of a shape by typing them.
export default function CoordinateEntry() {
  const { addPoint, cancelSketch, drawActive, drawPts, mach } = useSim();

  return (
    <>
    <div className="sec">Coordinate Entry (precise input)</div>
    <div
      style={{
        background: C.bg,
        border: `1px solid ${C.bd}`,
        borderRadius: 4,
        padding: 8,
        marginBottom: 8,
      }}
    >
      <div className="frow" style={{ marginBottom: 4 }}>
        <div className="field">
          <div className="lbl">{mach.isLathe ? "Z" : "X"}</div>
          <input
            type="number"
            id="ci-x"
            step={0.001}
            defaultValue={0}
          />
        </div>
        <div className="field">
          <div className="lbl">
            {mach.isLathe ? "X(dia)" : "Y"}
          </div>
          <input
            type="number"
            id="ci-y"
            step={0.001}
            defaultValue={0}
          />
        </div>
        {!mach.isLathe && (
          <div className="field">
            <div className="lbl">Z</div>
            <input
              type="number"
              id="ci-z"
              step={0.001}
              defaultValue={0}
            />
          </div>
        )}
      </div>
      <button
        className="btn btn-bl full"
        onClick={() => {
          const x =
            parseFloat(document.getElementById("ci-x")?.value) ||
            0;
          const y =
            parseFloat(document.getElementById("ci-y")?.value) ||
            0;
          const pt = mach.isLathe ? { x, y: y / 2 } : { x, y }; // store radius for lathe
          addPoint(pt);
        }}
      >
        + Add Point (
        {drawActive
          ? `${drawPts.length} placed`
          : "click to start"}
        )
      </button>
      {drawActive && (
        <button
          className="btn full"
          style={{ marginTop: 3, fontSize: 9 }}
          onClick={cancelSketch}
        >
          Cancel
        </button>
      )}
    </div>
    </>
  );
}
