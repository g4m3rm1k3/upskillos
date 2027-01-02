import FigureRenderer from "../../../components/notebooks/FigureRenderer.jsx";
import { parseFigureJson } from "./figureJson.js";

export function renderOpenMatFigure(figureJson, C, emptyHeight = 180) {
  const parsed = parseFigureJson(figureJson);
  if (parsed?.type === "opencalc_subplots") {
    const { cols, panels } = parsed;
    return (
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          gap: 8,
        }}
      >
        {panels.map((panel, idx) => (
          <div key={idx} style={{ minWidth: 0 }}>
            {panel ? (
              <FigureRenderer figureJson={panel} C={C} />
            ) : (
              <div
                style={{
                  height: emptyHeight,
                  borderRadius: 8,
                  background: C.surface2,
                  border: `1px solid ${C.border}`,
                }}
              />
            )}
          </div>
        ))}
      </div>
    );
  }
  return <FigureRenderer figureJson={figureJson} C={C} />;
}
