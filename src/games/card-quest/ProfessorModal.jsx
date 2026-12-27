// The professor's explanation of a prediction.
import { DiceFace } from './pieces.jsx'

export function ProfessorModal({ interrupt, onDismiss }) {
  if (!interrupt) return null;
  const { correct, prediction, dice, profText, mathBreakdown, formula } =
    interrupt;
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.8)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        padding: "1rem",
      }}
    >
      <div
        style={{
          background: "#0f172a",
          border: `2px solid ${correct ? "#4ade80" : "#f59e0b"}`,
          borderRadius: 16,
          maxWidth: 460,
          width: "100%",
          padding: "1.5rem",
        }}
      >
        <div
          style={{
            display: "flex",
            gap: 12,
            alignItems: "flex-start",
            marginBottom: 14,
          }}
        >
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: "50%",
              background: correct ? "#052e16" : "#1c1002",
              border: `2px solid ${correct ? "#4ade80" : "#f59e0b"}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 26,
              flexShrink: 0,
            }}
          >
            {correct ? "🎓" : "🤔"}
          </div>
          <div>
            <p
              style={{
                margin: "0 0 2px",
                color: correct ? "#4ade80" : "#f59e0b",
                fontWeight: 700,
                fontSize: 15,
              }}
            >
              Professor Nova — {correct ? "Well done!" : "Let me explain..."}
            </p>
            <p style={{ margin: 0, color: "#94a3b8", fontSize: 12 }}>
              Prediction:{" "}
              <span style={{ color: "#e2e8f0", fontWeight: 600 }}>
                {prediction.label}
              </span>
              {dice &&
                dice.length === 2 &&
                typeof dice[0] === "number" &&
                dice[0] <= 6 && (
                  <span>
                    {" "}
                    | Rolled:{" "}
                    <span style={{ color: "#e2e8f0", fontWeight: 600 }}>
                      {dice[0]}+{dice[1]}={dice[0] + dice[1]}
                    </span>
                  </span>
                )}
            </p>
          </div>
        </div>

        {dice &&
          dice.length === 2 &&
          typeof dice[0] === "number" &&
          dice[0] <= 6 && (
            <div
              style={{
                display: "flex",
                gap: 8,
                marginBottom: 14,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <DiceFace value={dice[0]} size={44} highlight={!correct} />
              <span style={{ color: "#64748b", fontSize: 20 }}>+</span>
              <DiceFace value={dice[1]} size={44} highlight={!correct} />
              <span style={{ color: "#64748b", fontSize: 18 }}>=</span>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 8,
                  background: correct ? "#052e16" : "#1c1002",
                  border: `1.5px solid ${correct ? "#4ade80" : "#f59e0b"}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 22,
                  fontWeight: 700,
                  color: correct ? "#4ade80" : "#f59e0b",
                }}
              >
                {dice[0] + dice[1]}
              </div>
            </div>
          )}

        <div
          style={{
            background: "#1e293b",
            borderRadius: 10,
            padding: "12px 14px",
            marginBottom: 10,
          }}
        >
          <p
            style={{
              margin: "0 0 8px",
              color: "#e2e8f0",
              fontSize: 13,
              lineHeight: 1.65,
            }}
          >
            {profText}
          </p>
          {mathBreakdown && (
            <div
              style={{
                borderTop: "1px solid #334155",
                paddingTop: 8,
                marginTop: 6,
              }}
            >
              {mathBreakdown.map((line, i) => (
                <p
                  key={i}
                  style={{
                    margin: "3px 0",
                    fontSize: 12,
                    color: "#a5b4fc",
                    fontFamily: "'Courier New',monospace",
                  }}
                >
                  {line}
                </p>
              ))}
            </div>
          )}
        </div>
        {formula && (
          <div
            style={{
              background: "#1e1b4b",
              borderRadius: 8,
              padding: "9px 12px",
              marginBottom: 14,
            }}
          >
            <p
              style={{
                margin: 0,
                fontSize: 11,
                color: "#c7d2fe",
                fontFamily: "'Courier New',monospace",
              }}
            >
              {formula}
            </p>
          </div>
        )}

        <button
          onClick={onDismiss}
          style={{
            width: "100%",
            background: correct ? "#166534" : "#92400e",
            color: correct ? "#4ade80" : "#fbbf24",
            border: "none",
            borderRadius: 10,
            padding: "11px",
            fontSize: 14,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          {correct ? "Got it, keep going! →" : "Understood, try again →"}
        </button>
      </div>
    </div>
  );
}
