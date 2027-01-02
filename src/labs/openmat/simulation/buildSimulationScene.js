// The drawing list of each simulation, from its workspace variables.
import { getWorkspaceItemValue, toFiniteNumber } from "../workspace/values.js";
import { buildPolylinePath, offsetPath, projectileSceneLayout } from "./sceneGeometry.js";

export function buildSimulationScene(activeSimulation, workspaceItems, C, authoredElements = []) {
  if (!activeSimulation?.id) return null;
  const hasAuthoredScene = authoredElements.length > 0;

  if (activeSimulation.id === "pendulum-lab") {
    const L = Math.max(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "L", 1.2), 1.2), 0.2);
    const bobX = toFiniteNumber(getWorkspaceItemValue(workspaceItems, "x", 0), 0);
    const bobY = toFiniteNumber(getWorkspaceItemValue(workspaceItems, "y", -L), -L);
    const scale = 135 / Math.max(L, 1);
    const pivotX = 170;
    const pivotY = 92;
    const viewX = pivotX + bobX * scale;
    const viewY = pivotY + Math.abs(bobY) * scale;

    return {
      title: "Pendulum scene",
      note: "Figure output still available in the script workspace.",
      width: 520,
      height: 320,
      defs: [
        {
          type: "linearGradient",
          id: "pendulum-glow",
          x1: "0%",
          x2: "100%",
          stops: [
            { offset: "0%", color: C.blue, opacity: "0.25" },
            { offset: "100%", color: C.teal, opacity: "0.5" },
          ],
        },
      ],
      shapes: [
        { type: "rect", x: 0, y: 0, width: 520, height: 320, fill: C.surface3 },
        { type: "line", x1: 60, y1: 260, x2: 460, y2: 260, stroke: C.border, strokeWidth: 2 },
        ...(!hasAuthoredScene ? [
          { type: "line", x1: pivotX, y1: pivotY, x2: viewX, y2: viewY, stroke: "url(#pendulum-glow)", strokeWidth: 5 },
          { type: "circle", cx: pivotX, cy: pivotY, r: 8, fill: C.text },
          { type: "circle", cx: viewX, cy: viewY, r: 24, fill: C.blue, opacity: 0.9 },
          { type: "circle", cx: viewX, cy: viewY, r: 34, fill: C.blue, opacity: 0.12 },
        ] : []),
        {
          type: "path",
          // the swing: an arc of the rod's length around the pivot, out to the release angle
          d: (() => {
            const radius = Math.hypot(viewX - pivotX, viewY - pivotY) || L * scale;
            const theta0 = Math.min(Math.abs(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "theta0", 0.75), 0.75)), 1.5);
            const dx = radius * Math.sin(theta0);
            const dy = radius * Math.cos(theta0);
            return `M ${pivotX - dx} ${pivotY + dy} A ${radius} ${radius} 0 0 0 ${pivotX + dx} ${pivotY + dy}`;
          })(),
          fill: "none",
          stroke: C.border,
          strokeDasharray: "8 8",
        },
        { type: "text", x: 28, y: 34, fill: C.muted, fontSize: 14, text: "Pivot and bob geometry" },
        {
          type: "text",
          x: 28,
          y: 56,
          fill: C.hint,
          fontSize: 12,
          text: hasAuthoredScene
            ? "Editable pendulum scene active. Select a part, pick a point, then Mate or replace it."
            : "This panel is meant to feel like a scene viewport, not just a graph.",
        },
      ],
    };
  }

  if (activeSimulation.id === "spring-mass-lab") {
    const x = toFiniteNumber(getWorkspaceItemValue(workspaceItems, "x", 0), 0);
    const amplitude = Math.max(Math.abs(x), 0.2);
    const massX = 290 + x * 72;
    const springPoints = Array.from({ length: 9 }, (_, index) => {
      const t = index / 8;
      const px = 70 + t * (massX - 100);
      const py = 170 + (index % 2 === 0 ? -22 : 22);
      return `${px},${index === 0 || index === 8 ? 170 : py}`;
    }).join(" ");

    return {
      title: "Spring-mass scene",
      width: 520,
      height: 320,
      shapes: [
        { type: "rect", x: 0, y: 0, width: 520, height: 320, fill: C.surface3 },
        ...(!hasAuthoredScene ? [
          { type: "rect", x: 45, y: 120, width: 18, height: 100, rx: 4, fill: C.border },
          { type: "line", x1: 63, y1: 170, x2: 100, y2: 170, stroke: C.border, strokeWidth: 4 },
          {
            type: "polyline",
            points: springPoints,
            fill: "none",
            stroke: C.teal,
            strokeWidth: 5,
            strokeLinejoin: "round",
            strokeLinecap: "round",
          },
          { type: "rect", x: massX, y: 132, width: 86, height: 76, rx: 18, fill: C.blue, opacity: 0.92 },
          { type: "rect", x: massX, y: 132, width: 86, height: 76, rx: 18, fill: "none", stroke: C.surface, strokeWidth: 2, opacity: 0.3 },
        ] : []),
        { type: "line", x1: 36, y1: 246, x2: 484, y2: 246, stroke: C.border, strokeWidth: 2 },
        { type: "text", x: 28, y: 34, fill: C.muted, fontSize: 14, text: `Mass displacement: ${amplitude.toFixed(3)}` },
        {
          type: "text",
          x: 28,
          y: 56,
          fill: C.hint,
          fontSize: 12,
          text: hasAuthoredScene
            ? "Editable spring-mass scene active. Select the wall, spring, or mass to modify or replace it."
            : "The center viewport is becoming a model scene instead of just a plot target.",
        },
      ],
    };
  }

  if (activeSimulation.id === "projectile-lab") {
    const width = 520;
    const height = 320;
    const layout = projectileSceneLayout(workspaceItems, width, height);
    const { markerX, markerY } = layout;

    return {
      title: "Projectile scene",
      width,
      height,
      shapes: [
        { type: "rect", x: 0, y: 0, width, height, fill: C.surface3 },
        ...(!hasAuthoredScene ? [
          { type: "line", ...layout.ground, stroke: C.border, strokeWidth: 2 },
          { type: "line", ...layout.axis, stroke: C.border, strokeWidth: 2 },
        ] : []),
        ...(layout.arc ? [{ type: "path", d: layout.arc, fill: "none", stroke: C.teal, strokeWidth: 2, strokeDasharray: "6 6", opacity: 0.55 }] : []),
        ...(layout.trail ? [{ type: "path", d: layout.trail, fill: "none", stroke: C.teal, strokeWidth: 5, strokeLinecap: "round" }] : []),
        ...(!hasAuthoredScene ? [
          { type: "circle", cx: markerX, cy: markerY, r: 10, fill: C.blue },
          { type: "circle", cx: markerX, cy: markerY, r: 18, fill: C.blue, opacity: 0.16 },
        ] : []),
        { type: "text", x: 28, y: 34, fill: C.muted, fontSize: 14, text: "Trajectory viewport with live projectile marker" },
        {
          type: "text",
          x: 28,
          y: 56,
          fill: C.hint,
          fontSize: 12,
          text: hasAuthoredScene
            ? "Editable projectile scene active. Select the projectile or ground, then modify, mate, or replace it."
            : "The graph still matters, but the center panel should read as a simulation scene first.",
        },
      ],
    };
  }

  if (activeSimulation.id === "merchant-lab") {
    const Fc = toFiniteNumber(getWorkspaceItemValue(workspaceItems, "Fc", 180), 180);
    const Ft = toFiniteNumber(getWorkspaceItemValue(workspaceItems, "Ft", 90), 90);
    const R = toFiniteNumber(getWorkspaceItemValue(workspaceItems, "R", Math.hypot(Fc, Ft)), Math.hypot(Fc, Ft));
    const scale = 0.65;
    const originX = 170;
    const originY = 190;
    const radius = Math.max(R * scale, 12);

    return {
      title: "Merchant cutting-force scene",
      width: 520,
      height: 320,
      shapes: [
        { type: "rect", x: 0, y: 0, width: 520, height: 320, fill: C.surface3 },
        { type: "circle", cx: originX, cy: originY, r: radius, fill: "none", stroke: C.border, strokeWidth: 2, opacity: 0.8 },
        ...(!hasAuthoredScene ? [
          { type: "polygon", points: "90,90 158,90 122,152", fill: C.border, stroke: C.blue, strokeWidth: 2, fillOpacity: 0.2 },
          { type: "polygon", points: "158,88 230,66 246,96 176,116", fill: C.teal, stroke: C.teal, strokeWidth: 2, fillOpacity: 0.16 },
        ] : []),
        { type: "text", x: 28, y: 34, fill: C.muted, fontSize: 14, text: "Merchant circle and cutting-force decomposition" },
        {
          type: "text",
          x: 28,
          y: 56,
          fill: C.hint,
          fontSize: 12,
          text: hasAuthoredScene
            ? "Editable cutting-force scene active. Select tool, chip, or force vectors and modify them directly."
            : "Useful for cutting mechanics, tool loads, and the bridge toward machining simulations.",
        },
      ],
    };
  }

  if (activeSimulation.id === "beam-lab") {
    const xs = getWorkspaceItemValue(workspaceItems, "x", []);
    const ys = getWorkspaceItemValue(workspaceItems, "y", []);
    const F = Math.max(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "F", 320), 320), 0);
    const delta = Math.abs(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "delta", 0.01), 0.01));
    const sigma = toFiniteNumber(getWorkspaceItemValue(workspaceItems, "sigma", 0), 0);
    const strain = toFiniteNumber(getWorkspaceItemValue(workspaceItems, "strain", 0), 0);
    const width = 520;
    const height = 320;
    const path = buildPolylinePath(xs, ys, width - 120, 120, 0);
    const beamPath = path ? offsetPath(path, 94, 112) : null;
    const tipX = 430;
    const tipY = 156 + Math.min(80, Math.max(6, delta * 3200));

    return {
      title: "Beam / cantilever scene",
      width,
      height,
      shapes: [
        { type: "rect", x: 0, y: 0, width, height, fill: C.surface3 },
        ...(!authoredElements.length ? [
          { type: "rect", x: 48, y: 108, width: 28, height: 116, rx: 4, fill: C.border },
          { type: "support", x: 90, y: 156, size: 18, fill: C.amber },
          { type: "line", x1: 74, y1: 156, x2: 430, y2: 156, stroke: C.border, strokeWidth: 2, strokeDasharray: "8 8" },
          ...(beamPath ? [{ type: "path", d: beamPath, fill: "none", stroke: C.blue, strokeWidth: 6, strokeLinecap: "round" }] : []),
          { type: "line", x1: tipX, y1: tipY - 46, x2: tipX, y2: tipY + 18, stroke: C.red, strokeWidth: 4 },
          { type: "polygon", points: `${tipX - 8},${tipY + 4} ${tipX + 8},${tipY + 4} ${tipX},${tipY + 20}`, fill: C.red, stroke: C.red, strokeWidth: 2 },
          { type: "line", x1: 90, y1: 250, x2: 430, y2: 250, stroke: C.hint, strokeWidth: 2 },
        ] : []),
        { type: "text", x: 28, y: 30, fill: C.muted, fontSize: 14, text: `Tip deflection: ${delta.toExponential(2)} m` },
        { type: "text", x: 28, y: 52, fill: C.hint, fontSize: 12, text: `Stress ${sigma.toExponential(2)} Pa • Strain ${strain.toExponential(2)}` },
        {
          type: "text",
          x: 28,
          y: 74,
          fill: C.hint,
          fontSize: 12,
          text: authoredElements.length
            ? "Editable scene active. Select a part, then use Mate or ScratchPad replacement."
            : "A first engineering workbench: support, member, load, section, and response.",
        },
        ...(!authoredElements.length ? [{ type: "text", x: tipX - 18, y: tipY - 54, fill: C.red, fontSize: 12, text: `F ${F.toFixed(0)} N` }] : []),
      ],
    };
  }

  if (activeSimulation.id === "chatter-lab") {
    const f_n = Math.abs(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "f_n", 480), 480));
    const toothHz = Math.abs(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "tooth_hz", 800), 800));
    const delta = Math.abs(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "delta", 0.0002), 0.0002));
    const ratio = Math.abs(toFiniteNumber(getWorkspaceItemValue(workspaceItems, "chatter_ratio", 1.2), 1.2));
    const tipX = 362;
    const baseY = 160;
    const tipY = baseY + Math.min(42, Math.max(2, delta * 18000));
    return {
      title: "Natural frequency / chatter scene",
      width: 520,
      height: 320,
      shapes: [
        { type: "rect", x: 0, y: 0, width: 520, height: 320, fill: C.surface3 },
        ...(!hasAuthoredScene ? [
          { type: "rect", x: 54, y: 102, width: 36, height: 104, rx: 8, fill: C.border },
          { type: "line", x1: 96, y1: baseY, x2: tipX, y2: tipY, stroke: C.blue, strokeWidth: 6, strokeLinecap: "round" },
          { type: "circle", cx: tipX, cy: tipY, r: 14, fill: C.teal, opacity: 0.92 },
          { type: "line", x1: 408, y1: 78, x2: 408, y2: 222, stroke: C.border, strokeWidth: 1.5, strokeDasharray: "6 6" },
          { type: "line", x1: 84, y1: 250, x2: 448, y2: 250, stroke: C.border, strokeWidth: 2 },
        ] : []),
        { type: "text", x: 28, y: 34, fill: C.muted, fontSize: 14, text: `Natural ${f_n.toFixed(0)} Hz • Tooth-pass ${toothHz.toFixed(0)} Hz` },
        { type: "text", x: 28, y: 56, fill: ratio > 0.85 && ratio < 1.15 ? C.red : C.hint, fontSize: 12, text: ratio > 0.85 && ratio < 1.15 ? "Warning: excitation is near the natural frequency band." : `Chatter ratio: ${ratio.toFixed(2)}` },
      ],
    };
  }

  return null;
}
