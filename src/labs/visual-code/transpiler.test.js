import { describe, expect, it } from "vitest";
import { DEFAULT_PROJECT, cloneProject, parseProject, serializeProject, transpileProject } from "./transpiler.ts";

describe("visual code transpiler", () => {
  it("generates TypeScript for the starter project", () => {
    const result = transpileProject(cloneProject(DEFAULT_PROJECT));

    expect(result.diagnostics).toEqual([]);
    expect(result.code).toContain("export interface Scorable");
    expect(result.code).toContain("class Player");
    expect(result.code).toContain("constructor(name: string)");
    expect(result.code).toContain("get label(): string");
    expect(result.code).toContain('const player: Player = new Player("Ada")');
    expect(result.code).toContain('document.querySelector("#scoreButton")');
    expect(result.code).toContain("player.addScore(1)");
  });

  it("leaves the types out when the target is JavaScript", () => {
    const { code } = transpileProject({ ...cloneProject(DEFAULT_PROJECT), target: "javascript" });

    expect(code).toContain("constructor(name)");
    expect(code).not.toContain("interface Scorable");
    expect(code).not.toContain(": string");
  });

  it("reports invalid identifiers without throwing", () => {
    const project = cloneProject(DEFAULT_PROJECT);
    const player = project.files[0].blocks.find((block) => block.type === "class");
    player.fields.name = "not valid";

    const result = transpileProject(project);

    expect(result.code).not.toContain("class not valid");
    expect(result.diagnostics.map((d) => d.blockId)).toContain(player.id);
  });

  it("round trips portable project JSON", () => {
    const project = { ...cloneProject(DEFAULT_PROJECT), name: "Portable Demo" };

    const parsed = parseProject(serializeProject(project));

    expect(parsed).toEqual(project);
    expect(transpileProject(parsed).diagnostics).toEqual([]);
  });
});
