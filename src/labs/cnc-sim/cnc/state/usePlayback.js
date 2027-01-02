import { useCallback, useEffect, useState } from "react";
import { channelStateToMs, formatEngineDiagnostics } from "../sim/engineBridge.js";

// Running the program: one step, continuously, or back to the start.
export function usePlayback(machine, run) {
  const { mach } = machine;
  const {
    activeChannel, backplotAlarmsRef, channelBlocks, channelStates, doneRef, engineRef, msRef, playRef,
    playingRef, reload, remRef, setAlarms, setBlocks, setChannelBlocks, setChannelStates, setCurPt,
    setIsPlaying, setMatRemoval, setMs, setPointer,
  } = run;

  const [sbk, setSbk] = useState(false);
  const [speedMode, setSpeedMode] = useState("max");
  const [custSpeed, setCustSpeed] = useState(500);
  const [feedOvr, setFeedOvr] = useState(100);
  const [rpmOvr, setRpmOvr] = useState(100);

  const step = useCallback(() => {
    const engine = engineRef.current;
    if (!engine || engine.isDone()) {
      doneRef.current = true;
      setIsPlaying(false);
      return;
    }

    const result = engine.stepAll();
    setAlarms([...new Set([
      ...backplotAlarmsRef.current,
      ...formatEngineDiagnostics(engine.getDiagnostics()),
    ])]);
    const focused =
      result[Math.min(activeChannel, Math.max(0, result.length - 1))] ||
      result[0];
    setChannelStates(result);
    setChannelBlocks(engine.channels.map((ch) => ch.blocks || []));

    setPointer(focused.pointer);
    setCurPt(focused.pointer);

    setMs(channelStateToMs(focused));

    if (
      mach.isLathe &&
      (focused.motionMode === "G01" ||
        focused.motionMode === "G02" ||
        focused.motionMode === "G03")
    ) {
      const xr = Math.abs(focused.pos.X) / 2;
      const z = focused.pos.Z;
      remRef.current = [...remRef.current, { z, xr }];
      setMatRemoval([...remRef.current]);
    }

    doneRef.current = engine.isDone();
    if (doneRef.current) setIsPlaying(false);
  }, [mach.isLathe, activeChannel]);

  const autoRun = useCallback(() => {
    if (!playingRef.current || doneRef.current) {
      setIsPlaying(false);
      return;
    }
    const engine = engineRef.current;
    if (!engine || engine.isDone()) {
      setIsPlaying(false);
      doneRef.current = true;
      return;
    }
    if (speedMode === "max") {
      for (
        let i = 0;
        i < 30 && !doneRef.current;
        i++
      )
        step();
      if (!doneRef.current && playingRef.current)
        playRef.current = requestAnimationFrame(autoRun);
      else setIsPlaying(false);
    } else {
      step();
      if (doneRef.current || !playingRef.current) {
        setIsPlaying(false);
        return;
      }
      if (sbk) {
        setIsPlaying(false);
        return;
      }
      const f = msRef.current.feed || 200,
        fovr = feedOvr / 100;
      const mul = speedMode === "rt" ? 1 : custSpeed / 100;
      const delay = Math.max(
        1,
        Math.min(2000, 2 / (((f * fovr) / 60 / 1000) * mul)),
      );
      playRef.current = setTimeout(autoRun, delay);
    }
  }, [speedMode, feedOvr, custSpeed, sbk, step]);

  const toggleCycle = useCallback(() => {
    if (doneRef.current) {
      reload();
      return;
    }
    const n = !playingRef.current;
    playingRef.current = n;
    setIsPlaying(n);
    if (n) autoRun();
    else {
      clearTimeout(playRef.current);
      cancelAnimationFrame(playRef.current);
    }
  }, [autoRun, reload]);

  const resetProg = useCallback(() => {
    clearTimeout(playRef.current);
    cancelAnimationFrame(playRef.current);
    playingRef.current = false;
    setIsPlaying(false);
    reload();
  }, [reload]);

  useEffect(() => {
    const next = channelStates[activeChannel];
    setBlocks(channelBlocks[activeChannel] || []);
    if (!next) return;
    setPointer(next.pointer);
    setCurPt(next.pointer);
    setMs(channelStateToMs(next));
  }, [activeChannel, channelStates, channelBlocks]);

  return {
    sbk, setSbk, speedMode, setSpeedMode, custSpeed, setCustSpeed, feedOvr, setFeedOvr, rpmOvr,
    setRpmOvr, step, toggleCycle, resetProg,
  };
}
