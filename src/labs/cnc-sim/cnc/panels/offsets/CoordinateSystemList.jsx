import { C } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";

export default function CoordinateSystemList() {
  const {
    activeCoordinateSystemId, addCoordinateSystem, coordinateSystems, setActiveCoordinateSystemId, setMs,
    updateCoordinateSystem,
  } = useSim();

  return (
    <>
    <div
      className="sec"
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <span>Coordinate Systems</span>
      <button
        className="btn btn-gr"
        style={{ fontSize: 8, padding: "2px 6px" }}
        onClick={addCoordinateSystem}
      >
        + Add
      </button>
    </div>
    {coordinateSystems.map((frame) => {
      const active = activeCoordinateSystemId === frame.id;
      return (
        <div
          key={frame.id}
          className={`wcs-item${active ? " on" : ""}`}
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 8,
          }}
          onClick={() => {
            setActiveCoordinateSystemId(frame.id);
            if (frame.id.startsWith("wcs_")) {
              setMs((m) => ({ ...m, wcs: frame.id.slice(4) }));
            }
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                fontFamily: "monospace",
                fontWeight: 700,
                fontSize: 10,
                color: active ? C.green2 : C.txt,
              }}
            >
              <span>{frame.name}</span>
              <span
                style={{
                  fontSize: 7,
                  color: C.txt3,
                  textTransform: "uppercase",
                }}
              >
                {frame.type}
              </span>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 2 }}>
              {["X", "Y", "Z"].map((ax) => (
                <span
                  key={ax}
                  style={{
                    fontSize: 8,
                    color: C.txt3,
                    fontFamily: "monospace",
                  }}
                >
                  {ax}:{(frame.origin?.[ax] || 0).toFixed(2)}
                </span>
              ))}
            </div>
          </div>
          <button
            className={`btn${frame.visible !== false ? " btn-gr" : ""}`}
            style={{
              fontSize: 8,
              padding: "2px 6px",
              flexShrink: 0,
            }}
            title="Toggle this coordinate frame in the 3D viewport"
            onClick={(e) => {
              e.stopPropagation();
              updateCoordinateSystem(frame.id, {
                visible: frame.visible === false,
              });
            }}
          >
            {frame.visible !== false ? "On" : "Off"}
          </button>
        </div>
      );
    })}
    </>
  );
}
