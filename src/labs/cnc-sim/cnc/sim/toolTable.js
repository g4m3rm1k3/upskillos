// Tool libraries and reading tool tables from imported files (units, tool
// class, schema version).

import { TOOL_TEMPLATES } from "../../../../engines/cnc/CNCEngine.js";

// Tool classes
export const MILL_TOOLS = [
  "End Mill",
  "Relief Neck End Mill",
  "Ball Mill",
  "Bull Nose",
  "Face Mill",
  "Drill",
  "Center Drill",
  "Spot Drill",
  "Reamer",
  "Tap",
  "Chamfer",
  "T-Slot",
  "Probe",
];

export const LATHE_TOOLS = [
  "OD Turning",
  "ID Boring",
  "Facing",
  "Grooving",
  "Parting",
  "Threading",
  "OD Profiling",
  "Knurling",
];

export const LIVE_TOOLS = ["Live End Mill", "Live Drill", "Live Tap", "Live Reamer"];

export const TOOL_SCHEMA_VERSION = 2;

export const inferUnits = (value, fallback = "mm") => {
  const s = String(value || "")
    .trim()
    .toLowerCase();
  if (!s) return fallback;
  if (s.includes("in") || s.includes("inch") || s === "imperial") return "inch";
  return "mm";
};

export const toMm = (value, units = "mm") => {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return units === "inch" ? n * 25.4 : n;
};

