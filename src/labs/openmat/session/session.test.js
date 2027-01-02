// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from "vitest";
import { compactDocumentLabel, getInitialOpenMatDocuments, getNextUntitledName, normalizeImportedDocuments } from "./documents.js";
import { detectMatlabCompatibilityWarnings, normalizeMatlabPaste, withStoppedNote } from "./matlabPaste.js";
import { parseDelimitedRows, tableToMatlabLiteral, valueToCsv } from "./tabularFiles.js";

afterEach(() => localStorage.clear());

describe("script tabs", () => {
  it("names a new script after the untitled ones already open", () => {
    expect(getNextUntitledName([{ name: "beam.m" }])).toBe("untitled.m");
    expect(getNextUntitledName([{ name: "untitled.m" }])).toBe("untitled 2.m");
  });

  it("repairs imported documents and refuses anything that is not a list", () => {
    expect(normalizeImportedDocuments({})).toBeNull();
    expect(normalizeImportedDocuments([])).toBeNull();
    const [doc] = normalizeImportedDocuments([{ name: "  ", code: 5 }]);
    expect(doc).toMatchObject({ name: "script 1.m", code: "" });
    expect(doc.id).toMatch(/^doc-/);
  });

  it("starts with the saved scripts, and with the default script when the save is unreadable", () => {
    localStorage.setItem("openmat-documents", JSON.stringify([{ id: "a", name: "a.m", code: "x = 1" }]));
    expect(getInitialOpenMatDocuments()).toEqual([{ id: "a", name: "a.m", code: "x = 1" }]);
    localStorage.setItem("openmat-documents", "{broken");
    expect(getInitialOpenMatDocuments()[0].name).toBe("untitled.m");
  });

  it("shows a file's own name, without .m when the tabs are crowded", () => {
    expect(compactDocumentLabel("lib/beam.m")).toBe("beam.m");
    expect(compactDocumentLabel("lib/beam.m", true)).toBe("beam");
    expect(compactDocumentLabel("loads.csv", true)).toBe("loads.csv");
  });
});

describe("tables in and out", () => {
  it("writes a matrix as CSV and quotes text that needs it", () => {
    expect(valueToCsv([[1, 2], [3, 4]])).toBe("1,2\n3,4");
    expect(valueToCsv([1, 2])).toBe("1\n2");
    expect(valueToCsv('say "hi", twice')).toBe('"say ""hi"", twice"');
    expect(valueToCsv(null)).toBe("");
  });

  it("reads comma, tab and semicolon tables, skipping a header of words", () => {
    expect(parseDelimitedRows("time,load\n0,1.5\r\n1,2.5\n")).toEqual([[0, 1.5], [1, 2.5]]);
    expect(parseDelimitedRows("1\t2\n3;4")).toEqual([[1, 2], [3, 4]]);
  });

  it("turns rows into a matrix a script can hold", () => {
    expect(tableToMatlabLiteral([[1, 2], [3, 4]])).toBe("[1 2; 3 4]");
  });
});

describe("pasted MATLAB", () => {
  it("replaces typographic quotes and dashes", () => {
    expect(normalizeMatlabPaste("title(‘a’)\r\ny = x − 1;")).toBe("title('a')\ny = x - 1;");
  });

  it("warns about symbolic code and says nothing about plain numeric code", () => {
    expect(detectMatlabCompatibilityWarnings("syms x")[0]).toMatch(/symbolic/);
    expect(detectMatlabCompatibilityWarnings("x = A \\ b")).toEqual([]);
  });

  it("keeps what a stopped run had printed", () => {
    expect(withStoppedNote("x = 1\n\n")).toBe("x = 1\nStopped.");
    expect(withStoppedNote("")).toBe("Stopped.");
  });
});
