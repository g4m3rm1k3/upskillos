import { fromMm, toMm, unitLabel } from "../../sim/units.js";
import { useSim } from "../../state/simContext.js";

// One length of the tool being edited, in that tool's unit.
export default function ToolDimension({ label, field }) {
  const { editTool, setEditTool, toolUnits } = useSim();
  return (
    <div className="field">
      <div className="lbl">{label} ({unitLabel(editTool.units)})</div>
      <input
        type="number"
        value={fromMm(editTool[field], editTool.units || toolUnits)}
        step={0.001}
        onChange={(e) =>
          setEditTool((t) => ({ ...t, [field]: toMm(e.target.value, t.units || toolUnits) }))
        }
      />
    </div>
  );
}
