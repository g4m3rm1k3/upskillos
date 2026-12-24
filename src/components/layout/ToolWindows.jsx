// Draws the windows the shell can open over any page: graphers, scratchpad,
// terminal, calculators, games, panels. What is open comes from useToolWindows;
// these components only draw it and report closes and switches back.
import { lazy } from "react";
import CompassQuickPanel from "../../features/compass/CompassQuickPanel.tsx";
import MontyAmbientNudge from "../../features/compass/components/MontyAmbientNudge.tsx";
import { useMontyContext } from "../../features/compass/MontyContext.tsx";
import ReferenceOverlay from "../ui/ReferenceOverlay.jsx";

const GlobalGrapher = lazy(() => import("../../tools/grapher-2d/index.jsx"));
const GlobalGrapher3D = lazy(() => import("../../tools/grapher-3d/index.jsx"));
const GlobalGrapherJSX = lazy(() => import("../../tools/grapher-jsx/index.jsx"));
const ScratchPad = lazy(() => import("../../tools/scratchpad/index.jsx"));
const MatrixReducer = lazy(() => import("../../tools/matrix-reducer/index.jsx"));
const MathOS = lazy(() => import("../../tools/math-os/MathOSWorkspace.tsx"));
const TICalc = lazy(() => import("../../tools/calculator/index.jsx"));
const SigmaCalc = lazy(() => import("../../tools/sigma/index.jsx"));
const PolyCalc = lazy(() => import("../../tools/polynomial/index.jsx"));
const LinearAlgebraCalc = lazy(() => import("../../tools/linear-algebra/index.jsx"));
const GrapherCalc = lazy(() => import("../../tools/grapher-calc/index.jsx"));
const HelpModal = lazy(() => import("../ui/HelpModal.jsx"));
const TerminalHub = lazy(() => import("../../tools/terminal-hub/TerminalHub.jsx"));
// Lazy: pulls in @mlc-ai/web-llm (a local LLM runtime) via useCompassAI —
// must not be in every page's bundle just because the taskbar button exists.
const MontyPanel = lazy(() => import("../../features/compass/components/MontyPanel.tsx"));
const ChatPanel = lazy(() => import("../tutor/ChatPanel.jsx"));
const TutorPanel = lazy(() => import("../tutor/TutorPanel.jsx"));
const WhatsNewModal = lazy(() => import("../ui/WhatsNewModal.jsx"));
const PhysicsPoolLab = lazy(() => import("../../games/pool/PhysicsPoolLab.jsx"));
const BasketballLab = lazy(() => import("../../games/basketball/BasketballLab.jsx"));
const MiniGolfGame = lazy(() => import("../../games/golf/MiniGolfGame.jsx"));
const FootballCalculus = lazy(() => import("../../games/football/FootballCalculus.jsx"));
const ChemistryPage = lazy(() => import("../../labs/chemistry/ChemistryPage.tsx"));
const PhysicsPage = lazy(() => import("../../labs/physics/PhysicsPage.jsx"));

// Each grapher can hand over to the other two.
const GRAPHER_VIEWS = [
  { id: "grapher2d", Component: GlobalGrapher, switches: { onSwitchTo3D: "grapher3d", onSwitchToJSX: "grapherJsx" } },
  { id: "grapher3d", Component: GlobalGrapher3D, switches: { onSwitchTo2D: "grapher2d", onSwitchToJSX: "grapherJsx" } },
  { id: "grapherJsx", Component: GlobalGrapherJSX, switches: { onSwitchTo2D: "grapher2d", onSwitchTo3D: "grapher3d" } },
];

function Graphers({ state, dispatch }) {
  return GRAPHER_VIEWS.map(({ id, Component, switches }) => {
    const handlers = Object.fromEntries(Object.entries(switches).map(([prop, to]) =>
      [prop, () => dispatch({ type: "switchGrapher", from: id, to })]));
    return (
      <Component
        key={id}
        isOpen={state.open[id]}
        launchConfig={state.open[id] ? state.grapherConfig : null}
        onClose={() => dispatch({ type: "closeGrapher", id })}
        {...handlers}
      />
    );
  });
}

function Scratch({ state, dispatch, isMobile }) {
  if (isMobile) return null;
  return (
    <ScratchPad
      isOpen={state.open.scratch}
      openFile={state.scratchFile}
      onClose={() => dispatch({ type: "closeScratch" })}
      onSnap={(side, width) => dispatch({ type: "snapScratch", side, width })}
    />
  );
}

