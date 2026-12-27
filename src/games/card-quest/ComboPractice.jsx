// Practice: permutations and combinations.
import { useState, useEffect, useCallback } from "react";
import { ProfessorModal } from './ProfessorModal.jsx'
import { buildDeck, C, factorial, P, shuffle } from './deck.js'
import { TOPICS } from './lessons/topics.jsx'
import { PlayingCard } from './pieces.jsx'

export function ComboPractice({ topicId, onBack, onScore }) {
  const topic = TOPICS.find((t) => t.id === topicId);
  const [cards, setCards] = useState([]);
  const [selected, setSelected] = useState([]);
  const [result, setResult] = useState(null);
  const [pts, setPts] = useState(0);
  const [interrupt, setInterrupt] = useState(null);
  const draw = useCallback(() => {
    setCards(shuffle(buildDeck()).slice(0, 5));
    setSelected([]);
    setResult(null);
    setInterrupt(null);
  }, []);
  useEffect(() => draw(), [draw]);
  const check = () => {
    const r = selected.length;
    if (r < 2) return;
    const combos = C(5, r),
      perms = P(5, r);
    setPts((p) => p + 15);
    setResult({ combos, perms, r });
    setInterrupt({
      correct: true,
      prediction: { label: `${r} cards selected` },
      dice: [r, 5],
      profText: `With ${r} cards selected from 5: C(5,${r})=${combos} combinations vs P(5,${r})=${perms} permutations. The ratio is r! = ${r}! = ${factorial(r)}. That's how many orderings each combination generates!`,
      mathBreakdown: [
        `C(5,${r}) = 5!/(${r}!×${5 - r}!) = ${factorial(5)}/(${factorial(r)}×${factorial(5 - r)}) = ${combos}`,
        `P(5,${r}) = 5!/${5 - r}! = ${factorial(5)}/${factorial(5 - r)} = ${perms}`,
        `Ratio: ${perms}/${combos} = ${r}! = ${factorial(r)}`,
      ],
      formula: `C(n,r) = n!/(r!(n-r)!)   P(n,r) = n!/(n-r)!`,
    });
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
            marginBottom: 16,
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
            {topic.name} Practice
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
            padding: "16px",
            border: "1px solid #334155",
            marginBottom: 12,
          }}
        >
          <p style={{ color: "#94a3b8", fontSize: 12, margin: "0 0 12px" }}>
            Select 2–5 cards. Professor Nova will calculate and explain
            combinations vs permutations for your selection.
          </p>
          <div
            style={{
              display: "flex",
              gap: 8,
              flexWrap: "wrap",
              marginBottom: 12,
            }}
          >
            {cards.map((c, i) => (
              <PlayingCard
                key={i}
                value={c.value}
                suit={c.suit}
                selected={selected.includes(i)}
                onClick={() =>
                  setSelected((s) =>
                    s.includes(i) ? s.filter((x) => x !== i) : [...s, i],
                  )
                }
              />
            ))}
          </div>
          {selected.length >= 2 && (
            <p style={{ color: "#94a3b8", fontSize: 12, margin: "0 0 10px" }}>
              Selected {selected.length} of 5 cards
            </p>
          )}
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={check}
              disabled={selected.length < 2 || !!result}
              style={{
                background:
                  selected.length >= 2 && !result ? "#6366f1" : "#1e293b",
                color: selected.length >= 2 && !result ? "#fff" : "#475569",
                border: "none",
                borderRadius: 8,
                padding: "9px 16px",
                fontSize: 13,
                fontWeight: 600,
                cursor: selected.length >= 2 && !result ? "pointer" : "default",
              }}
            >
              Calculate C & P →
            </button>
            <button
              onClick={draw}
              style={{
                background: "transparent",
                color: "#94a3b8",
                border: "1.5px solid #334155",
                borderRadius: 8,
                padding: "9px 16px",
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              New Hand
            </button>
          </div>
        </div>
        {result && (
          <div
            style={{
              background: "#1e293b",
              borderRadius: 12,
              padding: "14px",
              border: "1px solid #334155",
              marginBottom: 12,
            }}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 10,
              }}
            >
              <div
                style={{
                  background: "#0f172a",
                  borderRadius: 8,
                  padding: "10px 12px",
                }}
              >
                <p style={{ margin: 0, color: "#64748b", fontSize: 11 }}>
                  Combinations C(5,{result.r})
                </p>
                <p
                  style={{
                    margin: 0,
                    color: "#f59e0b",
                    fontSize: 24,
                    fontWeight: 700,
                  }}
                >
                  {result.combos}
                </p>
                <p style={{ margin: 0, color: "#475569", fontSize: 10 }}>
                  order doesn't matter
                </p>
              </div>
              <div
                style={{
                  background: "#0f172a",
                  borderRadius: 8,
                  padding: "10px 12px",
                }}
              >
                <p style={{ margin: 0, color: "#64748b", fontSize: 11 }}>
                  Permutations P(5,{result.r})
                </p>
                <p
                  style={{
                    margin: 0,
                    color: "#ec4899",
                    fontSize: 24,
                    fontWeight: 700,
                  }}
                >
                  {result.perms}
                </p>
                <p style={{ margin: 0, color: "#475569", fontSize: 10 }}>
                  order matters
                </p>
              </div>
            </div>
            <p
              style={{
                margin: "10px 0 0",
                color: "#64748b",
                fontSize: 11,
                textAlign: "center",
              }}
            >
              Ratio: {result.perms}/{result.combos} = {result.r}! ={" "}
              {factorial(result.r)}
            </p>
          </div>
        )}
        <div
          style={{
            background: "#1e293b",
            borderRadius: 12,
            padding: "14px",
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
            Pascal's Triangle — C(n,r)
          </p>
          {[0, 1, 2, 3, 4, 5].map((n) => (
            <div
              key={n}
              style={{
                display: "flex",
                justifyContent: "center",
                gap: 5,
                marginBottom: 3,
              }}
            >
              {Array.from({ length: n + 1 }, (_, r) => (
                <div
                  key={r}
                  style={{
                    width: 26,
                    height: 20,
                    borderRadius: 4,
                    background:
                      n === 5 && r === selected.length ? "#312e81" : "#0f172a",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 10,
                    color:
                      n === 5 && r === selected.length ? "#a5b4fc" : "#64748b",
                    border: `1px solid ${n === 5 && r === selected.length ? "#6366f1" : "#1e293b"}`,
                    fontWeight: n === 5 ? "600" : "400",
                  }}
                >
                  {C(n, r)}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
