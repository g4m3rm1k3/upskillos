import { axisColor } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";
import { AxisRow } from "../readouts.jsx";
import CoordinateSystemEditor from "./CoordinateSystemEditor.jsx";
import CoordinateSystemList from "./CoordinateSystemList.jsx";
import MachineHome from "./MachineHome.jsx";
import WorkOffsets from "./WorkOffsets.jsx";

export default function OffsetsTab() {
  const { activeCoordinateSystem, mach, ms, setMs } = useSim();

  return (
    <>
      <WorkOffsets />
      <div className="div" />
      <div className="sec">Edit: {ms.wcs}</div>
      {["X", "Y", "Z", ...mach.rotary].map((ax) => (
        <AxisRow key={ax} axis={ax} color={axisColor(ax)}>
          <input
            type="number"
            step={0.001}
            value={(ms.offsets[ms.wcs]?.[ax] || 0).toFixed(3)}
            onChange={(e) =>
              setMs((m) => ({
                ...m,
                offsets: {
                  ...m.offsets,
                  [m.wcs]: {
                    ...m.offsets[m.wcs],
                    [ax]: parseFloat(e.target.value) || 0,
                  },
                },
              }))
            }
          />
          <button
            className="btn"
            style={{
              padding: "4px 6px",
              fontSize: 9,
              flexShrink: 0,
              marginLeft: 3,
            }}
            onClick={() =>
              setMs((m) => ({
                ...m,
                offsets: {
                  ...m.offsets,
                  [m.wcs]: { ...m.offsets[m.wcs], [ax]: 0 },
                },
              }))
            }
          >
            0
          </button>
        </AxisRow>
      ))}
      <button
        className="btn btn-am full"
        style={{ marginTop: 4 }}
        onClick={() =>
          setMs((m) => ({
            ...m,
            offsets: {
              ...m.offsets,
              [m.wcs]: { X: 0, Y: 0, Z: 0, B: 0, C: 0 },
            },
          }))
        }
      >
        Zero All
      </button>
      <div className="div" />
      <CoordinateSystemList />
      {activeCoordinateSystem && <CoordinateSystemEditor />}
      <div className="div" />
      <MachineHome />
    </>
  );
}
