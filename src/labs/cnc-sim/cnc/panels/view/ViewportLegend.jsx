import { C } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";

export default function ViewportLegend() {
  const { layers, mach } = useSim();

  return (
    <div className="vp-legend">
      <span
        className="leg"
        style={{
          background: C.rapid + "15",
          color: C.rapid,
          borderColor: C.rapid + "30",
        }}
      >
        Rapid
      </span>
      <span
        className="leg"
        style={{
          background: C.feed + "15",
          color: C.feed,
          borderColor: C.feed + "30",
        }}
      >
        Feed
      </span>
      <span
        className="leg"
        style={{
          background: C.arc + "15",
          color: C.arc,
          borderColor: C.arc + "30",
        }}
      >
        Arc
      </span>
      {mach.isLathe && layers.removal && (
        <span
          className="leg"
          style={{
            background: C.rapid + "10",
            color: C.rapid,
            borderColor: C.rapid + "20",
          }}
        >
          Material Removed
        </span>
      )}
    </div>
  );
}
