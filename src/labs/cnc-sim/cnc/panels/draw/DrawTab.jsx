import { C } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";
import CoordinateEntry from "./CoordinateEntry.jsx";
import DrawToolbar from "./DrawToolbar.jsx";
import ShapeList from "./ShapeList.jsx";

export default function DrawTab() {
  const { genFromGeom, geomDepth, geomFeed, setGeomDepth, setGeomFeed } = useSim();

  return (
    <>
      <DrawToolbar />
      <div className="pscroll">
        <div
          style={{
            background: C.blueBg,
            border: `1px solid ${C.blue}30`,
            borderRadius: 4,
            padding: 8,
            marginBottom: 8,
            fontSize: 9,
            color: C.txt3,
            lineHeight: 1.8,
          }}
        >
          <b style={{ color: C.blue2 }}>Draw in the viewport:</b>
          <br />
          <b>Line:</b> click start → click end
          <br />
          <b>Rect:</b> click corner → click opposite corner
          <br />
          <b>Circle:</b> click center → click edge (sets radius)
          <br />
          <b>Arc:</b> click 3 points — circumscribed arc
          <br />
          <b>Contour:</b> click points → right-click to finish
          <br />
          Snap: Grid=10mm, Points=existing geometry
          <br />
          Esc = cancel current draw
        </div>
        <CoordinateEntry />
        <div className="sec">Toolpath Generation</div>
        <div className="frow">
          <div className="field">
            <div className="lbl">Depth</div>
            <input
              type="number"
              value={geomDepth}
              step={0.1}
              onChange={(e) => setGeomDepth(+e.target.value)}
            />
          </div>
          <div className="field">
            <div className="lbl">Feed</div>
            <input
              type="number"
              value={geomFeed}
              onChange={(e) => setGeomFeed(+e.target.value)}
            />
          </div>
        </div>
        <button
          className="btn btn-gr full lg"
          onClick={genFromGeom}
          style={{ marginBottom: 8 }}
        >
          ⚡ Generate G-Code
        </button>
        <ShapeList />
      </div>
    </>
  );
}
