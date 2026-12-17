// Between the CNC engine and the simulator page: channel state to milliseconds,
// diagnostics text, machine config from an engine definition, control labels.

import { initMS } from "./machinePresets.js";

export function channelStateToMs(ch) {
  const base = initMS();
  if (!ch) return base;
  return {
    ...base,
    pos: ch.pos || base.pos,
    mpos: ch.machinePos || base.mpos,
    feed: ch.feed ?? base.feed,
    rpm: ch.rpm ?? base.rpm,
    dir: ch.dir ?? base.dir,
    coolant: ch.coolant?.flood || false,
    activeT: ch.activeT ?? base.activeT,
    activeH: ch.activeH ?? base.activeH,
    motion: ch.motionMode ?? base.motion,
    posMode: ch.posMode ?? base.posMode,
    plane: ch.plane ?? base.plane,
    units: ch.units ?? base.units,
    wcs: ch.activeWCS ?? base.wcs,
    offsets: ch.offsets || base.offsets,
    vars:
      ch.vars && typeof ch.vars.entries === "function"
        ? Object.fromEntries(ch.vars.entries())
        : ch.vars || {},
    done: ch.done ?? base.done,
    error: ch.error ?? base.error,
    home: ch.home || base.home,
    ptr: ch.pointer ?? base.ptr,
    liveDir: ch.liveDir,
    liveRPM: ch.liveRPM,
    cssMode: ch.cssMode,
    cssSpeed: ch.cssSpeed,
    waiting: ch.waiting,
  };
}

export function formatEngineDiagnostics(diagnostics = []) {
  return diagnostics.map((issue) => {
    const location = issue.line ? ` line ${issue.line}` : "";
    const channel = issue.channelId != null ? ` CH${issue.channelId + 1}` : "";
    return `${String(issue.level || "error").toUpperCase()}:${channel}${location} ${issue.message}`;
  });
}

export function engineDefToMachCfg(def) {
  const isLathe =
    def.class === "lathe" || def.class === "millturn" || def.class === "swiss";
  const isMill = def.class === "mill" || def.class === "millturn";
  return {
    class: def.class,
    label: def.label,
    isLathe,
    isMill,
    axes: [...(def.axes?.linear || []), ...(def.axes?.rotary || [])],
    rotary: def.axes?.rotary || [],
    liveTools: def.mCodes?.liveToolCW != null,
    subSpindle: !!def.axes?.subSpindleAxes,
    turret2: (def.channels?.length || 1) > 1,
    channels: def.channels || [{ id: 0, label: "Main" }],
    waitCodes: def.waitCodes || {},
    dialect: def.dialect,
    bedType: "slant",
    turret: "disc",
    maxSpindleRPM: def.maxSpindleRPM || 3000,
    spindleKW: def.spindleKW || 15,
  };
}

export function formatControlLabel(def) {
  const vendor = def?.vendor || "Custom";
  const dialect = (def?.dialect || "fanuc").toUpperCase();
  return `${vendor} ${dialect}`;
}

export function getControlBehavior(def) {
  const toolSyntax = def?.toolChange?.syntax || "T";
  const feedMode =
    def?.modals?.feed?.default || (def?.class === "lathe" ? "G99" : "G94");
  const absMode = def?.modals?.absInc?.default || "G90";
  const plane =
    def?.modals?.plane?.default || (def?.class === "lathe" ? "G18" : "G17");
  const units = def?.modals?.units?.default || "G21";
  const waitCodes = Object.keys(def?.waitCodes || {});
  return {
    toolSyntax,
    feedMode,
    absMode,
    plane,
    units,
    waitCodes,
  };
}
