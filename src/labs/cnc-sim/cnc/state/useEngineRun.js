import { useCallback, useEffect, useRef, useState } from "react";
import { CNCEngine, MACHINE_DEFINITIONS } from "../../../../engines/cnc/CNCEngine.js";
import { channelStateToMs, formatEngineDiagnostics } from "../sim/engineBridge.js";
import { initMS } from "../sim/machinePresets.js";
import { validateProjectFiles } from "../sim/projectFiles.js";

// The engine with the program loaded: reload() parses it, and a worker works out the whole path for the picture.
export function useEngineRun(machine, toolTable, project) {
  const { machDefId } = machine;
  const { toolUnits, toolUnitsRef, tools, toolsRef } = toolTable;
  const { compileProjectSources, projectFiles, projectFilesRef, setValidationIssues } = project;

  const [ms, setMs] = useState(initMS);
  const [blocks, setBlocks] = useState([]);
  const [channelBlocks, setChannelBlocks] = useState([[]]);
  const [channelStates, setChannelStates] = useState([]);
  const [activeChannel, setActiveChannel] = useState(0);
  const [pathPts, setPathPts] = useState([]);

  const [pStats, setPStats] = useState({
    blocks: 0,
    rapid: 0,
    cut: 0,
    arc: 0,
    tc: 0,
    time: 0,
    dist: 0,
    units: "mm",
  });

  const [curPt, setCurPt] = useState(0);
  const [pointer, setPointer] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  // What a lathe has cut so far: the radius xr reached at each z.
  const [matRemoval, setMatRemoval] = useState([]);

  const [toolPathStep, setToolPathStep] = useState(0);
  const [alarms, setAlarms] = useState([]);
  const pathRef = useRef([]);
  const msRef = useRef(ms);
  const activeChannelRef = useRef(activeChannel);
  const playRef = useRef(null);
  const editorReloadRef = useRef(null);
  const engineRef = useRef(null);
  const backplotWorkerRef = useRef(null);
  const backplotRequestRef = useRef(0);
  const backplotAlarmsRef = useRef([]);
  const doneRef = useRef(false);
  const playingRef = useRef(false);
  const remRef = useRef([]);

  // Timers and the engine read these outside a render, so each ref follows its state.
  useEffect(() => {
    msRef.current = ms;
  }, [ms]);

  useEffect(() => {
    activeChannelRef.current = activeChannel;
  }, [activeChannel]);

  useEffect(() => {
    pathRef.current = pathPts;
  }, [pathPts]);

  useEffect(() => {
    playingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    if (typeof Worker === "undefined") return undefined;
    const worker = new Worker(new URL("../cncEngine.worker.js", import.meta.url), {
      type: "module",
    });
    worker.onmessage = ({ data }) => {
      if (!data || data.requestId !== backplotRequestRef.current) return;
      if (data.error) {
        const next = [`ERROR: Backplot worker failed: ${data.error}`];
        backplotAlarmsRef.current = next;
        setAlarms(next);
        return;
      }
      const nextPath = Array.isArray(data.pathPoints) ? data.pathPoints : [];
      const nextAlarms = formatEngineDiagnostics(data.diagnostics);
      pathRef.current = nextPath;
      backplotAlarmsRef.current = nextAlarms;
      setPathPts(nextPath);
      setPStats(data.stats || { blocks: 0, rapid: 0, cut: 0, arc: 0, tc: 0, time: 0, dist: 0, units: "mm" });
      setAlarms(nextAlarms);
    };
    worker.onerror = (event) => {
      const next = [`ERROR: Backplot worker failed: ${event.message || "unknown error"}`];
      backplotAlarmsRef.current = next;
      setAlarms(next);
    };
    backplotWorkerRef.current = worker;
    return () => {
      worker.terminate();
      backplotWorkerRef.current = null;
    };
  }, []);

  const reload = useCallback(
    (src, options = {}) => {
      const s = src ?? compileProjectSources();
      const defId = options.machDefId || machDefId;
      const def =
        MACHINE_DEFINITIONS[defId] || MACHINE_DEFINITIONS["fanuc_mill"];

      setValidationIssues(validateProjectFiles(projectFilesRef.current, def));
      const engine = new CNCEngine(def);
      engine.setToolTable(toolsRef.current, toolUnitsRef.current);
      const workOffsets = options.offsets || msRef.current.offsets;
      engine.setWorkOffsets(workOffsets);
      const processingAlarms = [];
      const worker = backplotWorkerRef.current;
      try {
        engine.loadPrograms(s, { buildPath: !worker });
      } catch (err) {
        console.error("Engine processing error:", err);
        processingAlarms.push(`ERROR: Parse/trace failure: ${err.message}`);
      }
      const engineAlarms = formatEngineDiagnostics(engine.getDiagnostics());
      backplotAlarmsRef.current = engineAlarms;
      setAlarms([...processingAlarms, ...engineAlarms]);
      engineRef.current = engine;

      const pts = engine.getPathPoints();
      const stats = engine.getStats();
      const state = engine.getState(); // array, one per channel
      const nextActive = Math.min(
        activeChannelRef.current,
        Math.max(0, state.length - 1),
      );

      pathRef.current = pts;
      setPathPts(pts);
      setPStats(stats);
      if (worker) {
        const requestId = ++backplotRequestRef.current;
        worker.postMessage({
          requestId,
          machineId: defId,
          sources: s,
          toolTable: toolsRef.current,
          toolUnits: toolUnitsRef.current,
          offsets: workOffsets,
        });
      }
      setChannelStates(state);
      setChannelBlocks(engine.channels.map((ch) => ch.blocks || []));
      setBlocks(engine.channels[nextActive]?.blocks || []);
      setCurPt(0);
      setToolPathStep(0);
      setPointer(0);
      setActiveChannel(nextActive);
      setMs(channelStateToMs(state[nextActive] || state[0] || initMS()));
      doneRef.current = false;
      playingRef.current = false;
      setIsPlaying(false);
      clearTimeout(playRef.current);
      cancelAnimationFrame(playRef.current);
      remRef.current = [];
      setMatRemoval([]);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [machDefId, compileProjectSources],
  );

  // Trigger initial parse on mount
  useEffect(() => {
    reload(compileProjectSources(projectFiles));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    reload(compileProjectSources(projectFilesRef.current));
  }, [tools, toolUnits, reload, compileProjectSources]);

  useEffect(() => () => {
    clearTimeout(playRef.current);
    cancelAnimationFrame(playRef.current);
    clearTimeout(editorReloadRef.current);
  }, []);

  const activeT = tools[ms.activeT];
  const activeTool = activeT || tools[1] || null;
  const currentChannel = channelStates[activeChannel];

  return {
    ms, setMs, blocks, setBlocks, channelBlocks, setChannelBlocks, channelStates, setChannelStates,
    activeChannel, setActiveChannel, pathPts, pStats, curPt, setCurPt, pointer, setPointer, isPlaying,
    setIsPlaying, matRemoval, setMatRemoval, toolPathStep, setToolPathStep, alarms, setAlarms, pathRef,
    msRef, playRef, editorReloadRef, engineRef, backplotAlarmsRef, doneRef, playingRef, remRef, reload,
    activeT, activeTool, currentChannel,
  };
}
