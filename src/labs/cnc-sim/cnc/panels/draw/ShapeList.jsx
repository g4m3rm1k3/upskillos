import { C } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";

export default function ShapeList() {
  const { geoms, selGeom, setGeoms, setSelGeom } = useSim();

  return (
    <>
    <div className="sec">Objects ({geoms.length})</div>
    {geoms.length === 0 && (
      <div style={{ color: C.txt3, fontSize: 9 }}>
        No geometry yet. Select a draw tool and click in the
        viewport, or use coordinate entry above.
      </div>
    )}
    {geoms.map((g, i) => (
      <div
        key={i}
        className={`geom-item${selGeom === i ? " on" : ""}`}
        onClick={() => setSelGeom(selGeom === i ? null : i)}
      >
        <span
          style={{
            color: selGeom === i ? C.blue2 : C.txt,
            fontWeight: 600,
          }}
        >
          {g.type}{" "}
          {g.type === "rect"
            ? `${g.w?.toFixed(1)}×${g.h?.toFixed(1)}`
            : g.type === "circle"
              ? `R${g.r?.toFixed(1)}`
              : g.type === "arc"
                ? `R${g.r?.toFixed(1)} arc`
                : g.pts
                  ? `${g.pts.length}pts`
                  : ""}
        </span>
        <button
          style={{
            background: "none",
            border: "none",
            color: C.txt3,
            cursor: "pointer",
            fontSize: 11,
          }}
          onClick={(e) => {
            e.stopPropagation();
            setGeoms((p) => p.filter((_, j) => j !== i));
            if (selGeom === i) setSelGeom(null);
          }}
        >
          ✕
        </button>
      </div>
    ))}
    </>
  );
}
