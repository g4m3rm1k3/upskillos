import { describe, expect, it } from "vitest";
import { executeScript } from "../../engines/openmat/openmatEngine.js";
import { guessMain, isDataFile, projectFilesFor, stripCommonRoot, upsertDocuments } from "./projectFiles.js";

const doc = (id, name, code) => ({ id, name, code });
const create = (name, code) => doc(`new-${name}`, name, code);

describe("OpenMAT project files", () => {
  it("drops the picked folder's own name from paths", () => {
    const map = stripCommonRoot(["proj/main.m", "proj/lib/f.m"]);
    expect([...map.values()]).toEqual(["main.m", "lib/f.m"]);
  });

  it("chooses a script, not a function file, as the main", () => {
    expect(guessMain({ "lib/f.m": "% helper\nfunction y = f(x)\ny = x;\nend", "run_all.m": "x = 1", "main_analysis.m": "y = 2" })).toBe("main_analysis.m");
    expect(guessMain({ "f.m": "function y = f(x)\ny = x;\nend" })).toBeNull();
  });

  it("sends the other tabs, not the one being run", () => {
    const docs = [doc("a", "main.m", "y = twice(4)"), doc("b", "twice.m", "function y = twice(x)\ny = 2*x;\nend")];
    const files = projectFilesFor(docs, "a");
    expect(files).toEqual({ "twice.m": docs[1].code });
    // the run finds the function in the other tab
    expect(executeScript(docs[0].code, { files, fileName: "main.m" }).output).toContain("y = 8");
  });

  it("turns written files into tabs, updating a tab of the same name, and changes nothing when equal", () => {
    const docs = [doc("a", "main.m", "x = 1"), doc("b", "out.csv", "1,2")];
    const next = upsertDocuments(docs, { "out.csv": "3,4", "log.txt": "hi" }, create);
    expect(next.map((d) => [d.name, d.code])).toEqual([["main.m", "x = 1"], ["out.csv", "3,4"], ["log.txt", "hi"]]);
    expect(next[1].id).toBe("b");
    expect(upsertDocuments(next, { "out.csv": "3,4" }, create)).toBe(next);
  });

  it("a file written by one run is read by the next", () => {
    const first = executeScript("writematrix([1 2; 3 4], 'out.csv');", { fileName: "main.m" });
    const docs = upsertDocuments([doc("a", "main.m", "")], first.files, create);
    const second = executeScript("m = readmatrix('out.csv'); s = sum(m(:))", { files: projectFilesFor(docs, "a") });
    expect(second.output).toContain("s = 10");
  });

  it("knows data tabs from scripts", () => {
    expect(isDataFile("data/loads.csv")).toBe(true);
    expect(isDataFile("main.m")).toBe(false);
  });
});
