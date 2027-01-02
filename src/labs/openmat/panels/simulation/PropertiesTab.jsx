import { OpenMatTooltip } from "../../components/OpenMatTooltip.jsx";
import { formatUnit, getPropertyFieldUnit } from "../../data/enrichments.js";
import { getSimElementAttachmentPoints } from "../../simulation/attachments.js";
import { getSimulationPropertyValue, getSimulationRoleMeta } from "../../simulation/elementProperties.js";
import { getSimulationQuickStart } from "../../simulation/guidedScenes.js";
import { useStudio } from "../../state/studioContext.js";

export default function PropertiesTab() {
  const {
    C, activeSimulation, beginMateFromSelectedAttachment, cancelPendingMate, controlSpecs,
    convertSelectedSimulationElement, createJointFromAttachment, deleteSelectedSimulationElement,
    openScratchGeometryTool, pendingMateSource, selectedAttachment, selectedAttachmentId,
    selectedSimElement, selectedSimElementPropertySchema, setSelectedAttachmentId,
    updateSelectedSimulationElement,
  } = useStudio();

  return (
    <div className="grid gap-3">
      {selectedSimElement ? (
        <>
          <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
            <div className="mb-2 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold">{selectedSimElement.name}</div>
                <div className="mt-1 text-[11px]" style={{ color: C.muted }}>
                  {getSimulationRoleMeta(selectedSimElement.role).label} • {selectedSimElement.type}
                </div>
              </div>
              <button
                type="button"
                onClick={deleteSelectedSimulationElement}
                className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                style={{ borderColor: C.border, background: C.surface2, color: C.red }}
              >
                Delete
              </button>
            </div>

            <div className="mb-3 grid gap-2">
              {["rod", "spring", "mass", "anchor", "support", "force"].map((role) => {
                const meta = getSimulationRoleMeta(role);
                return (
                <OpenMatTooltip key={role} content={`${meta.label}: ${meta.description}`} fullWidth>
                  <button
                    type="button"
                    onClick={() => convertSelectedSimulationElement(role)}
                    className="w-full rounded-xl border px-3 py-2 text-left text-sm font-semibold capitalize"
                    style={{
                      borderColor: selectedSimElement.role === role ? C.blue : C.border,
                      background: selectedSimElement.role === role ? C.surface2 : C.surface,
                      color: selectedSimElement.role === role ? C.blue : C.text,
                    }}
                  >
                    <div>{meta.label}</div>
                    <div className="mt-1 text-[11px] font-normal normal-case" style={{ color: selectedSimElement.role === role ? C.blue : C.muted }}>
                      {meta.description}
                    </div>
                  </button>
                </OpenMatTooltip>
              )})}
            </div>

            {selectedSimElement.source?.kind === "scratch" && (
              <div className="mb-3 rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                Linked to ScratchPad geometry #{selectedSimElement.source.shapeId}. Shape edits there can sync back into this scene.
              </div>
            )}

            <OpenMatTooltip content="Open ScratchPad, edit or select one shape, then send it back to replace the currently selected scene part." fullWidth>
              <button
                type="button"
                onClick={openScratchGeometryTool}
                className="mb-3 w-full rounded-xl border px-3 py-2 text-left text-sm font-semibold"
                style={{ borderColor: C.border, background: C.surface2, color: C.text }}
              >
                Replace This Part From ScratchPad
              </button>
            </OpenMatTooltip>
            <div className="mb-3 text-[11px] leading-5" style={{ color: C.muted }}>
              Select a scene part first, open ScratchPad, choose one shape, then send it back to replace this part.
            </div>

            <div className="grid gap-2">
              <div className="grid gap-2 md:grid-cols-2">
                {selectedSimElementPropertySchema.map((field) => (
                  <div
                    key={field.field}
                    className={field.type === "text" ? "grid gap-1 md:col-span-2" : "grid gap-1"}
                  >
                    <label className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.hint }}>
                      {field.label}{formatUnit(getPropertyFieldUnit(field))}
                    </label>
                    <input
                      type={field.type === "text" ? "text" : "number"}
                      min={field.type === "number" ? field.min : undefined}
                      max={field.type === "number" ? field.max : undefined}
                      step={field.type === "number" ? field.step : undefined}
                      value={getSimulationPropertyValue(selectedSimElement, field.field)}
                      onChange={(event) => updateSelectedSimulationElement(field.field, event.target.value)}
                      className="rounded-xl border px-3 py-2 text-sm outline-none"
                      style={{ borderColor: C.border, background: C.surface2, color: C.text }}
                    />
                  </div>
                ))}
              </div>

              {selectedSimElement.type === "polygon" && (
                <div className="rounded-xl border px-3 py-2 text-sm" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                  Polygon vertices are edited directly in the viewport by dragging attachment points.
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
            <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
              Attachment points
            </div>
            <div className="mb-3 text-[11px] leading-5" style={{ color: C.muted }}>
              Pick a point on this part, then either create a free joint marker or start a Mate to snap that point onto another part.
            </div>
            <div className="grid gap-2">
              {getSimElementAttachmentPoints(selectedSimElement).map((point) => {
                const active = selectedAttachmentId === point.id;
                return (
                  <button
                    key={point.id}
                    type="button"
                    onClick={() => setSelectedAttachmentId(point.id)}
                    className="rounded-xl border px-3 py-2 text-left"
                    style={{ borderColor: active ? C.blue : C.border, background: active ? C.surface2 : C.surface, color: C.text }}
                  >
                    <div className="text-sm font-semibold">{point.label}</div>
                    <div className="mt-1 text-[11px]" style={{ color: C.muted }}>
                      ({point.x.toFixed(1)}, {point.y.toFixed(1)})
                    </div>
                  </button>
                );
              })}
            </div>
            {pendingMateSource ? (
              <div className="mt-3 rounded-xl border px-3 py-3 text-sm" style={{ borderColor: C.teal, background: C.surface2, color: C.text }}>
                <div className="font-semibold">Mate mode active</div>
                <div className="mt-1 text-[11px] leading-5" style={{ color: C.muted }}>
                  Click an attachment point on another part in the viewport to snap this point into place.
                </div>
                <button
                  type="button"
                  onClick={cancelPendingMate}
                  className="mt-3 w-full rounded-xl border px-3 py-2 text-sm font-semibold"
                  style={{ borderColor: C.border, background: C.surface, color: C.text }}
                >
                  Cancel Mate
                </button>
              </div>
            ) : (
              <div className="mt-3 grid gap-2">
                <OpenMatTooltip content="Start an assembly-style mate. After clicking this, pick an attachment point on another part to snap the selected point there." fullWidth>
                  <button
                    type="button"
                    onClick={beginMateFromSelectedAttachment}
                    disabled={!selectedAttachment}
                    className="w-full rounded-xl border px-3 py-2 text-sm font-semibold"
                    style={{ borderColor: C.border, background: C.surface2, color: selectedAttachment ? C.text : C.hint, opacity: selectedAttachment ? 1 : 0.55 }}
                  >
                    Start Mate From Selected Point
                  </button>
                </OpenMatTooltip>
                <OpenMatTooltip content="Drop a free joint marker at the selected point so you can use it as a visible pivot or reference point." fullWidth>
                  <button
                    type="button"
                    onClick={createJointFromAttachment}
                    disabled={!selectedAttachment}
                    className="w-full rounded-xl border px-3 py-2 text-sm font-semibold"
                    style={{ borderColor: C.border, background: C.surface2, color: selectedAttachment ? C.text : C.hint, opacity: selectedAttachment ? 1 : 0.55 }}
                  >
                    Create Joint Marker From Selected Point
                  </button>
                </OpenMatTooltip>
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="rounded-2xl border p-4 text-sm" style={{ borderColor: C.border, background: C.surface, color: C.muted }}>
          <div className="font-semibold" style={{ color: C.text }}>No part selected yet</div>
          <div className="mt-2">
            Select a scene part in the viewport or object list to rename it, change what it means physically, replace it from ScratchPad, or mate one of its points to another part.
          </div>
          <div className="mt-3 grid gap-2">
            {getSimulationQuickStart(activeSimulation, controlSpecs.some((control) => control.type === "animate")).slice(1, 4).map((item) => (
              <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
                {item}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
