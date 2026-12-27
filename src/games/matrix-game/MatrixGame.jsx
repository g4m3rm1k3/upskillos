import { useState, useEffect, useRef } from "react";
import { LESSONS } from './lessons/lessons.jsx'
import { CH, CW, fmt } from './maths.js'
import { EqBox } from './pieces.jsx'

// ─── Phase manager ────────────────────────────────────────────────────────
// phases: watch → explore → prove (no overlay ever covers canvas after solve)

export default function MatrixGame({ onBack }) {
  const [screen, setScreen] = useState("map");
  const [lessonIdx, setLessonIdx] = useState(0);
  const [phase, setPhase] = useState("watch"); // watch | explore | prove
  const [unlocked, setUnlocked] = useState(0);
  const [completed, setCompleted] = useState(new Set());
  const [controls, setControls] = useState({});
  const [animT, setAnimT] = useState(0);
  const [animPlaying, setAnimPlaying] = useState(false);
  const [solved, setSolved] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const animStartRef = useRef(null);

  const lesson = LESSONS[lessonIdx];

  // Init controls on phase/lesson change
  useEffect(() => {
    if (!lesson) return;
    const ctrlDef =
      phase === "explore"
        ? lesson.exploreControls
        : phase === "prove"
          ? lesson.proveControls
          : [];
    const init = {};
    (ctrlDef || []).forEach((c) => {
      init[c.key] = c.init;
    });
    setControls(init);
    setSolved(false);
    setShowExplanation(false);
    if (phase === "watch") {
      setAnimT(0);
      setAnimPlaying(true);
      animStartRef.current = null;
    }
  }, [phase, lessonIdx]);

  // Animation loop
  useEffect(() => {
    if (!animPlaying) return;
    const tick = (ts) => {
      if (!animStartRef.current) animStartRef.current = ts;
      const t = Math.min(
        (ts - animStartRef.current) / (lesson.watchDuration || 4000),
        1,
      );
      setAnimT(t);
      if (t < 1) animRef.current = requestAnimationFrame(tick);
      else setAnimPlaying(false);
    };
    animRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animRef.current);
  }, [animPlaying]);

  // Draw canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !lesson) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, CW, CH);
    ctx.fillStyle = "#04080f";
    ctx.fillRect(0, 0, CW, CH);
    if (phase === "watch") lesson.watch(ctx, animT);
    else if (phase === "explore") lesson.explore(ctx, controls);
    else if (phase === "prove") {
      const isSolved = lesson.proveCheck(controls);
      lesson.prove(ctx, controls, isSolved);
    }
  }, [phase, animT, controls, lesson]);

  // Check solve
  useEffect(() => {
    if (phase !== "prove") return;
    const ok = lesson.proveCheck(controls);
    if (ok && !solved) {
      setSolved(true);
      // Don't show overlay — just show explanation panel below
      setShowExplanation(true);
    }
  }, [controls, phase, lesson, solved]);

  function goNext() {
    if (phase === "watch") {
      setPhase("explore");
      return;
    }
    if (phase === "explore") {
      setPhase("prove");
      return;
    }
    // Prove → next lesson
    setCompleted((s) => new Set([...s, lessonIdx]));
    setUnlocked((u) => Math.max(u, lessonIdx + 1));
    if (lessonIdx + 1 >= LESSONS.length) {
      setScreen("map");
      return;
    }
    setLessonIdx(lessonIdx + 1);
    setPhase("watch");
  }

  function goLesson(idx) {
    setLessonIdx(idx);
    setPhase("watch");
    setScreen("lesson");
  }

  // Equation to display
  const eqParts = (() => {
    if (!lesson) return [];
    try {
      if (phase === "explore") return lesson.exploreEquation(controls);
      if (phase === "prove") return lesson.proveEquation(controls, solved);
    } catch {}
    return [];
  })();

  const phaseNames = ["WATCH", "EXPLORE", "PROVE IT"];
  const phaseColors = ["#4ac8ff", "#f0b43c", "#4aff9a"];
  const phaseIdx2 = phase === "watch" ? 0 : phase === "explore" ? 1 : 2;

  // ── MAP ────────────────────────────────────────────────────────────────
  if (screen === "map") {
    const worlds = [];
    LESSONS.forEach((l, i) => {
      let w = worlds.find((x) => x.name === l.world);
      if (!w) {
        w = { name: l.world, color: l.worldColor, items: [] };
        worlds.push(w);
      }
      w.items.push({ l, i });
    });
    return (
      <div
        style={{
          background: "rgba(4,8,15,0.92)",
          minHeight: "100vh",
          padding: "28px 20px",
          fontFamily: "'Courier New',monospace",
          color: "#c8daf0",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "20px",
        }}
      >
        {onBack && (
          <button
            onClick={onBack}
            style={{
              alignSelf: 'flex-start',
              background: 'none',
              border: 'none',
              color: '#2a5a8a',
              cursor: 'pointer',
              fontSize: '11px',
              fontFamily: "'Courier New',monospace",
              letterSpacing: '2px',
              padding: '0 0 4px 0',
            }}
          >
            ← GAMES
          </button>
        )}
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              fontSize: "30px",
              letterSpacing: "8px",
              color: "#4ac8ff",
              fontWeight: "bold",
              textShadow: "0 0 30px #4ac8ff33",
            }}
          >
            MATRIX
          </div>
          <div
            style={{
              fontSize: "10px",
              color: "#2a4a6a",
              letterSpacing: "4px",
              marginTop: "6px",
            }}
          >
            LINEAR ALGEBRA · ZERO TO MASTERY
          </div>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "12px",
            width: "100%",
            maxWidth: "520px",
          }}
        >
          {worlds.map((w, wi) => (
            <div
              key={wi}
              style={{
                border: `1px solid ${w.color}33`,
                borderRadius: "8px",
                background: "rgba(6,14,30,0.7)",
              }}
            >
              <div
                style={{
                  padding: "9px 15px",
                  borderBottom: `1px solid ${w.color}22`,
                  fontSize: "9px",
                  color: w.color,
                  letterSpacing: "3px",
                }}
              >
                {w.name}
              </div>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "8px",
                  padding: "12px 15px",
                }}
              >
                {w.items.map(({ l, i }) => {
                  const isLocked = i > unlocked;
                  const isDone = completed.has(i);
                  const isCurrent = i === unlocked && !isDone;
                  return (
                    <button
                      key={i}
                      onClick={() => !isLocked && goLesson(i)}
                      disabled={isLocked}
                      style={{
                        padding: "8px 14px",
                        borderRadius: "5px",
                        fontFamily: "'Courier New',monospace",
                        fontSize: "11px",
                        cursor: isLocked ? "default" : "pointer",
                        background: isDone
                          ? `${w.color}18`
                          : isCurrent
                            ? "rgba(14,28,60,0.9)"
                            : "rgba(6,12,28,0.6)",
                        border: `1px solid ${isDone ? w.color : isCurrent ? w.color + "77" : w.color + "22"}`,
                        color: isDone
                          ? w.color
                          : isCurrent
                            ? "#c8daf0"
                            : "#2a4a6a",
                      }}
                    >
                      {isDone ? "✓ " : isCurrent ? "▶ " : ""}
                      {l.title}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <button
          onClick={() => goLesson(Math.min(unlocked, LESSONS.length - 1))}
          style={{
            padding: "12px 36px",
            background: "transparent",
            border: "1px solid #4ac8ff88",
            color: "#4ac8ff",
            fontSize: "12px",
            borderRadius: "6px",
            cursor: "pointer",
            letterSpacing: "3px",
            fontFamily: "'Courier New',monospace",
          }}
        >
          {unlocked === 0 && completed.size === 0 ? "BEGIN" : "CONTINUE"}
        </button>
      </div>
    );
  }

  // ── LESSON ─────────────────────────────────────────────────────────────
  const currentControls =
    phase === "explore"
      ? lesson.exploreControls
      : phase === "prove"
        ? lesson.proveControls
        : [];

  return (
    <div
      style={{
        background: "rgba(4,8,15,0.92)",
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        fontFamily: "'Courier New',monospace",
        color: "#c8daf0",
      }}
    >
      {/* Topbar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "10px",
          padding: "7px 14px",
          borderBottom: "1px solid rgba(30,70,140,0.4)",
          background: "rgba(3,7,18,0.97)",
          flexShrink: 0,
        }}
      >
        {onBack && (
          <>
            <button
              onClick={onBack}
              style={{
                background: "none",
                border: "none",
                color: "#2a5a8a",
                cursor: "pointer",
                fontSize: "11px",
                fontFamily: "'Courier New',monospace",
                letterSpacing: "2px",
              }}
            >
              ← GAMES
            </button>
            <div style={{ width: "1px", height: "14px", background: "rgba(30,70,140,0.4)" }} />
          </>
        )}
        <button
          onClick={() => setScreen("map")}
          style={{
            background: "none",
            border: "none",
            color: "#2a5a8a",
            cursor: "pointer",
            fontSize: "11px",
          }}
        >
          ← MAP
        </button>
        <div
          style={{
            width: "1px",
            height: "14px",
            background: "rgba(30,70,140,0.4)",
          }}
        />
        <span
          style={{
            fontSize: "9px",
            color: lesson.worldColor,
            letterSpacing: "2px",
          }}
        >
          {lesson.world}
        </span>
        <span style={{ color: "#1a3a5a" }}>·</span>
        <span style={{ fontSize: "11px" }}>{lesson.title}</span>
        <div style={{ flex: 1 }} />
        <div style={{ display: "flex", gap: "3px" }}>
          {["watch", "explore", "prove"].map((p, i) => (
            <div
              key={p}
              style={{
                padding: "3px 9px",
                borderRadius: "3px",
                fontSize: "9px",
                letterSpacing: "1px",
                background: p === phase ? `${phaseColors[i]}22` : "transparent",
                border: `1px solid ${p === phase ? phaseColors[i] + "77" : i < phaseIdx2 ? phaseColors[i] + "33" : "rgba(30,70,140,0.25)"}`,
                color:
                  p === phase
                    ? phaseColors[i]
                    : i < phaseIdx2
                      ? phaseColors[i] + "66"
                      : "#1a3a5a",
              }}
            >
              {phaseNames[i]}
            </div>
          ))}
        </div>
      </div>

      {/* Body */}
      <div style={{ display: "flex", flex: 1 }}>
        {/* Canvas */}
        <div style={{ flexShrink: 0, position: "relative" }}>
          <canvas
            ref={canvasRef}
            width={CW}
            height={CH}
            style={{ display: "block" }}
          />
          {/* Replay button for watch */}
          {phase === "watch" && !animPlaying && (
            <button
              onClick={() => {
                setAnimT(0);
                setAnimPlaying(true);
                animStartRef.current = null;
              }}
              style={{
                position: "absolute",
                bottom: 12,
                right: 12,
                padding: "5px 12px",
                background: "rgba(3,7,18,0.9)",
                border: "1px solid #4ac8ff44",
                color: "#4ac8ff",
                fontSize: "10px",
                borderRadius: "4px",
                cursor: "pointer",
                letterSpacing: "2px",
                fontFamily: "'Courier New',monospace",
              }}
            >
              ↺ REPLAY
            </button>
          )}
        </div>

        {/* Right panel */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            borderLeft: "1px solid rgba(30,70,140,0.3)",
            background: "rgba(4,10,22,0.8)",
            minWidth: 0,
          }}
        >
          {/* Phase description */}
          <div
            style={{
              padding: "14px 16px",
              borderBottom: "1px solid rgba(30,70,140,0.25)",
            }}
          >
            <div
              style={{
                fontSize: "8px",
                color: phaseColors[phaseIdx2],
                letterSpacing: "3px",
                marginBottom: "6px",
              }}
            >
              {phaseNames[phaseIdx2]}
            </div>
            <div
              style={{
                fontSize: "12px",
                lineHeight: "1.75",
                whiteSpace: "pre-line",
                color: "#c8daf0",
              }}
            >
              {phase === "watch"
                ? lesson.watchCaption
                : phase === "explore"
                  ? lesson.exploreCaption
                  : lesson.proveCaption}
            </div>
          </div>

          {/* Concept box */}
          <div
            style={{
              padding: "10px 16px",
              borderBottom: "1px solid rgba(30,70,140,0.2)",
              background: "rgba(2,6,18,0.5)",
            }}
          >
            <div
              style={{
                fontSize: "8px",
                color: "#2a4a6a",
                letterSpacing: "2px",
                marginBottom: "5px",
              }}
            >
              CONCEPT
            </div>
            <div
              style={{ fontSize: "11px", color: "#4a7a9a", lineHeight: "1.7" }}
            >
              {lesson.concept}
            </div>
          </div>

          {/* Live equation — always visible during explore/prove */}
          {eqParts.length > 0 && (
            <div
              style={{
                padding: "10px 16px",
                borderBottom: "1px solid rgba(30,70,140,0.2)",
              }}
            >
              <div
                style={{
                  fontSize: "8px",
                  color: "#2a4a6a",
                  letterSpacing: "2px",
                  marginBottom: "6px",
                }}
              >
                LIVE EQUATION
              </div>
              <EqBox parts={eqParts} />
            </div>
          )}

          {/* Controls */}
          {currentControls.length > 0 && (
            <div
              style={{
                padding: "12px 16px",
                borderBottom: "1px solid rgba(30,70,140,0.2)",
              }}
            >
              {currentControls.map((ctrl) => (
                <div key={ctrl.key} style={{ marginBottom: "10px" }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginBottom: "4px",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "10px",
                        color: "#2a5a7a",
                        letterSpacing: "1px",
                      }}
                    >
                      {ctrl.label}
                    </span>
                    <span
                      style={{
                        fontSize: "14px",
                        color: ctrl.color,
                        fontWeight: "bold",
                        fontFamily: "Courier New, monospace",
                      }}
                    >
                      {fmt(
                        controls[ctrl.key] ?? ctrl.init,
                        Math.abs(ctrl.step) < 0.2 ? 2 : 1,
                      )}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={ctrl.min}
                    max={ctrl.max}
                    step={ctrl.step}
                    value={controls[ctrl.key] ?? ctrl.init}
                    style={{
                      width: "100%",
                      accentColor: ctrl.color,
                      cursor: "pointer",
                    }}
                    onChange={(e) =>
                      setControls((s) => ({
                        ...s,
                        [ctrl.key]: parseFloat(e.target.value),
                      }))
                    }
                  />
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "8px",
                      color: "#1a3050",
                    }}
                  >
                    <span>{ctrl.min}</span>
                    <span>{ctrl.max}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Solved explanation — appears IN PANEL, canvas stays visible */}
          {showExplanation && (
            <div
              style={{
                padding: "14px 16px",
                background: "rgba(74,255,154,0.06)",
                borderBottom: "1px solid rgba(74,255,154,0.25)",
              }}
            >
              <div
                style={{
                  fontSize: "8px",
                  color: "#4aff9a",
                  letterSpacing: "2px",
                  marginBottom: "6px",
                }}
              >
                ✓ CORRECT — HERE'S WHY IT WORKS
              </div>
              <div
                style={{
                  fontSize: "11px",
                  color: "#6aaa7a",
                  lineHeight: "1.8",
                }}
              >
                {lesson.solvedExplanation}
              </div>
            </div>
          )}

          {/* Solve status for prove */}
          {phase === "prove" && !showExplanation && (
            <div style={{ padding: "10px 16px" }}>
              <div
                style={{ display: "flex", alignItems: "center", gap: "8px" }}
              >
                <div
                  style={{
                    width: "8px",
                    height: "8px",
                    borderRadius: "50%",
                    background: solved ? "#4aff9a" : "rgba(30,70,140,0.5)",
                    boxShadow: solved ? "0 0 12px #4aff9a" : "none",
                    flexShrink: 0,
                  }}
                />
                <span style={{ fontSize: "11px", color: "#2a5a7a" }}>
                  Adjust sliders — watch the equation above update in real time.
                </span>
              </div>
            </div>
          )}

          <div style={{ flex: 1 }} />

          {/* Next button */}
          <div
            style={{
              padding: "12px 16px",
              borderTop: "1px solid rgba(30,70,140,0.25)",
            }}
          >
            <button
              onClick={goNext}
              disabled={phase === "prove" && !solved}
              style={{
                width: "100%",
                padding: "11px",
                background: "transparent",
                border: `1px solid ${phase === "prove" ? (solved ? "#4aff9a88" : "rgba(30,70,140,0.3)") : phaseColors[phaseIdx2] + "77"}`,
                color:
                  phase === "prove"
                    ? solved
                      ? "#4aff9a"
                      : "#2a4a6a"
                    : phaseColors[phaseIdx2],
                fontSize: "11px",
                borderRadius: "5px",
                cursor: phase === "prove" && !solved ? "default" : "pointer",
                letterSpacing: "2px",
                fontFamily: "'Courier New',monospace",
              }}
            >
              {phase === "watch"
                ? "I SEE IT — EXPLORE →"
                : phase === "explore"
                  ? "I GET IT — PROVE IT →"
                  : solved
                    ? lessonIdx < LESSONS.length - 1
                      ? "NEXT LESSON →"
                      : "MAP"
                    : "SOLVE TO CONTINUE"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
