import { useStudio } from "../../state/studioContext.js";

export default function TourCard() {
  const {
    C, activeInteractiveTour, activeInteractiveTourStep, closeInteractiveTour, interactiveTour,
    interactiveTourOverlayPosition, interactiveTourProgressLabel,
  } = useStudio();

  return (
    <div
      className="pointer-events-auto absolute z-20 w-[340px] rounded-2xl border p-4 shadow-2xl"
      style={{
        ...interactiveTourOverlayPosition,
        borderColor: C.border,
        background: "linear-gradient(180deg, rgba(23,105,209,0.18), rgba(8,15,31,0.92))",
        backdropFilter: "blur(12px)",
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
            Interactive Tour
          </div>
          <div className="mt-1 text-sm font-semibold">
            {activeInteractiveTour.title}
          </div>
          <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
            {activeInteractiveTour.subtitle}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ background: C.surface, color: C.blue }}>
            {interactiveTour.stepIndex >= activeInteractiveTour.steps.length ? "Complete" : `Step ${interactiveTourProgressLabel}`}
          </span>
          <button
            type="button"
            onClick={closeInteractiveTour}
            className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
            style={{ borderColor: C.border, background: C.surface, color: C.text }}
          >
            Close
          </button>
        </div>
      </div>
      {interactiveTour.stepIndex < activeInteractiveTour.steps.length ? (
        <div className="mt-3 rounded-xl border px-3 py-3" style={{ borderColor: C.border, background: C.surface }}>
          <div className="text-sm font-semibold">{activeInteractiveTourStep?.title}</div>
          <div className="mt-1 text-xs leading-6" style={{ color: C.muted }}>
            {activeInteractiveTourStep?.body}
          </div>
          <div className="mt-3 text-[11px]" style={{ color: C.hint }}>
            Look for the blinking highlighted control in the real UI. The tour advances automatically when you complete that step.
          </div>
        </div>
      ) : (
        <div className="mt-3 rounded-xl border px-3 py-3" style={{ borderColor: C.border, background: C.surface }}>
          <div className="text-sm font-semibold">Tour complete</div>
          <div className="mt-1 text-xs leading-6" style={{ color: C.muted }}>
            You have run the bench, played the motion, selected a part, changed the original model, and restored the default scene. Restart it any time from Start Tour.
          </div>
        </div>
      )}
    </div>
  );
}
