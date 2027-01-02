import { C, channelColor } from "../../sim/palette.js";
import { computeChannelDiagnostics } from "../../sim/projectFiles.js";
import { useSim } from "../../state/simContext.js";

export default function ChannelPositions() {
  const { activeChannel, blocks, channelBlocks, channelStates, currentChannel, mach } = useSim();

  return (
    <div
      style={{
        padding: "8px 10px",
        borderTop: `1px solid ${C.bd}`,
        display: "grid",
        gridTemplateColumns:
          channelStates.length > 1
            ? "repeat(2, minmax(0,1fr))"
            : "1fr",
        gap: 6,
      }}
    >
      {(channelStates.length > 0
        ? channelStates
        : [currentChannel].filter(Boolean)
      ).map((ch, idx) => {
        const chColor = channelColor(idx);
        const diag = computeChannelDiagnostics(
          ch,
          channelBlocks[idx] || blocks,
        );
        return (
          <div
            key={ch?.id ?? idx}
            style={{
              background: C.bg,
              border: `1px solid ${idx === activeChannel ? chColor : C.bd}`,
              borderRadius: 4,
              padding: "7px 8px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginBottom: 4,
              }}
            >
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  color: idx === activeChannel ? chColor : C.txt,
                }}
              >
                {ch?.label || `CH${idx + 1}`}
              </span>
              <span
                style={{
                  fontSize: 9,
                  color: C.txt3,
                  fontFamily: "monospace",
                }}
              >
                {ch?.motionMode || "G00"}
              </span>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr",
                gap: 3,
                fontSize: 9,
                color: C.txt2,
                fontFamily: "monospace",
              }}
            >
              <div>
                WORK{" "}
                {mach.axes
                  .map(
                    (ax) =>
                      `${ax}:${(ch?.pos?.[ax] ?? 0).toFixed(3)}`,
                  )
                  .join("  ")}
              </div>
              <div>
                MACH{" "}
                {["X", "Y", "Z"]
                  .filter((ax) => mach.axes.includes(ax))
                  .map(
                    (ax) =>
                      `${ax}:${(ch?.machinePos?.[ax] ?? 0).toFixed(3)}`,
                  )
                  .join("  ")}
              </div>
              <div>
                ABS{" "}
                {mach.axes
                  .map(
                    (ax) =>
                      `${ax}:${(diag.absolute?.[ax] ?? 0).toFixed(3)}`,
                  )
                  .join("  ")}
              </div>
              <div>
                DTG{" "}
                {mach.axes
                  .map(
                    (ax) =>
                      `${ax}:${diag.dtg?.[ax] == null ? "—" : diag.dtg[ax].toFixed(3)}`,
                  )
                  .join("  ")}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
