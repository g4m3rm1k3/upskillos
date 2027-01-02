import LeftPanel from "./panels/LeftPanel.jsx";
import RightPanel from "./panels/RightPanel.jsx";
import TopBar from "./panels/TopBar.jsx";
import ControlBar from "./panels/view/ControlBar.jsx";
import Viewport from "./panels/view/Viewport.jsx";
import { SimProvider } from "./state/simContext.js";
import { useBackplot } from "./state/useBackplot.js";
import { useCoordinateSystems } from "./state/useCoordinateSystems.js";
import { useEngineRun } from "./state/useEngineRun.js";
import { useFlatViewport } from "./state/useFlatViewport.js";
import { useJog } from "./state/useJog.js";
import { useMachine } from "./state/useMachine.js";
import { useMachineChange } from "./state/useMachineChange.js";
import { usePlayback } from "./state/usePlayback.js";
import { useProjectActions } from "./state/useProjectActions.js";
import { useProjectFiles } from "./state/useProjectFiles.js";
import { useSetupFiles } from "./state/useSetupFiles.js";
import { useSimLayout } from "./state/useSimLayout.js";
import { useSimStyles } from "./state/useSimStyles.js";
import { useSketch } from "./state/useSketch.js";
import { useStock } from "./state/useStock.js";
import { useToolTable } from "./state/useToolTable.js";

// The CNC simulator: a G-code program running on a mill or lathe. Each hook in state/ looks after one concern and
// may use the ones before it; the panels read them all through useSim().
export default function CNCSimPro({ importedGCode = null, keepsWork = false } = {}) {
  const styles = useSimStyles();
  const layout = useSimLayout();
  const machine = useMachine({ keepsWork });
  const toolTable = useToolTable(styles, machine);
  const setup = useStock(styles);
  const project = useProjectFiles(layout, machine, { keepsWork, importedGCode });
  const run = useEngineRun(machine, toolTable, project);
  const coordinates = useCoordinateSystems(setup, run);
  const change = useMachineChange(machine, setup, project, run, coordinates, { keepsWork });
  const playback = usePlayback(machine, run);
  const actions = useProjectActions(machine, project, run);
  const sketch = useSketch(layout, machine, toolTable, project, run);
  const viewport = useFlatViewport(styles, machine, toolTable, setup, run, sketch);
  const jogging = useJog(run, playback, sketch, viewport);
  const backplot = useBackplot(machine, setup, run, coordinates, viewport);
  const files = useSetupFiles(machine, toolTable, setup, project, run, coordinates, sketch);
  const sim = {
    ...styles,
    ...layout,
    ...machine,
    ...toolTable,
    ...setup,
    ...project,
    ...run,
    ...coordinates,
    ...change,
    ...playback,
    ...actions,
    ...sketch,
    ...viewport,
    ...jogging,
    ...backplot,
    ...files,
  };
  const { CSS, resizingRightRef, rightPanelWidth } = sim;

  return (
    <SimProvider value={sim}>
      <style>{CSS}</style>
      <div className="sim">
        <TopBar />

        <div
          className="main"
          style={{
            gridTemplateColumns: `260px minmax(320px,1fr) 6px ${rightPanelWidth}px`,
          }}
        >
          <LeftPanel />

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              minWidth: 0,
            }}
          >
            <ControlBar />

            <Viewport />
          </div>

          <div
            className="splitter"
            onMouseDown={() => {
              resizingRightRef.current = true;
            }}
          />

          <RightPanel />
        </div>
      </div>
    </SimProvider>
  );
}
