import { describe, expect, it } from "vitest";
import { summarizeMatrix } from "./matrixSummary.js";
import { clampValue, findWorkspaceValue, makeWorkspaceItem, toFiniteNumber } from "./values.js";

describe("workspace variables", () => {
  it("describes a matrix, a number and a text", () => {
    expect(makeWorkspaceItem("A", [[1, 2, 3], [4, 5, 6]])).toMatchObject({ className: "double array", size: [2, 3] });
    expect(makeWorkspaceItem("x", 2)).toMatchObject({ className: "double", size: [1, 1], preview: "2" });
    expect(makeWorkspaceItem("s", "hi")).toMatchObject({ className: "char" });
  });

  it("finds a number by name, and only a number", () => {
    const items = [makeWorkspaceItem("x", 2), makeWorkspaceItem("A", [[1, 2]])];
    expect(findWorkspaceValue(items, "x")).toBe(2);
    expect(findWorkspaceValue(items, "missing")).toBeNull();
  });

  it("falls back when a value is not a number, and keeps values inside their limits", () => {
    expect(toFiniteNumber([[7]])).toBe(7);
    expect(toFiniteNumber("abc", 3)).toBe(3);
    expect(clampValue(9, 0, 5)).toBe(5);
  });
});

describe("matrix summary", () => {
  it("knows an invertible matrix", () => {
    const s = summarizeMatrix([[2, 1], [1, 3]]);
    expect(s).toMatchObject({ rows: 2, cols: 2, rank: 2, nullity: 0, symmetric: true, invertible: true });
    expect(s.determinant).toBeCloseTo(5);
    expect(s.rrefMatrix).toEqual([[1, 0], [0, 1]]);
  });

  it("knows a singular one: its second row is twice the first", () => {
    const s = summarizeMatrix([[1, 2], [2, 4]]);
    expect(s).toMatchObject({ rank: 1, nullity: 1, invertible: false });
    expect(s.rrefMatrix).toEqual([[1, 2], [0, 0]]);
  });

  it("knows a rotation is orthogonal", () => {
    expect(summarizeMatrix([[0, -1], [1, 0]]).orthogonal).toBe(true);
  });
});
