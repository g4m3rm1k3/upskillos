// An equation box and a matrix, as the lessons show them.
import { fmt } from './maths.js'

// ─── Equation box renderer ────────────────────────────────────────────────
// Renders a live equation like M × v = result with colored parts
export function EqBox({ parts }) {
  // parts: array of { text, color, size, mono }
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "2px",
        padding: "10px 14px",
        background: "rgba(2,8,22,0.9)",
        border: "1px solid rgba(40,80,160,0.4)",
        borderRadius: "6px",
        lineHeight: 1,
      }}
    >
      {parts.map((p, i) => (
        <span
          key={i}
          style={{
            color: p.color || "#c8daf0",
            fontSize: p.size || 14,
            fontFamily: "Courier New, monospace",
            fontWeight: p.bold ? "bold" : "normal",
            letterSpacing: p.loose ? "1px" : "normal",
          }}
        >
          {p.text}
        </span>
      ))}
    </div>
  );
}

function MatrixDisplay({
  m,
  color = "#b06aff",
  label = "M",
  highlight = null,
}) {
  const [a, b, c, d] = m;
  // highlight: 0=a,1=b,2=c,3=d
  const cell = (val, idx) => (
    <span
      style={{
        color: highlight === idx ? "#fff" : color,
        background: highlight === idx ? color + "33" : "transparent",
        padding: "0 2px",
        borderRadius: 2,
        fontFamily: "Courier New, monospace",
        fontSize: 14,
      }}
    >
      {fmt(val)}
    </span>
  );
  return (
    <span style={{ fontFamily: "Courier New, monospace", fontSize: 14 }}>
      <span style={{ color: "#3a6a9a" }}>{label} = </span>
      <span style={{ color: "#3a6a9a" }}>⎡</span>
      {cell(a, 0)}
      <span style={{ color: "#3a6a9a" }}> </span>
      {cell(b, 1)}
      <span style={{ color: "#3a6a9a" }}>⎤</span>
      <span style={{ color: "#3a6a9a" }}> ⎣</span>
      {cell(c, 2)}
      <span style={{ color: "#3a6a9a" }}> </span>
      {cell(d, 3)}
      <span style={{ color: "#3a6a9a" }}>⎦</span>
    </span>
  );
}