export const pickNumber = (...values) => {
  for (const v of values) {
    if (v == null) continue;
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return null;
};

export const inferToolClass = (raw = {}, fallback = "mill") => {
  const txt =
    `${raw.cls || ""} ${raw.class || ""} ${raw.type || ""} ${raw.toolType || ""} ${raw.category || ""}`.toLowerCase();
  if (txt.includes("live")) return "live";
  if (
    txt.includes("lathe") ||
    txt.includes("turn") ||
    txt.includes("boring") ||
    txt.includes("groov") ||
    txt.includes("part")
  )
    return "lathe";
  if (
    txt.includes("mill") ||
    txt.includes("drill") ||
    txt.includes("ream") ||
    txt.includes("tap")
  )
    return "mill";
  return fallback;
};

export const normalizeToolDefinition = (
  raw = {},
  toolNo = null,
  fallbackClass = "mill",
) => {
  const units = inferUnits(raw.units ?? raw.unit ?? raw.uom, "mm");
  const geometryUnits = raw.geometryUnits === "mm" || Number(raw.schema) >= TOOL_SCHEMA_VERSION
    ? "mm"
    : units;
  const geom = raw.geometry || {};
  const holder = raw.holder || {};
  const offsets = raw.offsets || {};
  const cls = inferToolClass(raw, fallbackClass);

  const dia = toMm(
    pickNumber(
      raw.dia,
      raw.diameter,
      geom.dia,
      geom.diameter,
      raw.toolDiameter,
      raw.cuttingDiameter,
      raw.cutterDiameter,
    ),
    geometryUnits,
  );
  const cr = toMm(
    pickNumber(
      raw.cr,
      raw.cornerRadius,
      geom.cr,
      geom.cornerRadius,
      raw.noseRadius,
      raw.tipRadius,
    ),
    geometryUnits,
  );
  const tlo = toMm(
    pickNumber(
      raw.tlo,
      raw.lengthOffset,
      offsets.length,
      offsets.h,
      raw.hOffset,
      raw.gaugeLength,
      raw.gaugeLen,
    ),
    geometryUnits,
  );
  const lc = toMm(
    pickNumber(
      raw.lc,
      raw.fluteLength,
      geom.lc,
      geom.fluteLength,
      raw.cutLength,
    ),
    geometryUnits,
  );
  const lt = toMm(
    pickNumber(
      raw.lt,
      raw.overallLength,
      geom.lt,
      geom.overallLength,
      raw.totalLength,
    ),
    geometryUnits,
  );
  const shank = toMm(
    pickNumber(raw.shank, raw.shankDiameter, geom.shank, geom.shankDiameter),
    geometryUnits,
  );
  const hdia = toMm(
    pickNumber(raw.hdia, holder.dia, holder.diameter, raw.holderDiameter),
    geometryUnits,
  );
  const hlen = toMm(
    pickNumber(raw.hlen, holder.length, holder.len, raw.holderLength),
    geometryUnits,
  );
  const wearR = toMm(
    pickNumber(
      raw.wearR,
      raw.radiusWear,
      offsets.radiusWear,
      offsets.d,
      raw.dWear,
    ),
    geometryUnits,
  );
  const wearL = toMm(
    pickNumber(raw.wearL, raw.lengthWear, offsets.lengthWear, offsets.hWear),
    geometryUnits,
  );

  return {
    schema: TOOL_SCHEMA_VERSION,
    n:
      Number(toolNo) ||
      Number(raw.n) ||
      Number(raw.number) ||
      Number(raw.toolNumber) ||
      0,
    cls,
    type:
      raw.type ||
      raw.toolType ||
      (cls === "lathe"
        ? "OD Turning"
        : cls === "live"
          ? "Live End Mill"
          : "End Mill"),
    desc:
      raw.desc || raw.description || raw.name || `Tool ${toolNo || ""}`.trim(),
    units,
    geometryUnits: "mm",
    dia,
    cr,
    tlo: tlo || lt,
    lc,
    lt,
    shank,
    fl: Number(raw.fl ?? raw.flutes ?? 1) || 1,
    mat: raw.mat || raw.material || "Carbide",
    hdia,
    hlen,
    neckDia: toMm(pickNumber(raw.neckDia, geom.neckDia), geometryUnits),
    neckLen: toMm(pickNumber(raw.neckLen, geom.neckLen), geometryUnits),
    wearR,
    wearL,
    iAngle: Number(raw.iAngle ?? raw.insertAngle ?? 80) || 80,
    relief: Number(raw.relief ?? raw.reliefAngle ?? 5) || 5,
    source: raw.source || raw.vendor || "manual",
    sourceId: raw.sourceId || raw.id || raw.guid || null,
  };
};

export const normalizeToolTable = (table = {}, fallbackClass = "mill") => {
  const out = {};
  if (!table || typeof table !== "object") return out;
  for (const [k, raw] of Object.entries(table)) {
    if (!raw || typeof raw !== "object") continue;
    const n =
      Number(k) ||
      Number(raw.n) ||
      Number(raw.number) ||
      Number(raw.toolNumber);
    if (!Number.isFinite(n) || n <= 0) continue;
    out[n] = normalizeToolDefinition(raw, n, fallbackClass);
  }
  return out;
};

export const normalizeImportedToolPayload = (payload, fallbackClass = "mill") => {
  if (!payload || typeof payload !== "object") return {};
  const toolsPayload =
    payload.tools ?? payload.items ?? payload.data ?? payload;
  const out = {};
  if (Array.isArray(toolsPayload)) {
    toolsPayload.forEach((raw, idx) => {
      if (!raw || typeof raw !== "object") return;
      const n =
        Number(raw.n) ||
        Number(raw.number) ||
        Number(raw.toolNumber) ||
        idx + 1;
      out[n] = normalizeToolDefinition(raw, n, fallbackClass);
    });
    return out;
  }
  if (toolsPayload && typeof toolsPayload === "object") {
    return normalizeToolTable(toolsPayload, fallbackClass);
  }
  return {};
};

// Build default tool table from TOOL_TEMPLATES
export const initTools = (machineClass = "mill") => {
  const t = {};
  let n = 1;
  if (machineClass !== "lathe") {
    // Mill tools: pick representative set
    const millKeys = ["end_mill_4fl", "drill_8"];
    for (const k of millKeys) {
      const tmpl = TOOL_TEMPLATES.mill[k];
      if (tmpl) t[n++] = { ...tmpl, tlo: tmpl.lt || 75, hdia: 32, hlen: 50 };
    }
  }
  if (machineClass === "lathe") {
    // Lathe tools
    const latheKeys = ["od_cnmg_80", "facing_wnmg", "grooving_3mm"];
    for (const k of latheKeys) {
      const tmpl = TOOL_TEMPLATES.lathe[k];
      if (tmpl) t[n++] = { ...tmpl, hdia: 16, hlen: 80 };
    }
  }
  // Live tool
  const liveKeys = ["live_end_mill_8"];
  for (const k of liveKeys) {
    const tmpl = TOOL_TEMPLATES.live?.[k];
    if (tmpl) t[n++] = { ...tmpl, tlo: tmpl.lt || 60, hdia: 25, hlen: 40 };
  }
  // Fallback: if templates didn't resolve, use safe defaults
  if (Object.keys(t).length === 0) {
    return {
      1: {
        cls: "mill",
        type: "End Mill",
        desc: "10mm 4-fl Carbide",
        dia: 10,
        cr: 0,
        tlo: 75,
        lc: 22,
        lt: 75,
        shank: 10,
        fl: 4,
        mat: "Carbide",
        hdia: 32,
        hlen: 50,
      },
      2: {
        cls: "mill",
        type: "Drill",
        desc: "6mm HSS Drill",
        dia: 6,
        cr: 0,
        tlo: 80,
        lc: 40,
        lt: 80,
        shank: 6,
        fl: 2,
        mat: "HSS",
        hdia: 32,
        hlen: 50,
      },
      3: {
        cls: "lathe",
        type: "OD Turning",
        desc: "CNMG80 Insert",
        dia: 0,
        cr: 0.8,
        tlo: 30,
        lc: 0,
        lt: 30,
        shank: 16,
        fl: 1,
        mat: "Carbide",
        hdia: 16,
        hlen: 80,
        iAngle: 80,
        relief: 5,
      },
      4: {
        cls: "lathe",
        type: "Facing",
        desc: "WNMG Facing",
        dia: 0,
        cr: 0.4,
        tlo: 25,
        lc: 0,
        lt: 25,
        shank: 16,
        fl: 1,
        mat: "Carbide",
        hdia: 16,
        hlen: 80,
        iAngle: 35,
        relief: 7,
      },
      5: {
        cls: "lathe",
        type: "Grooving",
        desc: "3mm Groove/Part",
        dia: 3,
        cr: 0.2,
        tlo: 20,
        lc: 0,
        lt: 20,
        shank: 16,
        fl: 1,
        mat: "Carbide",
        hdia: 16,
        hlen: 80,
        iAngle: 0,
        relief: 7,
      },
      6: {
        cls: "live",
        type: "Live End Mill",
        desc: "8mm Live EM",
        dia: 8,
        cr: 0,
        tlo: 60,
        lc: 18,
        lt: 60,
        shank: 8,
        fl: 4,
        mat: "Carbide",
        hdia: 25,
        hlen: 40,
      },
    };
  }
  return normalizeToolTable(t, machineClass);
};
