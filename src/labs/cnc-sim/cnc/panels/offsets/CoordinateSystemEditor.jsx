import { axisColor } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";
import { AxisRow } from "../readouts.jsx";

export default function CoordinateSystemEditor() {
  const {
    activeCoordinateSystem, ms, setActiveCoordinateSystemId, setCoordinateSystems,
    updateCoordinateSystem,
  } = useSim();

  return (
    <>
      <div className="div" />
      <div className="sec">Edit CS: {activeCoordinateSystem.name}</div>
      {!activeCoordinateSystem.locked && (
        <div className="field" style={{ marginBottom: 6 }}>
          <div className="lbl">Name</div>
          <input
            type="text"
            value={activeCoordinateSystem.name}
            onChange={(e) =>
              updateCoordinateSystem(activeCoordinateSystem.id, {
                name: e.target.value,
              })
            }
          />
        </div>
      )}
      {["X", "Y", "Z"].map((ax) => (
        <AxisRow key={ax} axis={ax} color={axisColor(ax)}>
          <input
            type="number"
            step={0.001}
            disabled={activeCoordinateSystem.locked}
            value={(activeCoordinateSystem.origin?.[ax] || 0).toFixed(3)}
            onChange={(e) =>
              updateCoordinateSystem(activeCoordinateSystem.id, {
                origin: {
                  [ax]: parseFloat(e.target.value) || 0,
                },
              })
            }
          />
    </AxisRow>
      ))}
      {["A", "B", "C"].map((ax) => (
        <AxisRow key={ax} axis={ax} color={axisColor(ax)}>
          <input
            type="number"
            step={0.1}
            disabled={activeCoordinateSystem.locked}
            value={(activeCoordinateSystem.rotation?.[ax] || 0).toFixed(3)}
            onChange={(e) =>
              updateCoordinateSystem(activeCoordinateSystem.id, {
                rotation: {
                  [ax]: parseFloat(e.target.value) || 0,
                },
              })
            }
          />
    </AxisRow>
      ))}
      {!activeCoordinateSystem.locked && (
        <button
          className="btn btn-rd full"
          style={{ marginTop: 4 }}
          onClick={() => {
            setCoordinateSystems((prev) =>
              prev.filter((frame) => frame.id !== activeCoordinateSystem.id),
            );
            setActiveCoordinateSystemId(`wcs_${ms.wcs}`);
          }}
        >
          Delete Coordinate System
        </button>
      )}
    </>
  );
}
