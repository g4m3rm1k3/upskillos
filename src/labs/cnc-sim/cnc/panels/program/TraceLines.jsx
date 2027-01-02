import { C, channelColor } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";

// The blocks of each channel, with the current one marked.
export default function TraceLines() {
  const {
    activeChannel, blocks, channelBlocks, channelStates, currentChannel, pointer, setActiveChannel,
  } = useSim();

  return (
    <div
      className="trace-lines"
      style={
        channelStates.length > 1
          ? {
              display: "grid",
              gridTemplateColumns: `repeat(${channelStates.length}, minmax(220px, 1fr))`,
              gap: 8,
              alignItems: "start",
            }
          : undefined
      }
    >
      {(channelStates.length > 1
        ? channelStates
        : [
            {
              ...currentChannel,
              id: activeChannel,
              label: currentChannel?.label || "CH1",
              pointer,
            },
          ]
      ).map((ch, ci) => {
        const chBlocks = channelBlocks[ci] || blocks;
        const chPointer = ch?.pointer ?? pointer;
        const chColor = channelColor(ci);
        return (
          <div
            key={ch?.id ?? ci}
            style={
              channelStates.length > 1
                ? {
                    minWidth: 0,
                    border: `1px solid ${ci === activeChannel ? chColor : C.bd}`,
                    borderRadius: 4,
                    overflow: "hidden",
                    background: C.bg,
                  }
                : undefined
            }
          >
            {channelStates.length > 1 && (
              <div
                onClick={() => setActiveChannel(ci)}
                style={{
                  padding: "5px 8px",
                  fontSize: 9,
                  fontWeight: 700,
                  letterSpacing: 0.8,
                  cursor: "pointer",
                  color: ci === activeChannel ? chColor : C.txt2,
                  borderBottom: `1px solid ${ci === activeChannel ? chColor : C.bd}`,
                  background:
                    ci === activeChannel ? `${chColor}12` : C.p1,
                }}
              >
                {ch?.label || `CH${ci + 1}`}{" "}
                {ch?.waiting ? "• WAIT" : ch?.done ? "• DONE" : ""}
              </div>
            )}
            <div>
              {chBlocks.map((b, bi) => {
                const gWord = b.words?.G;
                const gs =
                  gWord != null
                    ? Array.isArray(gWord)
                      ? gWord
                      : [gWord]
                    : [];
                const m = gs.find(
                  (g) => g === 0 || g === 1 || g === 2 || g === 3,
                );
                return (
                  <div
                    key={bi}
                    id={`tl${ci}-${bi}`}
                    className={`tline${b.type === "cmt" ? " cmt" : ""}${bi === chPointer - 1 ? " cur" : ""}${m === 0 ? " rpl" : m === 1 ? " fpl" : m === 2 || m === 3 ? " apl" : ""}`}
                  >
                    {b.seqN != null ? (
                      <span className="tline-nn">N{b.seqN}</span>
                    ) : (
                      <span className="tline-n">{bi}</span>
                    )}
                    <span>{b.raw}</span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
