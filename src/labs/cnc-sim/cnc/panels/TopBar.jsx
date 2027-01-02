import { formatControlLabel } from "../sim/engineBridge.js";
import { C, channelColor } from "../sim/palette.js";
import { useSim } from "../state/simContext.js";

// The bar along the top: machine, tool, speeds and active codes.
export default function TopBar() {
  const {
    activeChannel, activeT, channelStates, controlBehavior, currentChannel, doneRef, isPlaying, mach,
    machDef, ms, pointer, setActiveChannel,
  } = useSim();

  return (
    <div className="topbar">
      <div className="brand">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <circle cx="8" cy="8" r="7" stroke={C.blue} strokeWidth="1.5" />
          <circle cx="8" cy="8" r="3" fill={C.blue} />
        </svg>
        CNC·SIM{" "}
        <span style={{ fontSize: 8, color: C.txt3, letterSpacing: 2 }}>
          PRO v4
        </span>
      </div>
      <div className="tseg">
        <div
          className={`run-dot${isPlaying ? " run" : doneRef.current ? " done" : ""}`}
        />
        <span
          style={{
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: 1,
            color: C.txt3,
            minWidth: 80,
          }}
        >
          {isPlaying
            ? "EXECUTING"
            : doneRef.current
              ? "COMPLETED"
              : "READY"}
        </span>
      </div>
      <div className="tseg">
        <span className="tlbl">Machine</span>
        <span className="bdg bdg-mt">{mach.label || "Custom"}</span>
      </div>
      <div className="tseg" style={{ gap: 4 }}>
        <span className="tlbl">Control</span>
        <span className="bdg bdg-bl">{formatControlLabel(machDef)}</span>
        <span className="bdg bdg-mt">{controlBehavior.toolSyntax}</span>
      </div>
      <div className="tseg">
        <span className="tlbl">T</span>
        <span className="bdg bdg-am">
          T{String(ms.activeT).padStart(2, "0")}{" "}
          {activeT?.type?.split(" ")[0] || ""}
        </span>
        <span className="tlbl" style={{ marginLeft: 6 }}>
          TLO
        </span>
        <span className="bdg bdg-bl">
          H{String(ms.activeH).padStart(2, "0")} +{activeT?.tlo || 0}
        </span>
      </div>
      <div className="tseg">
        <span className="tlbl">S</span>
        <span className="tval" style={{ color: C.blue2, minWidth: 65 }}>
          {ms.rpm} RPM
        </span>
        <span className="tlbl" style={{ marginLeft: 5 }}>
          F
        </span>
        <span className="tval" style={{ color: C.amber2, minWidth: 80 }}>
          {ms.feed} {ms.units === "inch" ? "ipm" : "mm/min"}
        </span>
      </div>
      <div className="tseg" style={{ gap: 4 }}>
        <span className="bdg bdg-bl">{ms.wcs}</span>
        <span className="bdg bdg-mt">{ms.motion}</span>
        <span className="bdg bdg-mt">{ms.plane}</span>
        <span className="bdg bdg-mt">
          {ms.units === "inch" ? "G20" : "G21"}
        </span>
        {ms.coolant && <span className="bdg bdg-bl">COOL</span>}
        {mach.liveTools && ms.dir && (
          <span className="bdg bdg-gr">LT {ms.dir}</span>
        )}
      </div>
      {channelStates.length > 1 && (
        <div className="tseg" style={{ gap: 4 }}>
          <span className="tlbl">Channels</span>
          {channelStates.map((ch, idx) => (
            <button
              key={ch.id ?? idx}
              onClick={() => setActiveChannel(idx)}
              style={{
                background:
                  idx === activeChannel
                    ? `${channelColor(idx)}22`
                    : "transparent",
                color:
                  idx === activeChannel
                    ? channelColor(idx)
                    : C.txt3,
                border: `1px solid ${idx === activeChannel ? channelColor(idx) : C.bd}`,
                borderRadius: 4,
                padding: "2px 7px",
                fontSize: 9,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {ch.label || `CH${idx + 1}`}
            </button>
          ))}
        </div>
      )}
      <div style={{ flex: 1 }} />
      <div className="tseg">
        <span
          style={{ fontSize: 9, color: C.txt3, fontFamily: "monospace" }}
        >
          {currentChannel?.label || "CH1"} BLK {pointer}
        </span>
      </div>
      <button
        onClick={() => window.history.back()}
        title="Exit CNC Sim"
        style={{
          marginLeft: 8,
          marginRight: 8,
          padding: "4px 12px",
          background: "transparent",
          border: `1px solid ${C.bd}`,
          borderRadius: 5,
          color: C.txt3,
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: 1,
          cursor: "pointer",
          flexShrink: 0,
        }}
        onMouseEnter={(e) => (e.currentTarget.style.color = C.red)}
        onMouseLeave={(e) => (e.currentTarget.style.color = C.txt3)}
      >
        ✕ EXIT
      </button>
    </div>
  );
}
