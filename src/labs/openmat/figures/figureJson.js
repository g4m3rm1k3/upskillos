// Reading and changing a figure, which is kept as JSON.
export function parseFigureJson(figureJson) {
  if (!figureJson) return null;
  try {
    return typeof figureJson === "string" ? JSON.parse(figureJson) : figureJson;
  } catch {
    return null;
  }
}

function stringifyFigure(fig) {
  return JSON.stringify(fig);
}

function updateFigureBounds(figureJson, updater) {
  const fig = parseFigureJson(figureJson);
  if (!fig) return figureJson;
  const nextBounds = updater({
    xmin: fig.xmin,
    xmax: fig.xmax,
    ymin: fig.ymin,
    ymax: fig.ymax,
  });
  if (!nextBounds) return figureJson;
  return stringifyFigure({ ...fig, ...nextBounds });
}

export function scaleFigureBounds(figureJson, factor) {
  return updateFigureBounds(figureJson, ({ xmin, xmax, ymin, ymax }) => {
    const xCenter = (xmin + xmax) / 2;
    const yCenter = (ymin + ymax) / 2;
    const xHalf = ((xmax - xmin) * factor) / 2;
    const yHalf = ((ymax - ymin) * factor) / 2;
    return {
      xmin: xCenter - xHalf,
      xmax: xCenter + xHalf,
      ymin: yCenter - yHalf,
      ymax: yCenter + yHalf,
    };
  });
}

export function toggleFigureGrid(figureJson) {
  const fig = parseFigureJson(figureJson);
  if (!fig) return figureJson;
  const hasGrid = fig.elements?.some((element) => element.type === "grid");
  const elements = hasGrid
    ? fig.elements.filter((element) => element.type !== "grid")
    : [
        {
          type: "grid",
          step: Math.max((fig.xmax - fig.xmin) / 8, 1e-6),
          color: "border",
        },
        ...(fig.elements || []),
      ];
  return stringifyFigure({ ...fig, elements });
}

export function extractFigureMeta(figureJson) {
  const fig = parseFigureJson(figureJson);
  if (!fig) return { axisMode: "auto", hasGrid: true };
  return {
    axisMode: fig.axisMode || "auto",
    hasGrid: fig.elements?.some((element) => element.type === "grid") ?? true,
  };
}

export function augmentSpringMassFigure(figureJson, model, C) {
  if (!model?.active) return figureJson;
  const parsed = parseFigureJson(figureJson);
  if (!parsed || parsed.type !== "opencalc_figure") return figureJson;
  const next = {
    ...parsed,
    elements: [
      ...(parsed.elements || []),
      {
        type: "curve",
        xs: model.tt,
        ys: model.xx,
        color: C.purple,
        width: 2,
      },
      {
        type: "scatter",
        xs: [model.t],
        ys: [model.displacement],
        color: C.red,
        radius: 4,
        labels: null,
      },
      {
        type: "text",
        pos: [parsed.xmin + (parsed.xmax - parsed.xmin) * 0.03, parsed.ymax - (parsed.ymax - parsed.ymin) * 0.08],
        content: "Assembly response",
        color: C.purple,
        size: 11,
      },
    ],
  };
  return stringifyFigure(next);
}
