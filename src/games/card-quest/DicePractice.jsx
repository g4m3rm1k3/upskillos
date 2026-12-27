// Practice: probability with two dice.
import { useState } from "react";
import { ProfessorModal } from './ProfessorModal.jsx'
import { rollDie, SUM_COUNTS } from './deck.js'
import { DICE_PREDICTIONS } from './lessons/topics.jsx'
import { DiceFace } from './pieces.jsx'

export function DicePractice({ onBack, onScore }) {
  const [dice, setDice] = useState([1, 1]);
  const [pred, setPred] = useState(null);
  const [interrupt, setInterrupt] = useState(null);
  const [pts, setPts] = useState(0);
  const [streak, setStreak] = useState(0);
  const [history, setHistory] = useState([]);
  const [totalRolls, setTotalRolls] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [activeGroup, setActiveGroup] = useState(0);

  const groups = [DICE_PREDICTIONS.slice(0, 6), DICE_PREDICTIONS.slice(6, 12)];
  const visiblePreds = groups[activeGroup];

  const doRoll = () => {
    if (!pred) return;
    const d = [rollDie(), rollDie()];
    setDice(d);
    const correct = pred.check(d[0], d[1]);
    const newStreak = correct ? streak + 1 : 0;
    setStreak(newStreak);
    const bonus = correct && newStreak >= 3 ? 5 : 0;
    const earned = correct ? 10 + bonus : -3;
    setPts((p) => p + earned);
    setTotalRolls((t) => t + 1);
    if (correct) setCorrectCount((c) => c + 1);
    setHistory((h) => [...h.slice(-14), { label: pred.shortLabel, correct }]);
    setInterrupt({
      correct,
      prediction: pred,
      dice: d,
      profText: correct ? pred.profCorrect : pred.profWrong,
      mathBreakdown: pred.breakdown,
      formula: pred.formula,
      bonus,
      earned,
    });
  };

  const dismiss = () => {
    setPred(null);
    setInterrupt(null);
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#0f172a",
        padding: "1.5rem",
        fontFamily: "system-ui,sans-serif",
      }}
    >
      <ProfessorModal interrupt={interrupt} onDismiss={dismiss} />
      <div style={{ maxWidth: 620, margin: "0 auto" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 14,
          }}
        >
          <button
            onClick={() => onScore(pts)}
            style={{
              background: "transparent",
              border: "none",
              color: "#64748b",
              cursor: "pointer",
              fontSize: 20,
              padding: 0,
            }}
          >
            ←
          </button>
          <div style={{ flex: 1 }}>
            <p
              style={{
                margin: 0,
                color: "#8b5cf6",
                fontSize: 11,
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: 1,
              }}
            >
              Probability Practice — Professor Nova
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {streak >= 2 && (
              <span style={{ color: "#f59e0b", fontSize: 12, fontWeight: 600 }}>
                🔥×{streak}
              </span>
            )}
            <div
              style={{
                background: "#1e293b",
                borderRadius: 8,
                padding: "5px 12px",
              }}
            >
              <span style={{ color: "#fbbf24", fontWeight: 700, fontSize: 15 }}>
                {pts} XP
              </span>
            </div>
          </div>
        </div>

        <div
          style={{
            background: "#1e293b",
            borderRadius: 14,
            padding: "14px",
            border: "1px solid #334155",
            marginBottom: 12,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              marginBottom: 12,
            }}
          >
            <DiceFace value={dice[0]} size={54} />
            <DiceFace value={dice[1]} size={54} />
            <div style={{ marginLeft: 8 }}>
              <p style={{ margin: 0, color: "#64748b", fontSize: 11 }}>
                Last sum
              </p>
              <p
                style={{
                  margin: 0,
                  color: "#f8fafc",
                  fontSize: 26,
                  fontWeight: 700,
                  lineHeight: 1,
                }}
              >
                {dice[0] + dice[1]}
              </p>
            </div>
            <div style={{ marginLeft: "auto", textAlign: "right" }}>
              <p style={{ margin: 0, color: "#64748b", fontSize: 11 }}>
                Accuracy
              </p>
              <p
                style={{
                  margin: 0,
                  color:
                    totalRolls > 0 && correctCount / totalRolls > 0.5
                      ? "#4ade80"
                      : "#f87171",
                  fontSize: 18,
                  fontWeight: 700,
                  lineHeight: 1,
                }}
              >
                {totalRolls > 0
                  ? Math.round((correctCount / totalRolls) * 100)
                  : "-"}
                %
              </p>
            </div>
          </div>
          {history.length > 0 && (
            <div style={{ display: "flex", gap: 3, flexWrap: "wrap" }}>
              {history.map((h, i) => (
                <div
                  key={i}
                  style={{
                    padding: "2px 6px",
                    borderRadius: 4,
                    background: h.correct ? "#052e16" : "#2d1515",
                    border: `1px solid ${h.correct ? "#4ade80" : "#ef4444"}`,
                    fontSize: 9,
                    color: h.correct ? "#4ade80" : "#f87171",
                    fontWeight: 600,
                  }}
                >
                  {h.label}
                  {h.correct ? "✓" : "✗"}
                </div>
              ))}
            </div>
          )}
        </div>

        <div
          style={{
            background: "#1e293b",
            borderRadius: 14,
            padding: "14px",
            border: "1px solid #334155",
            marginBottom: 10,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 10,
            }}
          >
            <p style={{ margin: 0, color: "#94a3b8", fontSize: 12 }}>
              Pick a prediction, then roll!
            </p>
            <div style={{ display: "flex", gap: 4 }}>
              {groups.map((_, gi) => (
                <button
                  key={gi}
                  onClick={() => {
                    setActiveGroup(gi);
                    setPred(null);
                  }}
                  style={{
                    padding: "3px 10px",
                    borderRadius: 6,
                    fontSize: 11,
                    border: `1px solid ${activeGroup === gi ? "#6366f1" : "#334155"}`,
                    background: activeGroup === gi ? "#6366f1" : "transparent",
                    color: activeGroup === gi ? "#fff" : "#64748b",
                    cursor: "pointer",
                  }}
                >
                  {gi === 0 ? "Basic" : "Advanced"}
                </button>
              ))}
            </div>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr 1fr",
              gap: 7,
            }}
          >
            {visiblePreds.map((p) => {
              const sel = pred?.id === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => setPred(p)}
                  style={{
                    background: sel ? "#312e81" : "#0f172a",
                    border: `1.5px solid ${sel ? "#818cf8" : "#334155"}`,
                    borderRadius: 9,
                    padding: "9px 5px",
                    cursor: "pointer",
                    transition: "all 0.15s",
                  }}
                >
                  <p
                    style={{
                      margin: "0 0 2px",
                      color: sel ? "#c7d2fe" : "#e2e8f0",
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    {p.shortLabel}
                  </p>
                  <p
                    style={{
                      margin: "0 0 2px",
                      color: sel ? "#a5b4fc" : "#64748b",
                      fontSize: 9,
                      lineHeight: 1.3,
                    }}
                  >
                    {p.label}
                  </p>
                  <p
                    style={{
                      margin: 0,
                      color: sel ? "#818cf8" : "#475569",
                      fontSize: 9,
                      fontFamily: "monospace",
                    }}
                  >
                    {p.prob}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <button
          onClick={doRoll}
          disabled={!pred}
          style={{
            width: "100%",
            background: pred ? "#6366f1" : "#1e293b",
            color: pred ? "#fff" : "#475569",
            border: "none",
            borderRadius: 11,
            padding: "12px",
            fontSize: 14,
            fontWeight: 700,
            cursor: pred ? "pointer" : "default",
            marginBottom: 12,
          }}
        >
          {pred
            ? `Roll! — predicting: "${pred.label}"`
            : "← Select a prediction first"}
        </button>

        <div
          style={{
            background: "#1e293b",
            borderRadius: 12,
            padding: "12px",
            border: "1px solid #334155",
          }}
        >
          <p
            style={{
              margin: "0 0 8px",
              color: "#64748b",
              fontSize: 10,
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: 1,
            }}
          >
            Two-Dice Probability Distribution
          </p>
          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              gap: 3,
              height: 52,
            }}
          >
            {Object.entries(SUM_COUNTS).map(([sum, count]) => {
              const highlight =
                (pred && pred.check(1, parseInt(sum) - 1)) || false;
              return (
                <div
                  key={sum}
                  style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 2,
                  }}
                >
                  <div
                    style={{
                      width: "100%",
                      background:
                        sum === "7"
                          ? "#6366f1"
                          : pred &&
                              [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
                                .filter((s) =>
                                  pred.check(
                                    Math.ceil(s / 2),
                                    Math.floor(s / 2),
                                  ),
                                )
                                .includes(parseInt(sum))
                            ? "#10b981"
                            : "#334155",
                      borderRadius: "2px 2px 0 0",
                      height: `${Math.round((count / 6) * 44)}px`,
                      transition: "background 0.2s",
                    }}
                  />
                  <p style={{ margin: 0, color: "#475569", fontSize: 8 }}>
                    {sum}
                  </p>
                </div>
              );
            })}
          </div>
          <p
            style={{
              margin: "4px 0 0",
              color: "#475569",
              fontSize: 9,
              textAlign: "center",
            }}
          >
            Indigo = sum 7 (most likely). Green = sums your prediction covers.
          </p>
        </div>
      </div>
    </div>
  );
}
