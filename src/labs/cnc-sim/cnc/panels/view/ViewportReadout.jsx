import { channelColor } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";

export default function ViewportReadout() {
  const { activeChannel, backplotIs3D, channelStates, currentChannel, mach, ms } = useSim();

  return (
    <div className="vp-hud">
      {channelStates.length > 1 && (
        <>
          Channel:{" "}
          <span
            style={{
              color: channelColor(activeChannel),
            }}
          >
            {currentChannel?.label || `CH${activeChannel + 1}`}
          </span>
          <br />
        </>
      )}
      {mach.isLathe ? (
        <>
          Z: <span>{(ms.pos.Z || 0).toFixed(3)}</span> &nbsp; X(dia):{" "}
          <span>{(ms.pos.X || 0).toFixed(3)}</span>
        </>
      ) : (
        <>
          X: <span>{(ms.pos.X || 0).toFixed(3)}</span> &nbsp; Y:{" "}
          <span>{(ms.pos.Y || 0).toFixed(3)}</span> &nbsp; Z:{" "}
          <span>{(ms.pos.Z || 0).toFixed(3)}</span>
        </>
      )}
      <br />
      Feed: <span>{ms.feed}</span> &nbsp; RPM: <span>{ms.rpm}</span>
      {!backplotIs3D && mach.isLathe && (
        <>
          <br />
          Left-drag: pan · Scroll: zoom · Right-click to finish
          contour
        </>
      )}
      {backplotIs3D && (
        <>
          <br />
          Left-drag: rotate · Right-drag: pan · Scroll: zoom
        </>
      )}
    </div>
  );
}
