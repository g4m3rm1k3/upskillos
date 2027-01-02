import { OpenMatExampleLibraryModal } from "./components/OpenMatExampleLibraryModal.jsx";
import { EXAMPLES, SIMULATION_WORKSPACES } from "./data/examples.js";
import { OpenMatPlotWindow } from "./figures/OpenMatPlotWindow.jsx";
import HelpDrawer from "./panels/HelpDrawer.jsx";
import ScriptWorkspace from "./panels/script/ScriptWorkspace.jsx";
import AdvancedSimulation from "./panels/simulation/AdvancedSimulation.jsx";
import StudioHeader from "./panels/StudioHeader.jsx";
import StudioTutor from "./panels/StudioTutor.jsx";
import { OpenMatGuidedSimulation } from "./simulation/OpenMatGuidedSimulation.jsx";
import { StudioProvider } from "./state/studioContext.js";
import { useInteractiveTour } from "./state/useInteractiveTour.js";
import { useLiveControls } from "./state/useLiveControls.js";
import { useOpenMatApi } from "./state/useOpenMatApi.js";
import { useRunResults } from "./state/useRunResults.js";
import { useSceneEditing } from "./state/useSceneEditing.js";
import { useScriptRunner } from "./state/useScriptRunner.js";
import { useScriptTabs } from "./state/useScriptTabs.js";
import { useSessionActions } from "./state/useSessionActions.js";
import { useSessionFiles } from "./state/useSessionFiles.js";
import { useSimulationScene } from "./state/useSimulationScene.js";
import { useStudioLayout } from "./state/useStudioLayout.js";
import { useStudioTheme } from "./state/useStudioTheme.js";
import { useWorkbenchStudies } from "./state/useWorkbenchStudies.js";

// The OpenMAT studio. Each hook in state/ looks after one concern and may use the ones before it; the panels read
// them all through useStudio().
export default function OpenMatStudio() {
  const theme = useStudioTheme();
  const scripts = useScriptTabs();
  const layout = useStudioLayout();
  const results = useRunResults(layout);
  const scene = useSimulationScene(theme, layout, results);
  const tour = useInteractiveTour(theme, layout, results, scene);
  const editing = useSceneEditing(theme, layout, results, scene, tour);
  const runner = useScriptRunner(scripts, layout, results, scene, tour);
  const controls = useLiveControls(results, runner);
  const studies = useWorkbenchStudies(scripts, layout, results, scene, runner);
  const session = useSessionActions(scripts, layout, results, scene, tour, runner, studies);
  const files = useSessionFiles(scripts, layout, results, scene, studies, session);
  const api = useOpenMatApi(scripts, layout, results, scene, session, files);
  const studio = {
    ...theme,
    ...scripts,
    ...layout,
    ...results,
    ...scene,
    ...tour,
    ...editing,
    ...runner,
    ...controls,
    ...studies,
    ...session,
    ...files,
    ...api,
  };
  const {
    C, activeSimulation, activeWorkbenchEnrichment, controlSpecs, controlValues, dataImportRef,
    displayFigureJson, displayWorkspaceItems, displayedSimElements, exampleLibraryInitialId,
    exampleLibraryOpen, figureMeta, folderImportRef, helpOpen, importRef, importScriptOrData,
    importWorkspace, interfaceLevel, isPlotWindowOpen, loadExampleFromLibrary, openGrapher,
    openProjectFolder, openSimulationWorkspace, plotKind, runCode, running, setExampleLibraryOpen,
    setInterfaceLevel, setIsPlotWindowOpen, setPlotKind, shellRef, simulationMetricCards, surfaceConfig,
    updateControlValue, workspaceMode,
  } = studio;

  return (
    <StudioProvider value={studio}>
      <div
        ref={shellRef}
        className="flex h-full min-h-0 flex-col overflow-hidden rounded-[24px] border"
        style={{
          background: C.surface,
          borderColor: C.border,
          color: C.text,
          boxShadow: `0 24px 70px ${C.pageGlow}`,
        }}
      >
        <StudioHeader />
        <input
          ref={importRef}
          type="file"
          accept=".json"
          className="hidden"
          onChange={importWorkspace}
        />
        <input
          ref={dataImportRef}
          type="file"
          accept=".m,.csv,.tsv,.txt"
          className="hidden"
          onChange={importScriptOrData}
        />
        <input
          ref={folderImportRef}
          type="file"
          multiple
          webkitdirectory=""
          directory=""
          className="hidden"
          aria-label="Open project folder"
          onChange={openProjectFolder}
        />

        {workspaceMode === "sim" ? (
          interfaceLevel === "guided" ? (
            <OpenMatGuidedSimulation
              simulations={SIMULATION_WORKSPACES}
              activeSimulation={activeSimulation}
              onOpenSimulation={openSimulationWorkspace}
              onRun={runCode}
              running={running}
              controlSpecs={controlSpecs}
              controlValues={controlValues}
              onUpdateControl={updateControlValue}
              enrichment={activeWorkbenchEnrichment}
              workspaceItems={displayWorkspaceItems}
              metricCards={simulationMetricCards}
              figureJson={displayFigureJson}
              surfaceConfig={surfaceConfig}
              plotKind={plotKind}
              setPlotKind={setPlotKind}
              C={C}
              openGrapher={openGrapher}
              authoredElements={displayedSimElements}
              onOpenAdvanced={() => setInterfaceLevel("advanced")}
            />
          ) : <AdvancedSimulation />
        ) : <ScriptWorkspace />}

        <OpenMatPlotWindow
          isOpen={isPlotWindowOpen}
          onClose={() => setIsPlotWindowOpen(false)}
          figureJson={displayFigureJson}
          figureMeta={figureMeta}
          surfaceConfig={surfaceConfig}
          plotKind={plotKind}
          onOpenSeparate3D={() => surfaceConfig && openGrapher(surfaceConfig)}
          C={C}
        />

        {exampleLibraryOpen && (
          <OpenMatExampleLibraryModal
            key={exampleLibraryInitialId}
            examples={EXAMPLES}
            initialExampleId={exampleLibraryInitialId}
            C={C}
            onClose={() => setExampleLibraryOpen(false)}
            onLoadExample={loadExampleFromLibrary}
          />
        )}

        {helpOpen && <HelpDrawer />}
        <StudioTutor />
      </div>
    </StudioProvider>
  );
}
