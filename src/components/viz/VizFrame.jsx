import { lazy, Suspense, useEffect, useMemo, useRef, useState, Component } from "react";
import { useLocation } from "react-router-dom";

class VizErrorBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  componentDidCatch(error) {
    console.error(`[VizFrame:${this.props.vizId}]`, error.message)
  }
  render() {
    if (this.state.error) {
      return (
        <div className="flex flex-col items-center justify-center py-10 px-4 text-center rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/40">
          <span className="text-2xl mb-2">⚠️</span>
          <p className="text-sm font-semibold text-red-700 dark:text-red-400">
            {this.props.vizId} failed to render
          </p>
          <p className="text-xs text-red-500 dark:text-red-500 mt-1 font-mono">
            {this.state.error.message}
          </p>
        </div>
      )
    }
    return this.props.children
  }
}

// Auto-discover all viz files living in course packages
const _COURSE_VIZZES = import.meta.glob('../../courses/*/viz/*.{jsx,js}')
const VIZ_REGISTRY = Object.fromEntries(
  Object.entries(_COURSE_VIZZES).map(([path, loader]) => {
    const stem = path.split('/').pop().replace(/\.(jsx|js)$/, '')
    return [stem, lazy(loader)]
  })
)

// Residual: things not yet in a course viz folder
Object.assign(VIZ_REGISTRY, {
  // ── Shared notebook components ───────────────────────────────────────────
  PythonNotebook:       lazy(() => import("../notebooks/PythonNotebook.jsx")),
  CppNotebook:          lazy(() => import("../notebooks/CppNotebook.jsx")),
  PySideNotebook:       lazy(() => import("../notebooks/PySideNotebook.jsx")),
  NativeRunNotebook:    lazy(() => import("../notebooks/NativeRunNotebook.jsx")),
  FigureRenderer:       lazy(() => import("../notebooks/FigureRenderer.jsx")),
  JSNotebook:           lazy(() => import("../notebooks/JSNotebook.jsx")),
  SQLNotebook:          lazy(() => import("../notebooks/SQLNotebook.jsx")),
  OpenMatNotebook:      lazy(() => import("../notebooks/OpenMatNotebook.jsx")),
  ScienceNotebook:      lazy(() => import("../../courses/geometry/viz/ScienceNotebook.jsx")),

  // ── Labs & Games (not yet in a course viz package) ──────────────────────
  MiniGolfGame:         lazy(() => import("../../games/golf/MiniGolfGame.jsx")),
  FootballCalculus:     lazy(() => import("../../games/football/FootballCalculus.jsx")),
  CNCLab:               lazy(() => import("../../labs/cnc-sim/cnc/CNCLab.jsx")),
  ErrorAccumulationLab: lazy(() => import("../../labs/cnc-sim/cnc/ErrorAccumulationLab.jsx")),
  CNCBackplot:          lazy(() => import("../../labs/cnc-sim/cnc/CNCBackplot.jsx")),
  CNCMacroLab:          lazy(() => import("../../labs/cnc-sim/cnc/CNCMacroLab.jsx")),
  GcodeNotebook:        lazy(() => import("../../labs/cnc-sim/cnc/GcodeNotebook.jsx")),
  CNCAxesExplorer:      lazy(() => import("../../labs/cnc-sim/cnc/CNCAxesExplorer.jsx")),
  CNCChainDiagram:      lazy(() => import("../../labs/cnc-sim/cnc/CNCChainDiagram.jsx")),
  CNCClosedLoopSim:     lazy(() => import("../../labs/cnc-sim/cnc/CNCClosedLoopSim.jsx")),
  CNCDialectTable:      lazy(() => import("../../labs/cnc-sim/cnc/CNCDialectTable.jsx")),
  CNCHistoryTimeline:   lazy(() => import("../../labs/cnc-sim/cnc/CNCHistoryTimeline.jsx")),
  CNCMachineTypes:      lazy(() => import("../../labs/cnc-sim/cnc/CNCMachineTypes.jsx")),
  LinearInterpolationViz: lazy(() => import("../../labs/cnc-sim/cnc/LinearInterpolationViz.jsx")),
  PLCLadderSim:         lazy(() => import("../../labs/plc-lab/plc/PLCLadderSim.jsx")),
  PLCLadderPractice:    lazy(() => import("../../labs/plc-lab/plc/PLCLadderPractice.jsx")),
  PLCScanCycleViz:      lazy(() => import("../../labs/plc-lab/plc/PLCScanCycleViz.jsx")),
  PLCHardwareViz:       lazy(() => import("../../labs/plc-lab/plc/PLCHardwareViz.jsx")),
  CardDiceLab:          lazy(() => import("../../labs/odds-lab/CardDiceLab.jsx")),
  LogicSim:             lazy(() => import("../../labs/logic-sim/LogicSim.jsx")),
  PeriodicTable:        lazy(() => import("../../labs/chemistry/PeriodicTable.tsx")),
  MoleculeBuilder:      lazy(() => import("../../labs/chemistry/MoleculeBuilder.tsx")),
  // Note: WhyChemistry is NOT registered here — the lesson-embeddable version
  // lives at courses/chemistry/viz/WhyChemistry.jsx and is picked up by the
  // glob above. Registering a second entry here would shadow it.
  VideoEmbed:           lazy(() => import("./VideoEmbed.jsx")),
  SVGDiagram:           lazy(() => import("../../courses/calculus/viz/SVGDiagram.jsx")),
});

