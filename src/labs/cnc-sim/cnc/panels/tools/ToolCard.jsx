import { C } from "../../sim/palette.js";
import { inferUnits, normalizeToolDefinition } from "../../sim/toolTable.js";
import { fromMm } from "../../sim/units.js";
import { useSim } from "../../state/simContext.js";

export default function ToolCard({ n, t }) {
  const { activeToolClass, ms, setEditTool, setMs, setToolUnits, setTools } = useSim();

  return (
    <div
      className={`tcard${ms.activeT == n ? " on" : ""}`}
      onClick={() => {
        setMs((m) => ({ ...m, activeT: +n, activeH: +n }));
        setEditTool({
          ...normalizeToolDefinition(t, +n, activeToolClass),
          n: +n,
        });
        setToolUnits(inferUnits(t.units, "mm"));
      }}
    >
      <div className="tcard-h">
        <span className="tcard-name">
          T{String(n).padStart(2, "0")} — {t.type}
        </span>
        {ms.activeT == n && (
          <span
            style={{
              fontSize: 7,
              background: C.amber,
              color: C.onColor,
              borderRadius: 2,
              padding: "1px 4px",
              fontWeight: 700,
            }}
          >
            ACTIVE
          </span>
        )}
        {t.cls === "live" && (
          <span
            style={{
              fontSize: 7,
              background: C.teal,
              color: C.onColor,
              borderRadius: 2,
              padding: "1px 4px",
              fontWeight: 700,
              marginLeft: 3,
            }}
          >
            LIVE
          </span>
        )}
        <button
          style={{
            background: "none",
            border: "none",
            color: C.txt3,
            cursor: "pointer",
            marginLeft: "auto",
          }}
          onClick={(e) => {
            e.stopPropagation();
            setTools((prev) => {
              const next = { ...prev };
              delete next[n];
              return next;
            });
          }}
        >
          ✕
        </button>
      </div>
      <div className="tcard-meta">
        {t.desc}{" "}
        {t.dia
          ? `Ø${fromMm(t.dia, t.units || "mm")} ${t.units === "inch" ? "in" : "mm"}`
          : ""}{" "}
        TLO:{fromMm(t.tlo, t.units || "mm")}{" "}
        {t.units === "inch" ? "in" : "mm"} {t.mat}
        {t.source ? ` · ${t.source}` : ""}
      </div>
    </div>
  );
}
