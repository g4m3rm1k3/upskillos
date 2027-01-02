import { useStudio } from "../../state/studioContext.js";
import BenchmarksTab from "./BenchmarksTab.jsx";
import FunctionsTab from "./FunctionsTab.jsx";
import LearnTab from "./LearnTab.jsx";

// The left pane: what to learn from and look up.
export default function BrowserPane() {
  const { C, browserPaneCssWidth, browserTab, interfaceLevel, setBrowserTab } = useStudio();
  const browserTabs = [
    { id: "examples", label: interfaceLevel === "guided" ? "Learn" : "Examples" },
    { id: "functions", label: "Functions" },
    ...(interfaceLevel === "advanced" ? [
      { id: "benchmarks", label: "Benchmarks" },
      { id: "notes", label: "Notes" },
    ] : []),
  ];

  return (
    <div
      className="flex max-h-[42vh] w-full shrink-0 flex-col border-b lg:max-h-none lg:w-[var(--browser-pane-width)] lg:border-b-0 lg:border-r"
      style={{ borderColor: C.border, background: C.surface3, "--browser-pane-width": browserPaneCssWidth }}
    >
      <div className="flex items-center gap-1 border-b px-3 py-2" style={{ borderColor: C.border }}>
        {browserTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setBrowserTab(tab.id)}
            className="rounded-md px-2.5 py-1 text-xs font-semibold"
            style={{
              background: browserTab === tab.id ? C.surface : "transparent",
              color: browserTab === tab.id ? C.text : C.muted,
              border:
                browserTab === tab.id
                  ? `1px solid ${C.border}`
                  : "1px solid transparent",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-auto p-3">
        {browserTab === "examples" && <LearnTab />}

        {browserTab === "functions" && <FunctionsTab />}

        {browserTab === "benchmarks" && <BenchmarksTab />}

        {browserTab === "notes" && (
          <div
            className="rounded-2xl border p-4 text-sm leading-6"
            style={{ borderColor: C.border, background: C.surface }}
          >
            <div className="mb-2 font-semibold">Roadmap</div>
            <div style={{ color: C.muted }}>
              The next MATLAB-like upgrades should focus on workflow: multi-file tabs,
              subplot layouts, surface commands backed by the app&apos;s 3D grapher, and
              more numeric helpers such as interpolation and integration tools.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
