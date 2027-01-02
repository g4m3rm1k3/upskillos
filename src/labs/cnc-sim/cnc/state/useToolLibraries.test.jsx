// @vitest-environment happy-dom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useToolLibraries } from "./useToolLibraries.js";

const open = (toolClass) => renderHook(({ toolClass }) => useToolLibraries(toolClass), { initialProps: { toolClass } });
const saved = () => JSON.parse(localStorage.getItem("cnc_tool_libraries_v1"));
const classes = (table) => [...new Set(Object.values(table).map((tool) => tool.cls))];

describe("the tool libraries", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => { cleanup(); vi.restoreAllMocks(); });

  it("shows the lathe's own tools after switching to a lathe, and leaves both libraries as they were", () => {
    const problems = vi.spyOn(console, "error").mockImplementation(() => {});
    const { result, rerender } = open("mill");
    const before = saved();
    rerender({ toolClass: "lathe" });
    expect(classes(result.current.tools)).not.toContain("mill");
    expect(saved()).toEqual(before);
    expect(problems).not.toHaveBeenCalled();
  });

  it("saves a changed tool in the library of the open machine only", () => {
    const { result } = open("mill");
    const lathe = saved().lathe;
    act(() => result.current.setTools((tools) => ({ ...tools, 1: { ...tools[1], desc: "My end mill" } })));
    expect(result.current.tools[1].desc).toBe("My end mill");
    expect(saved().mill[1].desc).toBe("My end mill");
    expect(saved().lathe).toEqual(lathe);
  });

  it("can fill the other machine class's library, as a loaded setup does", () => {
    const { result, rerender } = open("mill");
    const lathe = result.current.toolLibraries.lathe;
    const mill = result.current.tools;
    act(() => result.current.setTools({ 1: { ...lathe[1], desc: "From the file" } }, "lathe"));
    expect(result.current.tools).toEqual(mill);
    rerender({ toolClass: "lathe" });
    expect(result.current.tools[1].desc).toBe("From the file");
  });

  it("starts with the saved libraries, and with the standard tools when the save is unreadable", () => {
    const first = open("mill");
    act(() => first.result.current.setTools((tools) => ({ ...tools, 1: { ...tools[1], desc: "Kept" } })));
    first.unmount();
    expect(open("mill").result.current.tools[1].desc).toBe("Kept");
    localStorage.setItem("cnc_tool_libraries_v1", "{broken");
    expect(Object.keys(open("mill").result.current.tools).length).toBeGreaterThan(0);
  });
});
