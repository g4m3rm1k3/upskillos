import { useStudio } from "../../state/studioContext.js";

export default function VariablesTab() {
  const { C, displayWorkspaceItems } = useStudio();

  return (
    <div className="grid gap-2">
      {displayWorkspaceItems.length ? displayWorkspaceItems.map((item) => (
        <div key={item.name} className="rounded-2xl border p-3" style={{ borderColor: C.border, background: C.surface }}>
          <div className="text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: C.hint }}>
            {item.name}
          </div>
          <div className="mt-1 text-sm font-semibold">{item.preview}</div>
          <div className="mt-2 text-[11px]" style={{ color: C.muted }}>
            {item.className} • {item.size[0]}×{item.size[1]} • {item.bytes} bytes
          </div>
        </div>
      )) : (
        <div className="rounded-2xl border p-4 text-sm" style={{ borderColor: C.border, background: C.surface, color: C.muted }}>
          Run the current model to populate the workspace.
        </div>
      )}
    </div>
  );
}
