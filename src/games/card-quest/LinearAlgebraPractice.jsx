// Practice: vectors and matrices.
import { useState, useEffect } from "react";
import { ProfessorModal } from './ProfessorModal.jsx'

export function LinearAlgebraPractice({ onBack, onScore }) {
  const [mode, setMode] = useState("add");
  const [vecA, setVecA] = useState([2, 3]);
  const [vecB, setVecB] = useState([1, -1]);
  const [mat, setMat] = useState([
    [2, 0],
    [0, 3],
  ]);
  const [ans, setAns] = useState(["", ""]);
  const [dotAns, setDotAns] = useState("");
  const [result, setResult] = useState(null);
  const [pts, setPts] = useState(0);
  const [interrupt, setInterrupt] = useState(null);
  useEffect(() => {
    setAns(["", ""]);
    setDotAns("");
    setResult(null);
    setInterrupt(null);
  }, [mode]);
  const newProb = () => {
    setVecA([
      Math.floor(Math.random() * 5) + 1,
      Math.floor(Math.random() * 5) + 1,
    ]);
    setVecB([
      Math.floor(Math.random() * 5) - 2,
      Math.floor(Math.random() * 5) - 2,
    ]);
    setMat([
      [Math.floor(Math.random() * 3) + 1, Math.floor(Math.random() * 2)],
      [Math.floor(Math.random() * 2), Math.floor(Math.random() * 3) + 1],
    ]);
    setAns(["", ""]);
    setDotAns("");
    setResult(null);
    setInterrupt(null);
  };
  const check = () => {
    let correct,
      correctAns = [],
      breakdown = [],
      formula = "",
      explanation = "";
    if (mode === "add") {
      correctAns = [vecA[0] + vecB[0], vecA[1] + vecB[1]];
      correct =
        parseInt(ans[0]) === correctAns[0] &&
        parseInt(ans[1]) === correctAns[1];
      breakdown = [
        `[${vecA[0]},${vecA[1]}] + [${vecB[0]},${vecB[1]}]`,
        `= [${vecA[0]}+${vecB[0]}, ${vecA[1]}+${vecB[1]}]`,
        `= [${correctAns[0]}, ${correctAns[1]}]`,
      ];
      formula = "[a,b]+[c,d]=[a+c,b+d]";
      explanation = correct
        ? "Vector addition: add component by component. Simple but foundational to all of linear algebra!"
        : "Vector addition just means adding matching components: first+first, second+second. No cross-multiplication!";
    } else if (mode === "matrix") {
      correctAns = [
        mat[0][0] * vecA[0] + mat[0][1] * vecA[1],
        mat[1][0] * vecA[0] + mat[1][1] * vecA[1],
      ];
      correct =
        parseInt(ans[0]) === correctAns[0] &&
        parseInt(ans[1]) === correctAns[1];
      breakdown = [
        `Row 1: ${mat[0][0]}×${vecA[0]} + ${mat[0][1]}×${vecA[1]} = ${mat[0][0] * vecA[0] + mat[0][1] * vecA[1]}`,
        `Row 2: ${mat[1][0]}×${vecA[0]} + ${mat[1][1]}×${vecA[1]} = ${mat[1][0] * vecA[0] + mat[1][1] * vecA[1]}`,
        `Result vector: [${correctAns[0]}, ${correctAns[1]}]`,
      ];
      formula = "Each row of matrix · vector = one component of result";
      explanation = correct
        ? "Matrix-vector multiplication: each row of the matrix takes a dot product with the vector. This is how transformations work in graphics and ML!"
        : "For matrix-vector multiplication: take each ROW of the matrix, multiply term by term with the vector, and sum up.";
    } else {
      const dot = vecA[0] * vecB[0] + vecA[1] * vecB[1];
      correct = parseInt(dotAns) === dot;
      correctAns = [dot];
      breakdown = [
        `[${vecA[0]},${vecA[1]}] · [${vecB[0]},${vecB[1]}]`,
        `= ${vecA[0]}×${vecB[0]} + ${vecA[1]}×${vecB[1]}`,
        `= ${vecA[0] * vecB[0]} + ${vecA[1] * vecB[1]} = ${dot}`,
      ];
      formula = "[a,b]·[c,d] = ac+bd  (scalar result!)";
      explanation = correct
        ? `Dot product = ${dot}. This scalar measures how much the two vectors point in the same direction. If it were 0, they'd be perpendicular!`
        : `Dot product: multiply matching pairs and ADD them all together. The result is a single number (scalar), not a vector!`;
    }
    if (correct) setPts((p) => p + 15);
    setResult(correct ? "correct" : "wrong");
    setInterrupt({
      correct,
      prediction: { label: mode === "dot" ? dotAns : ans.join(",") },
      dice: null,
      profText: explanation,
      mathBreakdown: breakdown,
      formula,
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
            Linear Algebra Practice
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
        <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
          {[
            ["add", "Vector Addition"],
            ["matrix", "Matrix × Vector"],
            ["dot", "Dot Product"],
          ].map(([m, l]) => (
            <button
              key={m}
              onClick={() => {
                setMode(m);
                setResult(null);
                setAns(["", ""]);
                setDotAns("");
              }}
              style={{
                flex: 1,
                padding: "8px 4px",
                borderRadius: 8,
                border: `1.5px solid ${mode === m ? "#f97316" : "#334155"}`,
                background: mode === m ? "#1c1002" : "#1e293b",
                color: mode === m ? "#fb923c" : "#64748b",
                fontSize: 11,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {l}
            </button>
          ))}
        </div>
        <div
          style={{
            background: "#1e293b",
            borderRadius: 14,
            padding: "16px",
            border: "1px solid #334155",
            marginBottom: 10,
          }}
        >
          {mode === "add" && (
            <>
              <p style={{ color: "#94a3b8", fontSize: 12, margin: "0 0 12px" }}>
                Add the two vectors — component by component:
              </p>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  flexWrap: "wrap",
                }}
              >
                <div
                  style={{
                    background: "#0f172a",
                    borderRadius: 8,
                    padding: "9px 12px",
                  }}
                >
                  <p
                    style={{
                      margin: 0,
                      color: "#a5b4fc",
                      fontFamily: "monospace",
                      fontSize: 13,
                    }}
                  >
                    [{vecA[0]}, {vecA[1]}]
                  </p>
                </div>
                <span style={{ color: "#64748b", fontSize: 18 }}>+</span>
                <div
                  style={{
                    background: "#0f172a",
                    borderRadius: 8,
                    padding: "9px 12px",
                  }}
                >
                  <p
                    style={{
                      margin: 0,
                      color: "#f9a8d4",
                      fontFamily: "monospace",
                      fontSize: 13,
                    }}
                  >
                    [{vecB[0]}, {vecB[1]}]
                  </p>
                </div>
                <span style={{ color: "#64748b", fontSize: 18 }}>=</span>
                <input
                  value={ans[0]}
                  onChange={(e) => setAns([e.target.value, ans[1]])}
                  placeholder="?"
                  style={{
                    width: 46,
                    background: "#0f172a",
                    color: "#f8fafc",
                    border: "1.5px solid #334155",
                    borderRadius: 8,
                    padding: "8px",
                    fontSize: 14,
                    textAlign: "center",
                  }}
                />
                <input
                  value={ans[1]}
                  onChange={(e) => setAns([ans[0], e.target.value])}
                  placeholder="?"
                  style={{
                    width: 46,
                    background: "#0f172a",
                    color: "#f8fafc",
                    border: "1.5px solid #334155",
                    borderRadius: 8,
                    padding: "8px",
                    fontSize: 14,
                    textAlign: "center",
                  }}
                />
              </div>
            </>
          )}
          {mode === "matrix" && (
            <>
              <p style={{ color: "#94a3b8", fontSize: 12, margin: "0 0 12px" }}>
                Multiply the 2×2 matrix by the vector:
              </p>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  flexWrap: "wrap",
                }}
              >
                <div
                  style={{
                    background: "#0f172a",
                    borderRadius: 8,
                    padding: "9px 12px",
                  }}
                >
                  <p
                    style={{
                      margin: 0,
                      color: "#fb923c",
                      fontFamily: "monospace",
                      fontSize: 12,
                    }}
                  >
                    [{mat[0][0]} {mat[0][1]}]
                  </p>
                  <p
                    style={{
                      margin: 0,
                      color: "#fb923c",
                      fontFamily: "monospace",
                      fontSize: 12,
                    }}
                  >
                    [{mat[1][0]} {mat[1][1]}]
                  </p>
                </div>
                <span style={{ color: "#64748b", fontSize: 18 }}>×</span>
                <div
                  style={{
                    background: "#0f172a",
                    borderRadius: 8,
                    padding: "9px 12px",
                  }}
                >
                  <p
                    style={{
                      margin: 0,
                      color: "#a5b4fc",
                      fontFamily: "monospace",
                      fontSize: 13,
                    }}
                  >
                    [{vecA[0]},{vecA[1]}]
                  </p>
                </div>
                <span style={{ color: "#64748b", fontSize: 18 }}>=</span>
                <input
                  value={ans[0]}
                  onChange={(e) => setAns([e.target.value, ans[1]])}
                  placeholder="?"
                  style={{
                    width: 46,
                    background: "#0f172a",
                    color: "#f8fafc",
                    border: "1.5px solid #334155",
                    borderRadius: 8,
                    padding: "8px",
                    fontSize: 14,
                    textAlign: "center",
                  }}
                />
                <input
                  value={ans[1]}
                  onChange={(e) => setAns([ans[0], e.target.value])}
                  placeholder="?"
                  style={{
                    width: 46,
                    background: "#0f172a",
                    color: "#f8fafc",
                    border: "1.5px solid #334155",
                    borderRadius: 8,
                    padding: "8px",
                    fontSize: 14,
                    textAlign: "center",
                  }}
                />
              </div>
            </>
          )}
          {mode === "dot" && (
            <>
              <p style={{ color: "#94a3b8", fontSize: 12, margin: "0 0 12px" }}>
                Compute the dot product (multiply pairs, sum everything):
              </p>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  flexWrap: "wrap",
                }}
              >
                <div
                  style={{
                    background: "#0f172a",
                    borderRadius: 8,
                    padding: "9px 12px",
                  }}
                >
                  <p
                    style={{
                      margin: 0,
                      color: "#a5b4fc",
                      fontFamily: "monospace",
                      fontSize: 13,
                    }}
                  >
                    [{vecA[0]}, {vecA[1]}]
                  </p>
                </div>
                <span style={{ color: "#64748b", fontSize: 18 }}>·</span>
                <div
                  style={{
                    background: "#0f172a",
                    borderRadius: 8,
                    padding: "9px 12px",
                  }}
                >
                  <p
                    style={{
                      margin: 0,
                      color: "#f9a8d4",
                      fontFamily: "monospace",
                      fontSize: 13,
                    }}
                  >
                    [{vecB[0]}, {vecB[1]}]
                  </p>
                </div>
                <span style={{ color: "#64748b", fontSize: 18 }}>=</span>
                <input
                  value={dotAns}
                  onChange={(e) => setDotAns(e.target.value)}
                  placeholder="?"
                  style={{
                    width: 56,
                    background: "#0f172a",
                    color: "#f8fafc",
                    border: "1.5px solid #334155",
                    borderRadius: 8,
                    padding: "8px",
                    fontSize: 16,
                    textAlign: "center",
                  }}
                />
              </div>
            </>
          )}
          <svg
            width="130"
            height="120"
            style={{
              marginTop: 12,
              background: "#0f172a",
              borderRadius: 8,
              display: "block",
            }}
            viewBox="-1 -5 9 9"
          >
            <defs>
              <marker
                id="va2"
                markerWidth="5"
                markerHeight="5"
                refX="2.5"
                refY="2.5"
                orient="auto"
              >
                <path d="M0,0 L5,2.5 L0,5 Z" fill="#a5b4fc" />
              </marker>
              <marker
                id="vb2"
                markerWidth="5"
                markerHeight="5"
                refX="2.5"
                refY="2.5"
                orient="auto"
              >
                <path d="M0,0 L5,2.5 L0,5 Z" fill="#f9a8d4" />
              </marker>
              <marker
                id="vr2"
                markerWidth="5"
                markerHeight="5"
                refX="2.5"
                refY="2.5"
                orient="auto"
              >
                <path d="M0,0 L5,2.5 L0,5 Z" fill="#4ade80" />
              </marker>
            </defs>
            {[-1, 0, 1, 2, 3, 4, 5, 6, 7].map((x) => (
              <line
                key={x}
                x1={x}
                y1={-5}
                x2={x}
                y2={4}
                stroke="#1e293b"
                strokeWidth="0.15"
              />
            ))}
            {[-5, -4, -3, -2, -1, 0, 1, 2, 3, 4].map((y) => (
              <line
                key={y}
                x1={-1}
                y1={y}
                x2={8}
                y2={y}
                stroke="#1e293b"
                strokeWidth="0.15"
              />
            ))}
            <line
              x1={-1}
              y1={0}
              x2={8}
              y2={0}
              stroke="#334155"
              strokeWidth="0.2"
            />
            <line
              x1={0}
              y1={-5}
              x2={0}
              y2={4}
              stroke="#334155"
              strokeWidth="0.2"
            />
            {vecA[0] !== 0 && (
              <line
                x1={0.05}
                y1={-0.05}
                x2={Math.max(0.2, vecA[0] - 0.35)}
                y2={Math.min(3.5, -vecA[1] + 0.18)}
                stroke="#a5b4fc"
                strokeWidth="0.3"
                markerEnd="url(#va2)"
              />
            )}
            {mode === "add" && (
              <line
                x1={vecA[0] + 0.05}
                y1={-vecA[1] - 0.05}
                x2={vecA[0] + vecB[0] - 0.35}
                y2={-vecA[1] - vecB[1] + 0.18}
                stroke="#f9a8d4"
                strokeWidth="0.3"
                markerEnd="url(#vb2)"
              />
            )}
            {result === "correct" && mode === "add" && (
              <line
                x1={0.05}
                y1={-0.05}
                x2={vecA[0] + vecB[0] - 0.35}
                y2={-(vecA[1] + vecB[1]) + 0.18}
                stroke="#4ade80"
                strokeWidth="0.25"
                strokeDasharray="0.4"
                markerEnd="url(#vr2)"
              />
            )}
          </svg>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            onClick={check}
            disabled={
              !!result || (mode === "dot" ? !dotAns : !ans[0] || !ans[1])
            }
            style={{
              flex: 1,
              background:
                result || (mode === "dot" ? !dotAns : !ans[0] || !ans[1])
                  ? "#1e293b"
                  : "#f97316",
              color:
                result || (mode === "dot" ? !dotAns : !ans[0] || !ans[1])
                  ? "#475569"
                  : "#fff",
              border: "none",
              borderRadius: 8,
              padding: "11px",
              fontSize: 14,
              fontWeight: 600,
              cursor: result ? "default" : "pointer",
            }}
          >
            Check Answer
          </button>
          <button
            onClick={newProb}
            style={{
              background: "transparent",
              color: "#94a3b8",
              border: "1.5px solid #334155",
              borderRadius: 8,
              padding: "11px 14px",
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            New Problem
          </button>
        </div>
      </div>
    </div>
  );
}
