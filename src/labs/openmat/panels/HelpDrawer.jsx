import { X } from "lucide-react";
import openMatGuide from "../../../../docs/guides/openmat.md?raw";
import MarkdownProse from "../../../components/math/MarkdownProse.jsx";
import { useStudio } from "../state/studioContext.js";

export default function HelpDrawer() {
  const { C, setHelpOpen } = useStudio();

  return (
    <div
      className="fixed inset-0 z-[130] flex items-stretch justify-end bg-slate-950/55 backdrop-blur-[2px]"
      onClick={() => setHelpOpen(false)}
    >
      <div
        className="flex h-full w-full max-w-[900px] flex-col border-l shadow-2xl"
        style={{ borderColor: C.border, background: C.isDark ? "#07101d" : "#ffffff" }}
        onClick={(event) => event.stopPropagation()}
      >
        <div
          className="flex items-center justify-between gap-3 border-b px-5 py-4"
          style={{ borderColor: C.border }}
        >
          <div className="min-w-0">
            <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
              OpenMAT Help
            </div>
            <div className="mt-1 text-sm" style={{ color: C.muted }}>
              Rendered from <code>docs/guides/openmat.md</code> so the in-app help stays aligned with the docs.
            </div>
          </div>
          <button
            type="button"
            onClick={() => setHelpOpen(false)}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
            style={{ borderColor: C.border, background: C.surface2, color: C.text }}
            title="Close help"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-auto px-5 py-5" style={{ background: C.isDark ? "#07101d" : "#ffffff" }}>
          <MarkdownProse
            text={openMatGuide}
            className="[&_code]:rounded [&_code]:bg-slate-100 [&_code]:px-1.5 [&_code]:py-0.5 dark:[&_code]:bg-slate-800"
          />
        </div>
      </div>
    </div>
  );
}
