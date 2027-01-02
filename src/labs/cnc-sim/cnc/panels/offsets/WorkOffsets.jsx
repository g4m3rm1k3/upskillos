import { C } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";

// G54 to G59: where each work zero is.
export default function WorkOffsets() {
  const { mach, ms, setActiveCoordinateSystemId, setMs } = useSim();

  return (
    <>
    <div className="sec">Work Offsets</div>
    {Object.entries(ms.offsets).map(([k, v]) => (
      <div
        key={k}
        className={`wcs-item${ms.wcs === k ? " on" : ""}`}
        onClick={() => {
          setMs((m) => ({ ...m, wcs: k }));
          setActiveCoordinateSystemId(`wcs_${k}`);
        }}
      >
        <div>
          <div
            style={{
              fontFamily: "monospace",
              fontWeight: 700,
              fontSize: 10,
              color: ms.wcs === k ? C.blue2 : C.txt,
            }}
          >
            {k}{" "}
            {ms.wcs === k && (
              <span
                style={{
                  fontSize: 7,
                  background: C.blue,
                  color: C.onColor,
                  padding: "1px 3px",
                  borderRadius: 1,
                }}
              >
                ACT
              </span>
            )}
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 2 }}>
            {["X", "Y", "Z", ...mach.rotary].map((ax) => (
              <span
                key={ax}
                style={{
                  fontSize: 8,
                  color: C.txt3,
                  fontFamily: "monospace",
                }}
              >
                {ax}:{(v[ax] || 0).toFixed(2)}
              </span>
            ))}
          </div>
        </div>
      </div>
    ))}
    </>
  );
}
