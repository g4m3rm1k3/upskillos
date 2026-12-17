import { describe, expect, it } from "vitest";
import {
  bucketLabel,
  buildProjectSources,
  inferProgramId,
  splitTaggedChannelProgram,
  validateProjectFiles,
} from "./projectFiles.js";
import {
  inferUnits,
  normalizeImportedToolPayload,
  normalizeToolTable,
  pickNumber,
  toMm,
} from "./toolTable.js";

describe("inferProgramId", () => {
  it("prefers an O-number, then a label, then the file name", () => {
    expect(inferProgramId("%\nO1234 (PART)\nG0 X0")).toBe("O1234");
    expect(inferProgramId("ROUGH_PASS:\nG1 X1", "x.nc")).toBe("ROUGH_PASS");
    expect(inferProgramId("G0 X0", "my part.nc")).toBe("MY_PART");
    expect(inferProgramId("G0 X0", "")).toBeNull();
  });
});

describe("bucketLabel", () => {
  it("names channels from one and falls back to MAIN", () => {
    expect(bucketLabel({ bucket: "channel", channel: 1 })).toBe("CH2");
    expect(bucketLabel({ bucket: "sub" })).toBe("SUB");
    expect(bucketLabel({ bucket: "macro" })).toBe("MACRO");
    expect(bucketLabel({ bucket: "main" })).toBe("MAIN");
  });
});

describe("splitTaggedChannelProgram", () => {
  it("returns null when no line carries a $N tag", () => {
    expect(splitTaggedChannelProgram("G0 X0\nG1 X1", 2)).toBeNull();
  });

  it("groups tagged lines by channel and drops channels the machine lacks", () => {
    const byChannel = splitTaggedChannelProgram(
      "$1 G0 X0\n$2 G0 Z0\n$1 G1 X5\n$3 G0 Y0\nuntagged",
      2,
    );
    expect(byChannel.get(0)).toEqual(["G0 X0", "G1 X5"]);
    expect(byChannel.get(1)).toEqual(["G0 Z0"]);
    expect(byChannel.has(2)).toBe(false);
  });
});

describe("buildProjectSources", () => {
  it("keys channels, the first main and subprograms by their ids", () => {
    const sources = buildProjectSources([
      { bucket: "main", content: "G0 X0", name: "main.nc" },
      { bucket: "channel", channel: 1, content: "G0 Z0" },
      { bucket: "sub", content: "O2000\nM99", name: "sub.nc", programId: "o2000" },
      { bucket: "sub", content: "   ", name: "empty.nc" },
    ]);
    expect(sources).toEqual({ MAIN: "G0 X0", CH2: "G0 Z0", O2000: "O2000\nM99" });
  });

  it("gives an empty MAIN when every file is empty", () => {
    expect(buildProjectSources([{ bucket: "main", content: "" }])).toEqual({ MAIN: "" });
  });
});

describe("validateProjectFiles", () => {
  it("reports an error when nothing runnable is loaded", () => {
    const issues = validateProjectFiles([{ bucket: "main", content: " " }], {});
    expect(issues.some((i) => i.level === "error")).toBe(true);
  });
});

describe("tool table units", () => {
  it("reads inch spellings and converts to millimetres", () => {
    expect(inferUnits("Inch")).toBe("inch");
    expect(inferUnits("imperial")).toBe("inch");
    expect(inferUnits("")).toBe("mm");
    expect(inferUnits("", "inch")).toBe("inch");
    expect(toMm(1, "inch")).toBeCloseTo(25.4);
    expect(toMm("bad")).toBe(0);
  });

  it("picks the first finite number", () => {
    expect(pickNumber(null, undefined, "x", "3", 4)).toBe(3);
    expect(pickNumber(null)).toBeNull();
  });
});

describe("tool table import", () => {
  it("skips entries without a positive tool number", () => {
    const table = normalizeToolTable({ 0: { name: "zero" }, 3: { name: "drill" }, x: "junk" });
    expect(Object.keys(table)).toEqual(["3"]);
  });

  it("numbers array entries from their own field or their position", () => {
    const table = normalizeImportedToolPayload({ tools: [{ number: 7 }, { name: "second" }] });
    expect(Object.keys(table).sort()).toEqual(["2", "7"]);
  });

  it("returns an empty table for non-objects", () => {
    expect(normalizeImportedToolPayload(null)).toEqual({});
    expect(normalizeToolTable("nope")).toEqual({});
  });
});
