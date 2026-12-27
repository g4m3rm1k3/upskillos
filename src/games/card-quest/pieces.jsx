// Dice, cards and the small parts every screen uses.
import { RED_SUITS } from './deck.js'

const DICE_DOTS = {
  1: [[1, 1]],
  2: [
    [0, 0],
    [2, 2],
  ],
  3: [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
  4: [
    [0, 0],
    [0, 2],
    [2, 0],
    [2, 2],
  ],
  5: [
    [0, 0],
    [0, 2],
    [1, 1],
    [2, 0],
    [2, 2],
  ],
  6: [
    [0, 0],
    [0, 2],
    [1, 0],
    [1, 2],
    [2, 0],
    [2, 2],
  ],
};

export function DiceFace({ value, size = 52, highlight = false }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 3 3"
      style={{
        background: highlight ? "#1e1b4b" : "#f8fafc",
        borderRadius: size * 0.15,
        border: highlight ? "2px solid #818cf8" : "1.5px solid #cbd5e1",
        display: "block",
        flexShrink: 0,
        transition: "all 0.2s",
      }}
    >
      {(DICE_DOTS[value] || []).map(([r, c], i) => (
        <circle
          key={i}
          cx={c + 0.5}
          cy={r + 0.5}
          r={0.26}
          fill={highlight ? "#a5b4fc" : "#1e293b"}
        />
      ))}
    </svg>
  );
}

export function PlayingCard({ value, suit, selected, onClick, small = false }) {
  const red = RED_SUITS.includes(suit);
  const w = small ? 38 : 54,
    h = small ? 54 : 76;
  return (
    <div
      onClick={onClick}
      style={{
        width: w,
        height: h,
        borderRadius: 6,
        border: selected ? "2.5px solid #818cf8" : "1.5px solid #cbd5e1",
        background: selected ? "#eef2ff" : "#fff",
        cursor: onClick ? "pointer" : "default",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "3px 4px",
        boxSizing: "border-box",
        userSelect: "none",
        transform: selected ? "translateY(-8px) scale(1.05)" : "none",
        transition: "all 0.15s",
        flexShrink: 0,
      }}
    >
      <span
        style={{
          fontSize: small ? 9 : 11,
          fontWeight: 700,
          color: red ? "#dc2626" : "#1e293b",
          lineHeight: 1,
        }}
      >
        {value}
      </span>
      <span
        style={{
          fontSize: small ? 11 : 16,
          textAlign: "center",
          color: red ? "#dc2626" : "#1e293b",
          lineHeight: 1,
        }}
      >
        {suit}
      </span>
      <span
        style={{
          fontSize: small ? 9 : 11,
          fontWeight: 700,
          color: red ? "#dc2626" : "#1e293b",
          lineHeight: 1,
          alignSelf: "flex-end",
          transform: "rotate(180deg)",
        }}
      >
        {value}
      </span>
    </div>
  );
}

export function FormulaBox({ text }) {
  return (
    <div
      style={{
        background: "#1e1b4b",
        color: "#a5b4fc",
        borderRadius: 8,
        padding: "10px 14px",
        fontFamily: "'Courier New',monospace",
        fontSize: 12,
        margin: "10px 0",
        lineHeight: 1.6,
      }}
    >
      {text}
    </div>
  );
}

export function Badge({ children, color = "#6366f1" }) {
  return (
    <span
      style={{
        display: "inline-block",
        padding: "2px 8px",
        borderRadius: 99,
        background: color + "22",
        color,
        fontSize: 11,
        fontWeight: 600,
      }}
    >
      {children}
    </span>
  );
}

export function ProgressBar({ value, max, color = "#6366f1" }) {
  return (
    <div
      style={{
        height: 5,
        background: "#1e293b",
        borderRadius: 3,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          height: "100%",
          width: `${Math.max(3, Math.round((value / max) * 100))}%`,
          background: color,
          transition: "width 0.4s",
          borderRadius: 3,
        }}
      />
    </div>
  );
}

export function TeacherBubble({ text }) {
  return (
    <div
      style={{
        background: "#f0f4ff",
        border: "1.5px solid #c7d2fe",
        borderRadius: 12,
        padding: "12px 16px",
        position: "relative",
        marginBottom: 4,
      }}
    >
      <div
        style={{
          position: "absolute",
          bottom: -8,
          left: 20,
          width: 0,
          height: 0,
          borderLeft: "8px solid transparent",
          borderRight: "8px solid transparent",
          borderTop: "8px solid #c7d2fe",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: -6.5,
          left: 21,
          width: 0,
          height: 0,
          borderLeft: "7px solid transparent",
          borderRight: "7px solid transparent",
          borderTop: "7px solid #f0f4ff",
        }}
      />
      <p
        style={{ margin: 0, fontSize: 13, color: "#312e81", lineHeight: 1.65 }}
      >
        {text}
      </p>
    </div>
  );
}
