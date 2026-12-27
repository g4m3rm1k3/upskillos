// Practice: mean, spread and other statistics.
import { useState } from "react";
import { ProfessorModal } from './ProfessorModal.jsx'
import { rollDie } from './deck.js'
import { DiceFace } from './pieces.jsx'

export function StatsPractice({ onBack, onScore }) {
  const [rolls, setRolls] = useState([]);
  const [d, setD] = useState(3);
  const [interrupt, setInterrupt] = useState(null);
  const [pts, setPts] = useState(0);
  const [question, setQuestion] = useState(null);
  const [answer, setAnswer] = useState("");
  const [ansResult, setAnsResult] = useState(null);

  const doRoll = () => {
    const val = rollDie();
    const newRolls = [...rolls, val];
    setRolls(newRolls);
    setD(val);
    if (newRolls.length >= 5 && newRolls.length % 5 === 0)
      generateQuestion(newRolls);
  };

  const generateQuestion = (vals) => {
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    const sorted = [...vals].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    const median = sorted.length % 2 === 0
      ? parseFloat(((sorted[mid - 1] + sorted[mid]) / 2).toFixed(1))
      : sorted[mid];
    const freq = {};
    vals.forEach((v) => {
      freq[v] = (freq[v] || 0) + 1;
    });
    const mode = parseInt(
      Object.keys(freq).sort((a, b) => freq[b] - freq[a])[0],
    );
    const variance =
      vals.reduce((a, v) => a + (v - mean) ** 2, 0) / vals.length;
    const qs = [
      {
        q: "What is the MEAN of your rolls? (round to 1 decimal)",
        a: parseFloat(mean.toFixed(1)),
        explain: `Mean = (${vals.join("+")})/n = ${vals.reduce((a, b) => a + b, 0)}/${vals.length} = ${mean.toFixed(2)}`,
      },
      {
        q: "What is the MEDIAN of your rolls?",
        a: median,
        explain: `Sorted: [${sorted.join(",")}]. Median = ${sorted.length % 2 === 0 ? `(${sorted[mid - 1]}+${sorted[mid]})/2` : `middle value at index ${mid}`} = ${median}`,
      },
      {
        q: "What is the MODE of your rolls?",
        a: mode,
        explain: `${mode} appeared most frequently (${freq[mode]} times)`,
      },
      {
        q: "What is the VARIANCE? (1 decimal)",
        a: parseFloat(variance.toFixed(1)),
        explain: `Var = Σ(x-μ)²/n, μ=${mean.toFixed(1)}, = ${variance.toFixed(2)}`,
      },
    ];
    const q = qs[Math.floor(Math.random() * qs.length)];
    setQuestion({ ...q, vals: [...vals] });
    setAnswer("");
    setAnsResult(null);
  };

  const checkAnswer = () => {
    if (!question) return;
    const correct = Math.abs(parseFloat(answer) - question.a) < 0.2;
    if (correct) setPts((p) => p + 20);
    setAnsResult(correct ? "correct" : "wrong");
    setInterrupt({
      correct,
      prediction: { label: answer },
      dice: null,
      profText: correct
        ? `Excellent! ${question.explain}`
        : `Not quite. ${question.explain}`,
      mathBreakdown: [
        `Data: [${question.vals.join(", ")}]`,
        `${question.q}`,
        `Answer: ${question.a}`,
      ],
      formula: `Mean=Σx/n  |  Median=middle(sorted)  |  Var=Σ(x-μ)²/n`,
    });
  };

  const stats =
    rolls.length >= 3
      ? {
          mean: (rolls.reduce((a, b) => a + b, 0) / rolls.length).toFixed(2),
          median: (() => {
            const s = [...rolls].sort((a, b) => a - b);
            const m = Math.floor(s.length / 2);
            return s.length % 2 === 0
              ? ((s[m - 1] + s[m]) / 2).toFixed(1)
              : s[m];
          })(),
          stddev: Math.sqrt(
            rolls.reduce(
              (a, v) =>
                a + (v - rolls.reduce((x, y) => x + y, 0) / rolls.length) ** 2,
              0,
            ) / rolls.length,
          ).toFixed(2),
          count: rolls.length,
        }
      : null;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#0f172a",
        padding: "1.5rem",
        fontFamily: "system-ui,sans-serif",
      }}
    >
      <ProfessorModal
        interrupt={interrupt}
        onDismiss={() => setInterrupt(null)}
      />
      <div style={{ maxWidth: 560, margin: "0 auto" }}>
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
          <h2 style={{ margin: 0, color: "#f8fafc", fontSize: 18, flex: 1 }}>
            Statistics Practice
          </h2>
          <div
            style={{
              background: "#1e293b",
              borderRadius: 8,
              padding: "5px 12px",
            }}
          >
            <span style={{ color: "#fbbf24", fontWeight: 700 }}>{pts} XP</span>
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
          <p style={{ color: "#94a3b8", fontSize: 12, margin: "0 0 10px" }}>
            Roll dice to build your dataset. Every 5 rolls, Professor Nova asks
            a statistics question!
          </p>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              marginBottom: 10,
            }}
          >
            <DiceFace value={d} size={48} />
            <div>
              <p style={{ margin: 0, color: "#64748b", fontSize: 11 }}>
                Rolls: {rolls.length}
              </p>
              {rolls.length > 0 && (
                <p
                  style={{
                    margin: 0,
                    color: "#e2e8f0",
                    fontSize: 11,
                    fontFamily: "monospace",
                  }}
                >
                  [{rolls.slice(-12).join(",")}]
                </p>
              )}
            </div>
          </div>
          <button
            onClick={doRoll}
            style={{
              background: "#10b981",
              color: "#fff",
              border: "none",
              borderRadius: 8,
              padding: "9px 18px",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Roll & Record
          </button>
        </div>
        {stats && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 8,
              marginBottom: 12,
            }}
          >
            {[
              ["Mean", stats.mean, "#06b6d4"],
              ["Median", stats.median, "#8b5cf6"],
              ["Std Dev", stats.stddev, "#f59e0b"],
              ["Count", stats.count, "#10b981"],
            ].map(([k, v, c]) => (
              <div
                key={k}
                style={{
                  background: "#1e293b",
                  borderRadius: 10,
                  padding: "10px 12px",
                  border: "1px solid #334155",
                }}
              >
                <p style={{ margin: 0, color: "#64748b", fontSize: 11 }}>{k}</p>
                <p
                  style={{
                    margin: 0,
                    color: c,
                    fontSize: 22,
                    fontWeight: 700,
                    lineHeight: 1.2,
                  }}
                >
                  {v}
                </p>
              </div>
            ))}
          </div>
        )}
        {rolls.length >= 5 && (
          <div
            style={{
              background: "#1e293b",
              borderRadius: 12,
              padding: "12px",
              border: "1px solid #334155",
              marginBottom: 12,
            }}
          >
            <p
              style={{
                margin: "0 0 7px",
                color: "#64748b",
                fontSize: 10,
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: 1,
              }}
            >
              Your Roll Distribution vs Theoretical (dashed)
            </p>
            <div
              style={{
                display: "flex",
                alignItems: "flex-end",
                gap: 4,
                height: 48,
              }}
            >
              {[1, 2, 3, 4, 5, 6].map((v) => {
                const cnt = rolls.filter((r) => r === v).length;
                const max = Math.max(
                  1,
                  ...[1, 2, 3, 4, 5, 6].map(
                    (x) => rolls.filter((r) => r === x).length,
                  ),
                );
                return (
                  <div
                    key={v}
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
                        background: "#10b981",
                        borderRadius: "2px 2px 0 0",
                        height: `${Math.round((cnt / max) * 40)}px`,
                      }}
                    />
                    <p style={{ margin: 0, color: "#64748b", fontSize: 9 }}>
                      {v}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {question && !ansResult && (
          <div
            style={{
              background: "#1e293b",
              borderRadius: 12,
              padding: "14px",
              border: "1.5px solid #f59e0b",
            }}
          >
            <p
              style={{
                margin: "0 0 3px",
                color: "#f59e0b",
                fontSize: 11,
                fontWeight: 600,
              }}
            >
              🎓 PROFESSOR NOVA'S QUESTION
            </p>
            <p
              style={{
                margin: "0 0 8px",
                color: "#e2e8f0",
                fontSize: 14,
                fontWeight: 500,
              }}
            >
              {question.q}
            </p>
            <p style={{ margin: "0 0 8px", color: "#64748b", fontSize: 11 }}>
              Data: [{question.vals.join(", ")}]
            </p>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && checkAnswer()}
                placeholder="Your answer..."
                style={{
                  flex: 1,
                  background: "#0f172a",
                  color: "#f8fafc",
                  border: "1.5px solid #334155",
                  borderRadius: 8,
                  padding: "9px 12px",
                  fontSize: 13,
                }}
              />
              <button
                onClick={checkAnswer}
                disabled={!answer}
                style={{
                  background: answer ? "#f59e0b" : "#1e293b",
                  color: answer ? "#000" : "#475569",
                  border: "none",
                  borderRadius: 8,
                  padding: "9px 16px",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: answer ? "pointer" : "default",
                }}
              >
                Check
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
