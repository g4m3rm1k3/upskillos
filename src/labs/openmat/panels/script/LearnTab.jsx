import { BookOpen, CircleHelp } from "lucide-react";
import { useMemo } from "react";
import { OPENMAT_SHOWCASE_EXAMPLE_IDS, OPENMAT_TUTORIAL_CARDS } from "../../data/catalog.js";
import { EXAMPLES } from "../../data/examples.js";
import { useStudio } from "../../state/studioContext.js";

export default function LearnTab() {
  const { C, exampleMap, handleTutorialAction, interfaceLevel, openExampleLibrary } = useStudio();
  const featuredExampleShowcase = useMemo(
    () => OPENMAT_SHOWCASE_EXAMPLE_IDS.map((id) => exampleMap[id]).filter(Boolean),
    [exampleMap],
  );
  const featuredExampleIds = useMemo(
    () => new Set(OPENMAT_SHOWCASE_EXAMPLE_IDS),
    [],
  );
  const browserExampleList = useMemo(
    () => EXAMPLES.filter((example) => !featuredExampleIds.has(example.id)),
    [featuredExampleIds],
  );

  return (
    <div className="space-y-3">
      <div
        className="rounded-2xl border p-4"
        style={{ borderColor: C.heroBorder, background: C.heroBg, color: C.heroText }}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-sm font-semibold">OpenMAT Quick Start</div>
            <div className="mt-1 text-xs leading-5" style={{ color: C.heroMuted }}>
              Start with a small script, run it, and use the Figure, Workspace, and Console panels to understand what happened.
            </div>
          </div>
          <span
            className="rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]"
            style={{ background: C.heroBadgeBg, border: `1px solid ${C.heroBadgeBorder}`, color: C.heroBadgeText }}
          >
            Learn First
          </span>
        </div>
        <div className="mt-3 grid gap-2">
          {OPENMAT_TUTORIAL_CARDS.slice(0, interfaceLevel === "guided" ? 1 : OPENMAT_TUTORIAL_CARDS.length).map((card) => {
            const example = card.exampleId ? exampleMap[card.exampleId] : null;
            const Icon = example?.icon || CircleHelp;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => handleTutorialAction(card)}
                className="flex items-start gap-3 rounded-xl border px-3 py-3 text-left"
                style={{ borderColor: C.heroBadgeBorder, background: C.heroPillBg, color: C.heroPillText }}
              >
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg" style={{ background: "rgba(255,255,255,0.12)" }}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-sm font-semibold">{card.title}</div>
                    <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ color: C.heroBadgeText }}>
                      {card.cta}
                    </span>
                  </div>
                  <div className="mt-1 text-xs leading-5" style={{ color: C.heroMuted }}>
                    {card.body}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
      <div
        className="rounded-2xl border p-4"
        style={{ borderColor: C.border, background: C.surface }}
      >
        <div className="text-sm font-semibold">Use OpenMAT in 60 Seconds</div>
        <div className="mt-3 grid gap-2">
          {[
            "1. Load an example or write a short script in the editor.",
            "2. Press Run and read Figure first, then Workspace, then Console.",
            "3. Use slider(...) and animate(...) to rerun the same script with new inputs.",
            interfaceLevel === "guided"
              ? "4. Search Functions when you want to find a supported command or see its syntax."
              : "4. If a script feels broken, check Reference for supported syntax and current limits before assuming MATLAB parity.",
          ].map((item) => (
            <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
              {item}
            </div>
          ))}
        </div>
      </div>
      {interfaceLevel === "guided" && (
        <div className="rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: C.surface2, color: C.blue }}><BookOpen className="h-5 w-5" /></div>
            <div>
              <div className="text-sm font-semibold">Learn from working examples</div>
              <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                Browse plots, matrices, programming, statistics, interactive controls, and 3D models. Every example includes a line-by-line explanation and output from the real OpenMAT engine.
              </div>
            </div>
          </div>
          <button type="button" onClick={() => openExampleLibrary()} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold" style={{ borderColor: C.blue, background: C.surface2, color: C.blue }}>
            <BookOpen className="h-4 w-4" />
            Explore the example library
          </button>
          <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
            Loading an example opens it in a new tab, so your current script stays intact.
          </div>
        </div>
      )}
      {interfaceLevel === "advanced" && (
        <>
      <div
        className="rounded-2xl border p-4"
        style={{ borderColor: C.border, background: C.surface }}
      >
        <div className="text-sm font-semibold">Current OpenMAT Limits</div>
        <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
          Strong for numeric scripting, classroom linear algebra, plotting, interactive sliders, and native 3D demos. Not yet a full MATLAB desktop or toolbox replacement.
        </div>
        <div className="mt-3 grid gap-2">
          {[
            "Good today: matrices, loops, local functions, anonymous functions, plot/hold, subplot, surf/mesh/plot3/scatter3, sliders, animate.",
            "Missing or partial: toolbox workflows, broad file I/O patterns, classdef/packages, full figure styling, full MATLAB graphics-handle behavior.",
            "Gradient descent is scriptable here. Color-mapped optimization surfaces and richer per-series styling still need more plotting controls.",
          ].map((item) => (
            <div key={item} className="rounded-xl border px-3 py-2 text-xs leading-5" style={{ borderColor: C.border, background: C.surface2, color: C.muted }}>
              {item}
            </div>
          ))}
        </div>
      </div>
      <div
        className="rounded-2xl border px-3 py-2 text-xs leading-5"
        style={{ borderColor: C.border, background: C.surface, color: C.muted }}
      >
        Examples open in a new script tab so your current work stays intact. `Restore`
        brings back the last session snapshot after resets, imports, or accidental closes.
      </div>
      <div
        className="rounded-2xl border p-4"
        style={{ borderColor: C.border, background: C.surface }}
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold">Featured OpenMAT Demos</div>
            <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
              These are the strongest “show, don’t tell” examples for challenge judges: interactivity, animation, and engineering-style behavior in one click.
            </div>
          </div>
        </div>
        <div className="mt-3 grid gap-2">
          {featuredExampleShowcase.map((example) => {
            const Icon = example.icon;
            return (
              <button
                key={example.id}
                type="button"
                onClick={() => openExampleLibrary(example.id)}
                className="flex items-start gap-3 rounded-xl border px-3 py-3 text-left"
                style={{ borderColor: C.border, background: C.surface2 }}
              >
                <div
                  className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                  style={{ background: "rgba(23, 105, 209, 0.12)" }}
                >
                  <Icon className="h-4 w-4" style={{ color: C.blue }} />
                </div>
                <div>
                  <div className="text-sm font-semibold">{example.label}</div>
                  <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                    {example.description}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
      {browserExampleList.map((example) => {
        const Icon = example.icon;
        return (
          <button
            key={example.id}
            type="button"
            onClick={() => openExampleLibrary(example.id)}
            className="flex w-full items-start gap-3 rounded-2xl border px-3 py-3 text-left"
            style={{ borderColor: C.border, background: C.surface }}
          >
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
              style={{ background: "rgba(23, 105, 209, 0.12)" }}
            >
              <Icon className="h-4 w-4" style={{ color: C.blue }} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="text-sm font-semibold">{example.label}</div>
                {example.matlabLike && (
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]"
                    style={{ background: C.surface2, color: C.blue }}
                  >
                    MATLAB-like
                  </span>
                )}
                {example.featured && (
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]"
                    style={{ background: C.surface2, color: C.amber }}
                  >
                    Featured
                  </span>
                )}
              </div>
              <div className="mt-1 text-xs leading-5" style={{ color: C.muted }}>
                {example.description}
              </div>
            </div>
          </button>
        );
      })}
        </>
      )}
    </div>
  );
}
