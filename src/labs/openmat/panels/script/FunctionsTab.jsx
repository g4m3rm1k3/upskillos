import { useMemo } from "react";
import { OPENMAT_HELP_SECTIONS } from "../../data/helpSections.js";
import { useStudio } from "../../state/studioContext.js";

export default function FunctionsTab() {
  const { C, functionQuery, setFunctionQuery } = useStudio();
  const filteredHelpSections = useMemo(() => {
    const query = functionQuery.trim().toLowerCase();
    if (!query) return OPENMAT_HELP_SECTIONS;
    return OPENMAT_HELP_SECTIONS
      .map((section) => ({
        ...section,
        lines: section.lines.filter((line) => `${section.title} ${line}`.toLowerCase().includes(query)),
      }))
      .filter((section) => section.lines.length > 0);
  }, [functionQuery]);

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
        <div className="text-sm font-semibold">Function reference</div>
        <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
          Search the functions documented by the current OpenMAT engine.
        </div>
        <input
          type="search"
          value={functionQuery}
          onChange={(event) => setFunctionQuery(event.target.value)}
          placeholder="Search, for example: atan2d, svd, fprintf"
          className="mt-3 w-full rounded-xl border px-3 py-2 text-sm outline-none"
          style={{ borderColor: C.border, background: C.surface2, color: C.text }}
        />
      </div>
      {filteredHelpSections.map((section) => (
        <section key={section.title} className="rounded-2xl border p-3" style={{ borderColor: C.border, background: C.surface }}>
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: C.hint }}>{section.title}</h3>
          <div className="mt-2 grid gap-1.5">
            {section.lines.map((line) => (
              <code key={line} className="rounded-lg border px-2.5 py-2 text-[11px] leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.text }}>
                {line}
              </code>
            ))}
          </div>
        </section>
      ))}
      {!filteredHelpSections.length && (
        <div className="rounded-2xl border p-4 text-sm" style={{ borderColor: C.border, background: C.surface, color: C.muted }}>
          No documented function matches “{functionQuery}”.
        </div>
      )}
    </div>
  );
}
