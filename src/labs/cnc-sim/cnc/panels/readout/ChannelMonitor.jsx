import { C, channelColor } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";

// One card per channel of a multichannel machine.
export default function ChannelMonitor() {
  const { activeChannel, channelBlocks, channelStates, setActiveChannel } = useSim();

  return (
    <>
      <div className="sec">Channel Monitor</div>
      {channelStates.map((ch, idx) => {
        const chBlocks = channelBlocks[idx] || [];
        const prog = chBlocks.length
          ? Math.round((ch.pointer / chBlocks.length) * 100)
          : 0;
        const chColor = channelColor(idx);
        return (
          <div
            key={ch.id ?? idx}
            onClick={() => setActiveChannel(idx)}
            style={{
              background:
                idx === activeChannel ? `${chColor}14` : C.bg,
              border: `1px solid ${idx === activeChannel ? chColor : C.bd}`,
              borderRadius: 4,
              padding: "7px 8px",
              marginBottom: 4,
              cursor: "pointer",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 4,
              }}
            >
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  color:
                    idx === activeChannel ? chColor : C.txt,
                }}
              >
                {ch.label || `CH${idx + 1}`}
              </span>
              <span
                style={{
                  fontSize: 9,
                  color: ch.waiting
                    ? C.amber2
                    : ch.done
                      ? C.green2
                      : C.txt3,
                }}
              >
                {ch.waiting ? "WAIT" : ch.done ? "DONE" : "RUN"}
              </span>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 9,
                color: C.txt3,
                fontFamily: "monospace",
              }}
            >
              <span>
                T{String(ch.activeT || 0).padStart(2, "0")}{" "}
                {ch.motionMode}
              </span>
              <span>
                BLK {ch.pointer}/{chBlocks.length}
              </span>
            </div>
            <div className="progbar" style={{ marginTop: 5 }}>
              <div
                className="progfill"
                style={{
                  width: `${prog}%`,
                  background: chColor,
                }}
              />
            </div>
          </div>
        );
      })}
    </>
  );
}
