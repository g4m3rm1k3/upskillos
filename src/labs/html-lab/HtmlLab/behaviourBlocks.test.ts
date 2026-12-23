import { describe, it, expect } from "vitest";
import { JS_PRESETS, MODAL_CODE, withPresetCss } from "./jsPresets";
import { importVisualJs } from "./visualJsImport";
import { B, blocksToCode } from "./behaviourBlocks";

// The presets, the Properties form and Visual JS write one style of code:
// whatever a learner used opens in Visual JS as blocks, never as raw code.
describe("the three ways to add behaviour write the same code", () => {
  for (const preset of [...JS_PRESETS, { id: "example modal", code: MODAL_CODE() }]) {
    it(`${preset.id} opens in Visual JS as blocks`, () => {
      const imported = importVisualJs(preset.code);
      expect(imported.preserved).toBe(false);
      expect(imported.blocks.some((b) => b.type === "call")).toBe(false);
    });
  }

  it("writes words as plain quoted text, the way a person would", () => {
    expect(blocksToCode([B.when("#button-1", "click", [B.setText("#text-1", "Clicked!")])])).toBe(
      'document.querySelector("#button-1")?.addEventListener("click", (event) => {\n  document.querySelector("#text-1").textContent = "Clicked!";\n});',
    );
  });

  it("adds a preset's CSS once", () => {
    const once = withPresetCss("", ".is-hidden {\n  display: none;\n}");
    expect(withPresetCss(once, ".is-hidden {\n  display: none;\n}")).toBe(once);
  });
});

describe("beginner examples", () => {
  it("open in Visual JS as blocks, with text written as text", async () => {
    const { generateSayHello, generateLightSwitch } = await import("./beginnerExamples");
    for (const ex of [generateSayHello(), generateLightSwitch()]) {
      const code = ex.jsFiles![0].code;
      expect(importVisualJs(code).preserved).toBe(false);
      expect(code).not.toContain("String(");
    }
  });
});
