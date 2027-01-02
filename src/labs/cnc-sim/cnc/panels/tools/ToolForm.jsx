import { LATHE_TOOLS, LIVE_TOOLS, MILL_TOOLS, normalizeToolDefinition } from "../../sim/toolTable.js";
import { useSim } from "../../state/simContext.js";
import ToolDimension from "./ToolDimension.jsx";

// Adding a tool, or changing the one picked.
export default function ToolForm() {
  const { activeToolClass, editTool, setEditTool, setToolUnits, setTools, toolCvsRef, toolUnits } = useSim();

  return (
    <>
    <div className="sec">Add / Edit Tool</div>
    <div className="frow">
      <div className="field">
        <div className="lbl">Tool Units</div>
        <select
          value={editTool.units || toolUnits}
          onChange={(e) => {
            const nextUnits = e.target.value;
            setToolUnits(nextUnits);
            setEditTool((t) => ({ ...t, units: nextUnits }));
          }}
        >
          <option value="mm">Metric (mm)</option>
          <option value="inch">Inch (in)</option>
        </select>
      </div>
    </div>
    <div className="frow">
      <div className="field">
        <div className="lbl">T#</div>
        <input
          type="number"
          value={editTool.n}
          onChange={(e) =>
            setEditTool((t) => ({ ...t, n: +e.target.value }))
          }
          style={{ width: 55 }}
        />
      </div>
      <div className="field">
        <div className="lbl">Class</div>
        <select
          value={editTool.cls || "lathe"}
          onChange={(e) =>
            setEditTool((t) => ({
              ...t,
              units: t.units || toolUnits,
              cls: e.target.value,
              type:
                e.target.value === "mill"
                  ? MILL_TOOLS[0]
                  : e.target.value === "live"
                    ? LIVE_TOOLS[0]
                    : LATHE_TOOLS[0],
            }))
          }
        >
          <option value="mill">Mill</option>
          <option value="lathe">Lathe</option>
          <option value="live">Live Tool</option>
        </select>
      </div>
    </div>
    <div className="field">
      <div className="lbl">Type</div>
      <select
        value={editTool.type}
        onChange={(e) =>
          setEditTool((t) => ({ ...t, type: e.target.value }))
        }
      >
        {(editTool.cls === "mill"
          ? MILL_TOOLS
          : editTool.cls === "live"
            ? LIVE_TOOLS
            : LATHE_TOOLS
        ).map((t) => (
          <option key={t}>{t}</option>
        ))}
      </select>
    </div>
    <div className="field">
      <div className="lbl">Description</div>
      <input
        type="text"
        value={editTool.desc}
        onChange={(e) =>
          setEditTool((t) => ({ ...t, desc: e.target.value }))
        }
      />
    </div>
    {editTool.cls === "mill" || editTool.cls === "live" ? (
      <>
        <div className="frow">
          <ToolDimension label="Ø dia" field="dia" />
          <ToolDimension label="Corner R" field="cr" />
        </div>
        <div className="frow">
          <ToolDimension label="TLO (H)" field="tlo" />
          <ToolDimension label="Flute Len" field="lc" />
        </div>
        <div className="frow">
          <ToolDimension label="Total Len" field="lt" />
          <ToolDimension label="Shank Ø" field="shank" />
        </div>
        {String(editTool.type || "").includes("Relief Neck") && (
          <div className="frow">
            <ToolDimension label="Neck Ø" field="neckDia" />
            <ToolDimension label="Neck Len" field="neckLen" />
          </div>
        )}
        <div className="frow">
          <ToolDimension label="Wear R" field="wearR" />
          <ToolDimension label="Wear L" field="wearL" />
        </div>
        <div className="frow">
          <ToolDimension label="Holder Ø" field="hdia" />
          <ToolDimension label="Holder Len" field="hlen" />
        </div>
      </>
    ) : (
      <>
        <div className="frow">
          <div className="field">
            <div className="lbl">Insert Angle°</div>
            <input
              type="number"
              value={editTool.iAngle || 80}
              onChange={(e) =>
                setEditTool((t) => ({
                  ...t,
                  iAngle: +e.target.value,
                }))
              }
            />
          </div>
          <ToolDimension label="Corner R" field="cr" />
        </div>
        <div className="frow">
          <ToolDimension label="Wear R" field="wearR" />
          <ToolDimension label="Wear L" field="wearL" />
        </div>
        <div className="frow">
          <ToolDimension label="TLO" field="tlo" />
          <ToolDimension label="Shank W" field="shank" />
        </div>
        {(editTool.type === "Grooving" ||
          editTool.type === "Parting") && (
          <ToolDimension label="Groove Width" field="dia" />
        )}
      </>
    )}
    <canvas className="tool-cvs" ref={toolCvsRef} />
    <button
      className="btn btn-gr full"
      onClick={() =>
        setTools((prev) => ({
          ...prev,
          [editTool.n]: normalizeToolDefinition(
            editTool,
            editTool.n,
            activeToolClass,
          ),
        }))
      }
    >
      ⊕ Save Tool
    </button>
    </>
  );
}
