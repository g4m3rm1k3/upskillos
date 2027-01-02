import PaneDivider from "../../components/PaneDivider.jsx";
import { useStudio } from "../../state/studioContext.js";
import BrowserPane from "./BrowserPane.jsx";
import ResultsPane from "./ResultsPane.jsx";
import ScriptEditor from "./ScriptEditor.jsx";

// Script mode: browser, editor and results side by side.
export default function ScriptWorkspace() {
  const { startBrowserPaneDrag, startRightPaneDrag, sidebarOpen } = useStudio();

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-auto lg:flex-row lg:overflow-hidden">
      {sidebarOpen && <BrowserPane />}

      {sidebarOpen && (
        <PaneDivider onMouseDown={startBrowserPaneDrag} title="Drag to resize example browser" borders="border-r" />
      )}

      <ScriptEditor />

      <PaneDivider onMouseDown={startRightPaneDrag} title="Drag to resize workspace pane" />

      <ResultsPane />
    </div>
  );
}
