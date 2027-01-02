import { OpenMatTooltip } from "../../components/OpenMatTooltip.jsx";
import { getSimulationRoleMeta } from "../../simulation/elementProperties.js";
import { useStudio } from "../../state/studioContext.js";
import BenchmarkPanel from "./BenchmarkPanel.jsx";
import ParameterStudyPanel from "./ParameterStudyPanel.jsx";

// Adding parts to the scene, and the list of parts in it.
export default function GeometryPanel() {
  const {
    C, addSimulationElement, importScratchGeometry, liveSimElements, loadGuidedScenePrimitives,
    openScratchGeometryTool, openSelectedElementInScratchPad, selectedSimElementId,
    setSelectedAttachmentId, setSelectedSimElementId, setSimRightTab, syncScratchGeometry,
  } = useStudio();

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border p-3" style={{ borderColor: C.border, background: C.surface }}>
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: C.hint }}>
          Add primitive
        </div>
        <div className="grid gap-2">
          {[
            { type: "line", label: "Add Rod Line", tip: "Create a straight member you can later treat as a beam, rod, or spring-like connector." },
            { type: "rect", label: "Add Rect / Wall Block", tip: "Create a block or wall shape. This is useful for masses, housings, and fixed supports." },
            { type: "circle", label: "Add Body Circle", tip: "Create a circular body or bob. Good for simple masses, rollers, or pulley-like placeholders." },
            { type: "point", label: "Add Joint Point", tip: "Create a free point marker you can use as a joint, pivot, or reference point." },
            { type: "force", label: "Add Force Arrow", tip: "Create an applied load arrow with a direction and magnitude." },
            { type: "support", label: "Add Support", tip: "Create a support symbol to mark where the model is constrained or reacts." },
            { type: "moment", label: "Add Moment", tip: "Create a rotational load marker for torques or moments." },
            { type: "dimension", label: "Add Dimension", tip: "Create a measurement marker to show span, width, height, or spacing." },
          ].map((item) => (
            <OpenMatTooltip key={item.type} content={item.tip} fullWidth>
              <button
                type="button"
                onClick={() => addSimulationElement(item.type)}
                className="w-full rounded-xl border px-3 py-2 text-left text-sm font-semibold"
                style={{ borderColor: C.border, background: C.surface2, color: C.text }}
              >
                {item.label}
              </button>
            </OpenMatTooltip>
          ))}
        </div>
        <OpenMatTooltip content="Open ScratchPad directly in geometry-select mode so you can choose or edit one shape and send it back into this workbench." fullWidth>
          <button
            type="button"
            onClick={openScratchGeometryTool}
            className="mt-3 w-full rounded-xl border px-3 py-2 text-left text-sm font-semibold"
            style={{ borderColor: C.border, background: C.surface2, color: C.text }}
          >
            Open ScratchPad
          </button>
        </OpenMatTooltip>
        <div className="mt-2 text-[11px] leading-5" style={{ color: C.muted }}>
          Opens ScratchPad directly in Geo Select mode so you can choose one shape and send it back here.
        </div>
        <OpenMatTooltip content="Bring the currently selected ScratchPad shape into the simulation. If a scene part is selected first, that part will be replaced." fullWidth>
          <button
            type="button"
            onClick={importScratchGeometry}
            className="mt-3 w-full rounded-xl border px-3 py-2 text-left text-sm font-semibold"
            style={{ borderColor: C.border, background: C.surface2, color: C.text }}
          >
            Import Scratch Geometry
          </button>
        </OpenMatTooltip>
        <div className="mt-2 text-[11px] leading-5" style={{ color: C.muted }}>
          Imports the currently selected ScratchPad shape. If a scene part is selected first, the imported shape replaces that part.
        </div>
        <div className="mt-2 text-[11px] leading-5" style={{ color: C.muted }}>
          Tip: use the Properties rail to rename parts, mark them as Fixed, Member, Spring, or Mass, and start a Mate from any attachment point.
        </div>
        <OpenMatTooltip content="Refresh any scene parts that are still linked to their original ScratchPad geometry." fullWidth>
          <button
            type="button"
            onClick={syncScratchGeometry}
            className="mt-3 w-full rounded-xl border px-3 py-2 text-left text-sm font-semibold"
            style={{ borderColor: C.border, background: C.surface2, color: C.text }}
          >
            Sync Linked Scratch Geometry
          </button>
        </OpenMatTooltip>
        <div className="mt-2 text-[11px] leading-5" style={{ color: C.muted }}>
          Keeps imported scratch shapes live-linked so later edits update here too.
        </div>
        <OpenMatTooltip content="Convert the built-in workbench scene into editable parts so you can select, replace, delete, or mate them." fullWidth>
          <button
            type="button"
            onClick={loadGuidedScenePrimitives}
            className="mt-3 w-full rounded-xl border px-3 py-2 text-left text-sm font-semibold"
            style={{ borderColor: C.border, background: C.surface2, color: C.text }}
          >
            Load Guided Scene Primitives
          </button>
        </OpenMatTooltip>
        <div className="mt-2 text-[11px] leading-5" style={{ color: C.muted }}>
          Converts the current guided lab into editable primitives so you can delete, replace, or annotate parts directly.
        </div>
      </div>
      <div className="rounded-2xl border p-3" style={{ borderColor: C.border, background: C.surface }}>
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: C.hint }}>
          Scene objects
        </div>
        {liveSimElements.length ? (
          <div className="grid gap-2">
            {liveSimElements.map((element) => {
              const active = element.id === selectedSimElementId;
              const roleMeta = getSimulationRoleMeta(element.role);
              return (
                <OpenMatTooltip key={element.id} content={`Double-click to open this part in ScratchPad for geometry editing.`} fullWidth>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSimElementId(element.id);
                      setSelectedAttachmentId("");
                      setSimRightTab("properties");
                    }}
                    onDoubleClick={() => openSelectedElementInScratchPad(element.id)}
                    className="w-full rounded-xl border px-3 py-2 text-left"
                    style={{ borderColor: active ? C.blue : C.border, background: active ? C.surface2 : C.surface, color: C.text }}
                  >
                    <div className="text-sm font-semibold">{element.name}</div>
                    <div className="mt-1 text-[11px]" style={{ color: C.muted }}>
                      {roleMeta.label} • {element.type}
                    </div>
                  </button>
                </OpenMatTooltip>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border px-3 py-4 text-sm" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
            No custom geometry yet. Add a primitive to start building your own scene.
          </div>
        )}
      </div>
      <BenchmarkPanel />
      <ParameterStudyPanel />
    </div>
  );
}