function Monty() {
  const monty = useMontyContext();
  return (
    <>
      <MontyAmbientNudge />
      {monty.montyOpen && (
        <MontyPanel
          plans={monty.compass.plans}
          notes={monty.compass.notes}
          flashcards={monty.compass.flashcards}
          dueFlashcards={monty.compass.dueFlashcards}
          onClose={monty.closeMonty}
          questionTitle={monty.questionTitle}
          draftTitle={monty.draftTitle}
          draftActions={monty.draftActions}
          onIntake={monty.handleIntake}
          onAnswered={monty.handleAnswered}
          onConfirm={monty.handleConfirm}
          onCancelBreakdown={monty.handleCancelBreakdown}
        />
      )}
    </>
  );
}

/** A full-window game or lab with the shell's own frame around it. */
function FullWindow({ children, className = "" }) {
  return <div className={`fixed inset-0 z-[1700] flex flex-col bg-slate-950 ${className}`}>{children}</div>;
}

/** The windows offered over full-window routes (OpenMAT, CodeLens, the studio, …). */
export function ImmersiveToolWindows({ state, dispatch, isMobile }) {
  const close = (id) => () => dispatch({ type: "close", id });
  return (
    <>
      <Graphers state={state} dispatch={dispatch} />
      <Scratch state={state} dispatch={dispatch} isMobile={isMobile} />
      {state.open.matrixReducer && <MatrixReducer onBack={close("matrixReducer")} />}
      {state.open.grapherCalc && <GrapherCalc onClose={close("grapherCalc")} />}
      {state.open.compassQuick && <CompassQuickPanel onClose={close("compassQuick")} />}
      <Monty />
      <TerminalHub isOpen={state.open.terminal} onClose={close("terminal")} />
      <MathOS open={state.open.mathOs} onClose={close("mathOs")} lessonConfig={state.mathOsConfig} />
    </>
  );
}

/** Every window the shell offers over ordinary pages. */
export function ShellToolWindows({ state, dispatch, isMobile }) {
  const close = (id) => () => dispatch({ type: "close", id });
  const { open } = state;
  return (
    <>
      {open.matrixReducer && <MatrixReducer onBack={close("matrixReducer")} />}
      {open.compassQuick && <CompassQuickPanel onClose={close("compassQuick")} />}
      <Monty />
      <WhatsNewModal />
      <Graphers state={state} dispatch={dispatch} />
      <Scratch state={state} dispatch={dispatch} isMobile={isMobile} />
      <TerminalHub isOpen={open.terminal} onClose={close("terminal")} />
      <HelpModal isOpen={open.help} onClose={close("help")} />
      <MathOS open={open.mathOs} onClose={close("mathOs")} lessonConfig={state.mathOsConfig} />
      {open.calculator && <TICalc onClose={close("calculator")} />}
      {open.sigma && <SigmaCalc onClose={close("sigma")} />}
      {open.polynomial && <PolyCalc onClose={close("polynomial")} />}
      {open.linearAlgebra && <LinearAlgebraCalc onClose={close("linearAlgebra")} />}
      {open.grapherCalc && <GrapherCalc onClose={close("grapherCalc")} />}
      {state.referenceKey && (
        // Below the 52px nav bar, which is drawn above it: starting at the top hid the
        // overlay's own header and its close button behind the nav.
        <div style={{ position: "fixed", top: 52, left: 0, right: 0, bottom: 0, zIndex: 300 }}>
          <ReferenceOverlay activeKey={state.referenceKey} onClose={() => dispatch({ type: "showReference", key: null })} />
        </div>
      )}
      {open.pool && <PhysicsPoolLab onClose={close("pool")} />}
      {open.basketball && <BasketballLab onClose={close("basketball")} />}
      {open.golf && <MiniGolfGame onClose={close("golf")} />}
      <ChatPanel isOpen={open.chat} onClose={close("chat")} />
      <TutorPanel lesson={null} />

      {open.football && (
        <FullWindow className="overflow-auto">
          <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800 shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-xl">🏈</span>
              <span className="font-bold text-white text-sm">
                Football Calculus
              </span>
              <span className="text-xs text-slate-500 ml-2">
                Integration · Optimization · Related Rates
              </span>
            </div>
            <button
              onClick={close("football")}
              className="text-slate-400 hover:text-white p-1.5 rounded hover:bg-slate-800 transition-colors"
            >
              ✕
            </button>
          </div>
          <div className="flex-1 p-4 overflow-auto">
            <FootballCalculus />
          </div>
        </FullWindow>
      )}
      {open.chemistry && <FullWindow><ChemistryPage onClose={close("chemistry")} /></FullWindow>}
      {open.physics && <FullWindow><PhysicsPage onClose={close("physics")} /></FullWindow>}
    </>
  );
}
