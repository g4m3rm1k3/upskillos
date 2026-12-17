// Machine presets (mills, lathes, mill-turns) and their starting state.

// ─── MACHINE CONFIG BUILDER PRESETS ──────────────────────────────────────────
export const BED_TYPES = {
  flat: { label: "Flat Bed", icon: "▬", desc: "Standard flat bed lathe" },
  slant: {
    label: "Slant Bed",
    icon: "◤",
    desc: "45° / 60° slant bed — improved chip evacuation",
  },
  slant30: {
    label: "30° Slant",
    icon: "◤",
    desc: "30° slant bed — gang tooling common",
  },
  vertical: {
    label: "Vertical",
    icon: "▮",
    desc: "Vertical turning center (VTC/VTL)",
  },
  inverted: {
    label: "Inverted",
    icon: "▾",
    desc: "Inverted vertical spindle — gravity chip fall",
  },
};

export const TURRET_TYPES = {
  disc: { label: "Disc Turret", cap: 12, desc: "Standard VDI disc turret" },
  drum: {
    label: "Drum Turret",
    cap: 16,
    desc: "BMT drum turret, high rigidity",
  },
  gang: {
    label: "Gang Tool",
    cap: 8,
    desc: "Gang-style tooling (Swiss/flat bed)",
  },
  ats: { label: "ATC (Mill)", cap: 30, desc: "Automatic tool changer — mill" },
  none: { label: "None", cap: 0, desc: "No turret / manual" },
};

// Build a machine config from options
export const buildMachCfg = (opts) => {
  const isLathe =
    opts.class === "lathe" ||
    opts.class === "millturn" ||
    opts.class === "swiss";
  const isMill = opts.class === "mill" || opts.class === "millturn";
  const axes = [...(isLathe ? ["X", "Z"] : ["X", "Y", "Z"])];
  if (opts.yAxis) axes.push("Y");
  if (opts.bAxis) axes.push("B");
  if (opts.cAxis) axes.push("C");
  const rotary = [];
  if (opts.cAxis) rotary.push("C");
  if (opts.bAxis) rotary.push("B");
  return { ...opts, axes, rotary, isLathe, isMill };
};

// Default machine presets
export const MACHINE_PRESETS = {
  vmc3: buildMachCfg({
    class: "mill",
    label: "VMC 3-Axis",
    bedType: "flat",
    turret: "ats",
    yAxis: false,
    bAxis: false,
    cAxis: false,
    liveTools: false,
    subSpindle: false,
    turret2: false,
    maxRPM: 12000,
    maxSpindleRPM: 0,
    spindleKW: 22,
  }),
  vmc5: buildMachCfg({
    class: "mill",
    label: "VMC 5-Axis",
    bedType: "flat",
    turret: "ats",
    yAxis: false,
    bAxis: true,
    cAxis: true,
    liveTools: false,
    subSpindle: false,
    turret2: false,
    maxRPM: 12000,
    maxSpindleRPM: 0,
    spindleKW: 22,
  }),
  lathe2: buildMachCfg({
    class: "lathe",
    label: "Lathe 2-Axis",
    bedType: "slant",
    turret: "disc",
    yAxis: false,
    bAxis: false,
    cAxis: false,
    liveTools: false,
    subSpindle: false,
    turret2: false,
    maxRPM: 3000,
    maxSpindleRPM: 3000,
    spindleKW: 15,
  }),
  latheY: buildMachCfg({
    class: "lathe",
    label: "Lathe Y-Axis",
    bedType: "slant",
    turret: "drum",
    yAxis: true,
    bAxis: false,
    cAxis: false,
    liveTools: true,
    subSpindle: false,
    turret2: false,
    maxRPM: 6000,
    maxSpindleRPM: 6000,
    spindleKW: 18,
  }),
  latheSub: buildMachCfg({
    class: "lathe",
    label: "Lathe Sub-Sp",
    bedType: "slant",
    turret: "disc",
    yAxis: false,
    bAxis: false,
    cAxis: false,
    liveTools: true,
    subSpindle: true,
    turret2: true,
    maxRPM: 4000,
    maxSpindleRPM: 4000,
    spindleKW: 15,
  }),
  millturn: buildMachCfg({
    class: "millturn",
    label: "Mill-Turn",
    bedType: "slant",
    turret: "disc",
    yAxis: true,
    bAxis: true,
    cAxis: true,
    liveTools: true,
    subSpindle: false,
    turret2: false,
    maxRPM: 8000,
    maxSpindleRPM: 5000,
    spindleKW: 30,
  }),
  swiss: buildMachCfg({
    class: "swiss",
    label: "Swiss Turn",
    bedType: "flat",
    turret: "gang",
    yAxis: false,
    bAxis: false,
    cAxis: true,
    liveTools: true,
    subSpindle: true,
    turret2: false,
    maxRPM: 12000,
    maxSpindleRPM: 8000,
    spindleKW: 7,
  }),
  hmc: buildMachCfg({
    class: "mill",
    label: "HMC 4-Axis",
    bedType: "flat",
    turret: "ats",
    yAxis: false,
    bAxis: true,
    cAxis: false,
    liveTools: false,
    subSpindle: false,
    turret2: false,
    maxRPM: 12000,
    maxSpindleRPM: 0,
    spindleKW: 22,
  }),
};

// ─── INITIAL STATE ─────────────────────────────────────────────────────────
export const initMS = () => ({
  pos: { X: 0, Y: 0, Z: 0, B: 0, C: 0 },
  mpos: { X: 0, Y: 0, Z: 0 },
  feed: 0,
  rpm: 0,
  dir: "",
  coolant: false,
  activeT: 1,
  activeH: 1,
  motion: "G00",
  posMode: "G90",
  plane: "G17",
  units: "mm",
  wcs: "G54",
  cycle: "G80",
  done: false,
  error: false,
  msg: "",
  ptr: 0,
  offsets: {
    G54: { X: 0, Y: 0, Z: 0, B: 0, C: 0 },
    G55: { X: 100, Y: 0, Z: 0, B: 0, C: 0 },
    G56: { X: 200, Y: 0, Z: 0, B: 0, C: 0 },
    G57: { X: 0, Y: 100, Z: 0, B: 0, C: 0 },
  },
  vars: {},
  home: { X: 0, Y: 0, Z: 0, B: 0, C: 0 },
});
