import { C } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";

export default function DrawToolbar() {
  const { cancelSketch, drawTool, setDrawTool, setGeoms, setSnapMode, snapMode } = useSim();

  return (
    <div className="draw-tb">
      {["select", "line", "rect", "circle", "arc", "contour"].map(
        (t) => (
          <button
            key={t}
            className={`dbtn${drawTool === t ? " on" : ""}`}
            onClick={() => {
              setDrawTool(t);
              cancelSketch();
            }}
          >
            {t}
          </button>
        ),
      )}
      <div style={{ marginLeft: "auto", display: "flex", gap: 3 }}>
        <button
          className={`dbtn${snapMode.grid ? " on" : ""}`}
          onClick={() =>
            setSnapMode((s) => ({ ...s, grid: !s.grid }))
          }
        >
          SNAP-G
        </button>
        <button
          className={`dbtn${snapMode.points ? " on" : ""}`}
          onClick={() =>
            setSnapMode((s) => ({ ...s, points: !s.points }))
          }
        >
          SNAP-P
        </button>
        <button
          className="dbtn"
          style={{ color: C.red2, borderColor: C.red + "30" }}
          onClick={() => setGeoms([])}
        >
          CLR
        </button>
      </div>
    </div>
  );
}