// Vizzes that work fine on a phone-sized screen
const PHONE_OK = new Set([
  "PythonNotebook",
  "CppNotebook",
  "OpenMatNotebook",
  "JSNotebook",
  "SQLNotebook",
  "ScienceNotebook",
  "SimNotebook",
  "VideoEmbed",
  "VideoCarousel",
]);

function VizSkeleton() {
  return (
    <div className="animate-pulse bg-slate-200 dark:bg-slate-800 rounded-lg h-64 flex items-center justify-center">
      <span className="text-app-muted text-sm">
        Loading visualization…
      </span>
    </div>
  );
}

export default function VizFrame({ id, initialProps = {}, title }) {
  const [params, setParams] = useState(initialProps);
  const [isExpanded, setIsExpanded] = useState(false);
  const frameRef = useRef(null);
  const [isPhone, setIsPhone] = useState(() => window.innerWidth < 640);
  const VizComponent = VIZ_REGISTRY[id];
  const initialPropsKey = useMemo(
    () => JSON.stringify(initialProps ?? {}),
    [initialProps],
  );
  const location = useLocation();
  // Stable per-viz-per-page identity, used only as a React re-mount key below.
  const pinId = `${id}::${location.pathname}`;

  useEffect(() => {
    setParams(initialProps ?? {});
  }, [id, initialPropsKey]);

  useEffect(() => {
    const h = () => setIsPhone(window.innerWidth < 640);
    window.addEventListener("resize", h);
    return () => window.removeEventListener("resize", h);
  }, []);

  useEffect(() => {
    const frame = frameRef.current;
    if (!isExpanded || !frame?.showPopover) return;
    frame.showPopover();
    const closed = (event) => { if (event.target === frame && event.newState === "closed") setIsExpanded(false); };
    frame.addEventListener("toggle", closed);   // Escape closes it without a click on our button
    return () => frame.removeEventListener("toggle", closed);
  }, [isExpanded]);

  if (!VizComponent) {
    if (import.meta.env.DEV) {
      return (
        <div className="my-4 rounded-lg border-2 border-dashed border-amber-400 bg-amber-50 dark:bg-amber-950/30 p-4 text-center">
          <p className="text-xs font-mono font-bold text-amber-700 dark:text-amber-400">
            ⚠ Unknown viz id:{" "}
            <span className="bg-amber-100 dark:bg-amber-900/50 px-1 rounded">
              {id}
            </span>
          </p>
          <p className="mt-1 text-xs text-amber-600 dark:text-amber-500">
            Register it in VizFrame.jsx → VIZ_REGISTRY
          </p>
        </div>
      );
    }
    return null;
  }

  // On phone-sized screens (< 640px), most interactive vizzes don't work well.
  // Show a "Desktop only" placeholder unless this viz is known to work on phones.
  if (!isExpanded && isPhone && !PHONE_OK.has(id)) {
    return (
      <div id={`viz-${id}`} className="viz-frame rounded-xl overflow-hidden">
        <div className="flex flex-col items-center justify-center py-8 px-4 text-center bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl">
          <span className="text-3xl mb-2">🖥️</span>
          <p className="font-semibold text-slate-700 dark:text-slate-300 text-sm">
            Desktop &amp; tablet only
          </p>
          <p className="text-xs text-app-muted mt-1">
            This interactive works best on a larger screen
          </p>
        </div>
      </div>
    );
  }

  const content = (
    <VizErrorBoundary vizId={id}>
      <Suspense fallback={<VizSkeleton />}>
        <VizComponent key={pinId} params={params} onParamChange={setParams} />
      </Suspense>
    </VizErrorBoundary>
  );

  // Notebooks bring their own panel; the other vizzes get a card.
  const ownPanel = PHONE_OK.has(id);
  const frameClass = isExpanded
    ? "fixed inset-0 z-[100] m-0 flex h-full max-h-none w-full max-w-none flex-col overflow-hidden border-0 bg-app-bg p-0 text-app-text"
    : `viz-frame relative w-full max-w-full ${ownPanel ? "overflow-hidden" : "overflow-x-auto rounded-xl bg-slate-50 dark:bg-slate-900"}`;

  // Only classes change between the two sizes. The viz stays where it is on the page, so it keeps
  // what the learner typed. The `popover` attribute lets the browser draw it above everything else.
  return (
    <div
      ref={frameRef}
      id={`viz-${id}`}
      popover={isExpanded ? "auto" : undefined}
      className={frameClass}
    >
      {/* Hidden until dev mode is toggled with Shift+D */}
      <div className="dev-viz-label absolute top-0 left-0 z-[9999] items-center gap-1.5 px-2 py-1 rounded-br-lg bg-amber-400 text-slate-900 pointer-events-none select-none">
        <span className="text-[10px] font-black uppercase tracking-widest">VIZ</span>
        <span className="text-xs font-mono font-bold">{id}</span>
      </div>
      <FrameHeader title={title} isExpanded={isExpanded} isCard={!ownPanel} onToggle={() => setIsExpanded((open) => !open)} />
      <div className={isExpanded ? "flex-1 overflow-auto p-4 sm:p-6" : ownPanel ? "" : "p-2"}>
        <div className={isExpanded ? "mx-auto w-full max-w-5xl" : ""}>{content}</div>
      </div>
    </div>
  );
}

// A row of its own above the viz, so that the button never covers the viz's own buttons.
function FrameHeader({ title, isExpanded, isCard, onToggle }) {
  const button = (
    <button
      type="button"
      onClick={onToggle}
      className={`ml-auto flex-shrink-0 rounded border border-app-line px-2 py-0.5 text-xs text-app-muted hover:border-app-accent hover:text-app-text ${isExpanded ? "" : "hidden sm:block"}`}
    >
      {isExpanded ? "✕ Close" : "⛶ Expand"}
    </button>
  );
  if (isExpanded) {
    return (
      <div className="flex flex-shrink-0 items-center gap-4 border-b border-app-line bg-app-panel px-5 py-3">
        <h2 className="truncate text-sm font-bold text-app-text">{title || "Interactive"}</h2>
        {button}
      </div>
    );
  }
  return (
    <div className={`flex items-center gap-4 ${isCard ? "px-2 pt-2" : "pb-1"}`}>
      {isCard && title && <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">{title}</p>}
      {button}
    </div>
  );
}
