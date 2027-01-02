import { describe, expect, it } from "vitest";
import { fromMm, toMm, unitLabel } from "./units.js";

describe("lengths", () => {
  it("are kept in millimetres and shown in the chosen unit", () => {
    expect(toMm("2", "inch")).toBe(50.8);
    expect(fromMm(50.8, "inch")).toBe(2);
    expect(toMm("2", "mm")).toBe(2);
    expect(unitLabel("inch")).toBe("in");
  });

  it("are 0 when the field is empty or not a number", () => {
    expect(toMm("", "inch")).toBe(0);
    expect(toMm("abc", "mm")).toBe(0);
    expect(fromMm(undefined, "mm")).toBe(0);
  });

  it("are shown to four decimals", () => {
    expect(fromMm(1, "inch")).toBe(0.0394);
  });
});
