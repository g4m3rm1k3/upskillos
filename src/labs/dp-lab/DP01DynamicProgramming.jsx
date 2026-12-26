import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { useLabDraft, useLabSolved } from "../../hooks/useLabProgress.js";
import { fillBlanks } from "../../utils/fillBlanks.ts";
import ExerciseGuide, { RunReport } from "../../components/exercise/ExerciseGuide.jsx";
import { answerText, runJs, runPython } from "../../components/exercise/runExercise.js";
import { reflow } from "../../components/exercise/reflow.js";
import { useExerciseRun } from "../../components/exercise/useExerciseRun.js";
import { LESSONS_DATA, PY_BLANKS, PY_SOLUTIONS, PY_STARTERS } from "./lessons.js";
import { pythonChecks, tests } from "./checks.js";
import { guides } from "./guides.js";
import { useThemeColors, withAlpha } from "../../hooks/useThemeColors.js";
import { useGlobalTheme } from "../../context/ThemeContext.jsx";
import Editor from "@monaco-editor/react";
import { setupOpenCalcMonaco } from "../../utils/monacoThemes.js";
import DPTableViz from "./DPTableViz.jsx";
import {
  traceClimbingStairsTab,
  traceHouseRobberTab,
  traceCoinChangeTab,
  traceLCSTab,
  traceKnapsackTab,
  traceEditDistanceTab,
} from "./dpTracers.js";

// ─────────────────────────────────────────────────────────────────────────────
//  DP LAB — six recurrences, one table-fill visualizer, JS + Python dual-language.
//  Same "hacker workstation" template as the DSA labs (DSA01Arrays.jsx), theme-
//  aware and with working Monaco line-highlighting — see the plan for why this
//  follows DSA01's pattern rather than DSA02's regressed one.
// ─────────────────────────────────────────────────────────────────────────────

// Canvas-safe fixed palette (not currently used for canvas here, kept for
// parity with DSA01's HX/C split in case a future lesson adds a canvas chart)
const HEX = {
  dark: { green: "#00ff88", blue: "#4fc3f7", amber: "#ffb347", red: "#ff4d6d", purple: "#c084fc" },
  light: { green: "#16a34a", blue: "#2563eb", amber: "#d97706", red: "#dc2626", purple: "#7c3aed" },
};

// ── PSEUDOCODE BLOCK (identical shape to DSA01Arrays.jsx's PseudoBlock) ──
function PseudoBlock({ lines, C }) {
  const [hoveredLine, setHoveredLine] = useState(null);
  return (
    <div style={{ fontFamily: "monospace", fontSize: 13, lineHeight: 1.9, background: C.panel, border: `1px solid ${C.border}`, borderRadius: 8, overflow: "hidden" }}>
      <div style={{ padding: "6px 14px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 8, background: C.dim }}>
        <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.1em", color: C.muted, textTransform: "uppercase" }}>pseudocode</span>
        <span style={{ fontSize: 9, color: C.muted }}>— hover a line to explain it</span>
      </div>
      <div style={{ padding: "8px 0" }}>
        {lines.map((line, i) => {
          const isHovered = hoveredLine === i;
          const isComment = line.code.trimStart().startsWith("//");
          return (
            <div
              key={i}
              onMouseEnter={() => setHoveredLine(i)}
              onMouseLeave={() => setHoveredLine(null)}
              style={{
                display: "flex", flexDirection: "column", padding: "0 14px",
                background: isHovered && line.note ? `${C.blue}12` : "transparent",
                borderLeft: isHovered && line.note ? `3px solid ${C.blue}` : "3px solid transparent",
                cursor: line.note ? "help" : "default", transition: "background 0.1s",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 26 }}>
                <span
                  style={{
                    color: isComment
                      ? C.muted
                      : /^(FUNCTION|IF|ELSE|FOR|WHILE|RETURN)/.test(line.code.trimStart())
                        ? C.blue
                        : C.text,
                    whiteSpace: "pre", flex: 1,
                  }}
                >
                  {line.code}
                </span>
                {line.note && !isHovered && <span style={{ fontSize: 9, color: C.muted, opacity: 0.5 }}>(?)</span>}
                {line.note && isHovered && <span style={{ fontSize: 9, color: C.blue, fontWeight: 600 }}>↑</span>}
              </div>
              {isHovered && line.note && (
                <div style={{ margin: "2px 0 6px 0", padding: "7px 12px", background: `${C.blue}18`, border: `1px solid ${C.blue}44`, borderRadius: 6, fontSize: 11, color: C.text, lineHeight: 1.6 }}>
                  {line.note}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── MAIN COMPONENT ───────────────────────────────────────────────────────
export default function DP01DynamicProgramming({ onBack }) {
  const T = useThemeColors();
  const { isDarkGlobal } = useGlobalTheme();
  const HX = isDarkGlobal ? HEX.dark : HEX.light;

  const C = {
    bg: T.bg,
    surface: T.surface,
    panel: T.surface2,
    border: T.border,
    border2: withAlpha(T.border, "cc"),
    green: T.green,
    blue: T.blue,
    amber: T.amber,
    red: T.red,
    purple: T.purple,
    muted: T.muted,
    text: T.text,
    textDim: T.hint,
    bright: T.text,
    dim: T.surface2,
  };

  const ACCENT = { green: HX.green, blue: HX.blue, amber: HX.amber, purple: HX.purple, red: HX.red };
  const mono = "'JetBrains Mono','Fira Code','Cascadia Code',monospace";
  const sans = "'IBM Plex Sans','SF Pro Text',system-ui,sans-serif";

  const LESSONS = useMemo(
    () => LESSONS_DATA.map((l) => ({ ...l, color: ACCENT[l.colorKey] })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isDarkGlobal]
  );

  const [lessonIdx, setLessonIdx] = useState(0);
  const [tab, setTab] = useState("concept");
  const [lang, setLang] = useState("js");
  // The learner's code for this lesson, kept when they switch lessons or close the lab.
  const [jsCode, setJsCode, resetJs] = useLabDraft("dp-intro", `${LESSONS_DATA[lessonIdx].title}:js`, LESSONS_DATA[lessonIdx].starterCode);
  const [pyCode, setPyCode, resetPy] = useLabDraft("dp-intro", `${LESSONS_DATA[lessonIdx].title}:py`, PY_STARTERS[lessonIdx]);
  const attempt = `${lessonIdx}:${lang}`;
  const { result: runResult, running, tried, run, clear } = useExerciseRun(attempt);
  const [traceSteps, setTraceSteps] = useState([]);
  const [traceIdx, setTraceIdx] = useState(0);
  // Solved lessons are saved to the account, so the ✓ marks come back on every device.
  const solved = useLabSolved("dp-intro");
  const completed = { has: i => solved.isSolved(LESSONS_DATA[i].title) };

  // Demo-tab input controls, one per lesson (indices line up with LESSONS_DATA)
  const [demoN, setDemoN] = useState(6);
  const [demoNums, setDemoNums] = useState([2, 7, 9, 3, 1]);
  const [demoCoins, setDemoCoins] = useState([1, 2, 5]);
  const [demoAmount, setDemoAmount] = useState(11);
  const [demoS1, setDemoS1] = useState("abcde");
  const [demoS2, setDemoS2] = useState("ace");
  const [demoValues, setDemoValues] = useState([60, 100, 120]);
  const [demoWeights, setDemoWeights] = useState([1, 2, 3]);
  const [demoCapacity, setDemoCapacity] = useState(5);
  const [demoEd1, setDemoEd1] = useState("horse");
  const [demoEd2, setDemoEd2] = useState("ros");

  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const decorRef = useRef([]);

  useEffect(() => {
    const id = "dp-lab-trace-line-css";
    if (document.getElementById(id)) return;
    const el = document.createElement("style");
    el.id = id;
    el.textContent = `
      .trace-current-line { background: rgba(79, 195, 247, 0.13) !important; border-left: 3px solid #4fc3f7 !important; }
      .trace-current-line-error { background: rgba(255, 77, 109, 0.13) !important; border-left: 3px solid #ff4d6d !important; }
    `;
    document.head.appendChild(el);
    return () => el.remove();
  }, []);

  const cur = traceSteps[traceIdx];

  useEffect(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    if (!editor || !monaco) return;
    const model = editor.getModel();
    if (!model) return;

    decorRef.current = editor.deltaDecorations(decorRef.current, []);
    const pattern = cur?.codePattern;
    if (!pattern) return;

    const matches = model.findMatches(pattern, false, false, false, null, true);
    if (!matches.length) return;

    const ln = matches[0].range.startLineNumber;
    decorRef.current = editor.deltaDecorations([], [{
      range: new monaco.Range(ln, 1, ln, 999),
      options: { isWholeLine: true, className: "trace-current-line" },
    }]);
    editor.revealLineInCenter(ln, 0);
  }, [cur]);

  const lesson = LESSONS[lessonIdx];
  const lc = lesson.color;
  const isComplete = completed.has(lessonIdx);
  const currentCode = lang === "js" ? jsCode : pyCode;
  const setCurrentCode = lang === "js" ? setJsCode : setPyCode;
  const currentBlanks = lang === "js" ? lesson.blanks : PY_BLANKS[lessonIdx] || [];
  const currentSols = lang === "js" ? lesson.solutions : PY_SOLUTIONS[lessonIdx] || [];
  const currentStarter = lang === "js" ? lesson.starterCode : PY_STARTERS[lessonIdx];

  const switchLesson = (idx) => {
    setLessonIdx(idx);
    clear();
    setTraceSteps([]);
    setTraceIdx(0);
    setTab("concept");
  };

  // Build the demo-tab trace from the current demo inputs
  const buildDemoTrace = useCallback(() => {
    let steps = [];
    switch (lessonIdx) {
      case 0: steps = traceClimbingStairsTab(demoN); break;
      case 1: steps = traceHouseRobberTab(demoNums); break;
      case 2: steps = traceCoinChangeTab(demoCoins, demoAmount); break;
      case 3: steps = traceLCSTab(demoS1, demoS2); break;
      case 4: steps = traceKnapsackTab(demoValues, demoWeights, demoCapacity); break;
      case 5: steps = traceEditDistanceTab(demoEd1, demoEd2); break;
      default: steps = [];
    }
    setTraceSteps(steps);
    setTraceIdx(0);
  }, [lessonIdx, demoN, demoNums, demoCoins, demoAmount, demoS1, demoS2, demoValues, demoWeights, demoCapacity, demoEd1, demoEd2]);

  // Build a trace using the SAME inputs as the lesson's test suite, so the
  // post-Run trace matches exactly what just executed (mirrors DSA01's
  // buildTestTrace — falls back to the demo trace if nothing test-specific applies).
  const buildTestTrace = useCallback(() => {
    let steps = [];
    switch (lessonIdx) {
      case 0: steps = traceClimbingStairsTab(5); break;
      case 1: steps = traceHouseRobberTab([2, 7, 9, 3, 1]); break;
      case 2: steps = traceCoinChangeTab([1, 2, 5], 11); break;
      case 3: steps = traceLCSTab("abcde", "ace"); break;
      case 4: steps = traceKnapsackTab([60, 100, 120], [1, 2, 3], 5); break;
      case 5: steps = traceEditDistanceTab("horse", "ros"); break;
      default: steps = [];
    }
    if (steps.length) { setTraceSteps(steps); setTraceIdx(0); }
    else buildDemoTrace();
  }, [lessonIdx, buildDemoTrace]);

  const handleRun = async () => {
    const res = await run(() => (lang === "js"
      ? runJs({ code: jsCode, starter: lesson.starterCode, blanks: currentBlanks, test: tests[lessonIdx] })
      : runPython({ code: pyCode, blanks: currentBlanks, checks: pythonChecks[lessonIdx] })));
    if (!res) return;
    if (res.testResult?.ok) solved.markSolved(lesson.title);
    if (lesson.hasTrace && !res.error) buildTestTrace();
    else setTraceSteps([]);
  };

  // Forget this lesson's typed code and go back to the starter.
  const handleStartOver = () => {
    resetJs();
    resetPy();
    clear();
  };

  const handleReveal = () => {
    setCurrentCode(fillBlanks(currentStarter, currentBlanks, currentSols));
  };

  const btn = (style = {}) => ({
    cursor: "pointer", fontFamily: mono, border: `1px solid ${C.border2}`, borderRadius: 4,
    background: "transparent", color: C.muted, fontSize: 11, padding: "0 10px", height: 26, ...style,
  });
  const label9 = { fontSize: 9, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", fontFamily: mono, color: C.muted };
  const traceNavBtns = [
    ["«", () => setTraceIdx(0)],
    ["‹", () => setTraceIdx((i) => Math.max(0, i - 1))],
    ["›", () => setTraceIdx((i) => Math.min(traceSteps.length - 1, i + 1))],
    ["»", () => setTraceIdx(traceSteps.length - 1)],
  ];

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", background: C.bg, fontFamily: sans, color: C.text, overflow: "hidden" }}>
      {/* ═══ HEADER ═══ */}
      <div style={{ height: 48, background: C.surface, borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", padding: "0 18px", gap: 14, flexShrink: 0 }}>
        {onBack && (
          <button onClick={onBack} style={btn({ height: 28, display: "flex", alignItems: "center", gap: 5 })}>
            ‹ Back
          </button>
        )}

        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 10px", borderRadius: 4, background: `${C.green}18`, border: `1px solid ${C.green}44` }}>
          <div style={{ width: 6, height: 6, borderRadius: "50%", background: C.green, boxShadow: `0 0 6px ${C.green}` }} />
          <span style={{ fontSize: 10, fontFamily: mono, color: C.green, letterSpacing: "0.12em", fontWeight: 700 }}>DP LAB</span>
        </div>

        <div style={{ fontSize: 14, fontWeight: 700, color: C.bright, letterSpacing: -0.3 }}>Dynamic Programming</div>
        <div style={{ fontSize: 11, color: C.textDim, fontFamily: mono }}>dp[i] → dp[i][j] → the table fills itself</div>

        <div style={{ marginLeft: "auto", display: "flex", gap: 6, alignItems: "center" }}>
          {LESSONS.map((l, i) => {
            const done = completed.has(i);
            const active = i === lessonIdx;
            return (
              <button
                key={i}
                onClick={() => switchLesson(i)}
                style={{
                  height: 28, padding: "0 12px", borderRadius: 14,
                  background: active ? `${l.color}22` : "transparent",
                  border: `1px solid ${active ? l.color : C.border2}`,
                  color: active ? l.color : done ? C.muted : C.textDim,
                  fontSize: 10, fontWeight: active ? 700 : 400,
                  cursor: "pointer", fontFamily: mono,
                  display: "flex", alignItems: "center", gap: 5, transition: "all 0.15s",
                }}
              >
                {done && <span style={{ fontSize: 8, color: C.green }}>✓</span>}
                {l.shortTitle}
              </button>
            );
          })}
        </div>
      </div>

      {/* ═══ BODY ═══ */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
        {/* ── LEFT: Concept panel ── */}
        <div style={{ width: 380, minWidth: 300, maxWidth: 440, background: C.panel, borderRight: `1px solid ${C.border}`, display: "flex", flexDirection: "column", overflow: "hidden", flexShrink: 0 }}>
          <div style={{ padding: "12px 16px 10px", borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5 }}>
              <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.1em", color: lc, background: `${lc}18`, border: `1px solid ${lc}30`, borderRadius: 3, padding: "2px 7px", fontFamily: mono, textTransform: "uppercase" }}>
                {lesson.tag}
              </span>
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: C.bright, letterSpacing: -0.3 }}>{lesson.title}</div>
          </div>

          <div style={{ display: "flex", borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
            {[["concept", "Concept"], ["pseudo", "Pseudocode"], ["demo", "Demo"]].map(([id, label]) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                style={{
                  flex: 1, padding: "8px 0", fontSize: 11, fontWeight: tab === id ? 700 : 400,
                  color: tab === id ? lc : C.muted, background: "transparent", border: "none",
                  borderBottom: `2px solid ${tab === id ? lc : "transparent"}`,
                  cursor: "pointer", fontFamily: mono, letterSpacing: "0.04em", transition: "color .12s",
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <div style={{ flex: 1, overflowY: "auto", padding: "14px 16px" }}>
            {tab === "concept" && (
              <>
                {lesson.concept.map((b, i) => (
                  <div key={i} style={{ marginBottom: 22 }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: lc, letterSpacing: "0.1em", marginBottom: 6, textTransform: "uppercase", fontFamily: mono }}>{b.head}</div>
                    <pre style={{ fontSize: 13, color: C.textDim, lineHeight: 1.7, whiteSpace: "pre-wrap", margin: 0, fontFamily: mono }}>{reflow(b.body)}</pre>
                  </div>
                ))}
              </>
            )}

            {tab === "pseudo" && (
              <div>
                <div style={{ marginBottom: 12, padding: "8px 12px", background: `${lc}10`, border: `1px solid ${lc}30`, borderRadius: 6, fontSize: 11, color: C.textDim, lineHeight: 1.6, fontFamily: mono }}>
                  <span style={{ color: lc, fontWeight: 700 }}>How to use: </span>
                  Read top to bottom, hover any line for a plain-English explanation, then fill in the <code style={{ color: lc, background: `${lc}15`, padding: "1px 5px", borderRadius: 3 }}>___</code> blank in the editor.
                </div>
                <PseudoBlock lines={lesson.pseudoLines} C={C} />
              </div>
            )}

            {tab === "demo" && (
              <div>
                <div style={{ ...label9, marginBottom: 10 }}>Interactive Demo</div>

                {lessonIdx === 0 && (
                  <div style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 12 }}>
                    <span style={{ fontSize: 10, color: C.textDim, fontFamily: mono, width: 30 }}>n</span>
                    <input type="number" value={demoN} min={1} max={12} onChange={(e) => setDemoN(+e.target.value)}
                      style={{ width: 60, padding: "3px 6px", background: C.dim, border: `1px solid ${C.border2}`, borderRadius: 3, color: C.text, fontFamily: mono, fontSize: 11 }} />
                    <button onClick={buildDemoTrace} style={{ padding: "4px 12px", background: `${lc}18`, border: `1px solid ${lc}44`, borderRadius: 3, color: lc, fontSize: 10, cursor: "pointer", fontFamily: mono }}>Trace</button>
                  </div>
                )}
                {lessonIdx === 1 && (
                  <div style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 12, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 10, color: C.textDim, fontFamily: mono }}>nums = [{demoNums.join(", ")}]</span>
                    <button onClick={buildDemoTrace} style={{ padding: "4px 12px", background: `${lc}18`, border: `1px solid ${lc}44`, borderRadius: 3, color: lc, fontSize: 10, cursor: "pointer", fontFamily: mono }}>Trace</button>
                  </div>
                )}
                {lessonIdx === 2 && (
                  <div style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 12, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 10, color: C.textDim, fontFamily: mono }}>coins = [{demoCoins.join(", ")}]</span>
                    <span style={{ fontSize: 10, color: C.textDim, fontFamily: mono, width: 50 }}>amount</span>
                    <input type="number" value={demoAmount} min={0} max={20} onChange={(e) => setDemoAmount(+e.target.value)}
                      style={{ width: 50, padding: "3px 6px", background: C.dim, border: `1px solid ${C.border2}`, borderRadius: 3, color: C.text, fontFamily: mono, fontSize: 11 }} />
                    <button onClick={buildDemoTrace} style={{ padding: "4px 12px", background: `${lc}18`, border: `1px solid ${lc}44`, borderRadius: 3, color: lc, fontSize: 10, cursor: "pointer", fontFamily: mono }}>Trace</button>
                  </div>
                )}
                {lessonIdx === 3 && (
                  <div style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 12, flexWrap: "wrap" }}>
                    <input type="text" value={demoS1} onChange={(e) => setDemoS1(e.target.value)}
                      style={{ width: 70, padding: "3px 6px", background: C.dim, border: `1px solid ${C.border2}`, borderRadius: 3, color: C.text, fontFamily: mono, fontSize: 11 }} />
                    <input type="text" value={demoS2} onChange={(e) => setDemoS2(e.target.value)}
                      style={{ width: 70, padding: "3px 6px", background: C.dim, border: `1px solid ${C.border2}`, borderRadius: 3, color: C.text, fontFamily: mono, fontSize: 11 }} />
                    <button onClick={buildDemoTrace} style={{ padding: "4px 12px", background: `${lc}18`, border: `1px solid ${lc}44`, borderRadius: 3, color: lc, fontSize: 10, cursor: "pointer", fontFamily: mono }}>Trace</button>
                  </div>
                )}
                {lessonIdx === 4 && (
                  <div style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 12, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 10, color: C.textDim, fontFamily: mono }}>values=[{demoValues.join(",")}] weights=[{demoWeights.join(",")}] cap={demoCapacity}</span>
                    <button onClick={buildDemoTrace} style={{ padding: "4px 12px", background: `${lc}18`, border: `1px solid ${lc}44`, borderRadius: 3, color: lc, fontSize: 10, cursor: "pointer", fontFamily: mono }}>Trace</button>
                  </div>
                )}
                {lessonIdx === 5 && (
                  <div style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 12, flexWrap: "wrap" }}>
                    <input type="text" value={demoEd1} onChange={(e) => setDemoEd1(e.target.value)}
                      style={{ width: 70, padding: "3px 6px", background: C.dim, border: `1px solid ${C.border2}`, borderRadius: 3, color: C.text, fontFamily: mono, fontSize: 11 }} />
                    <input type="text" value={demoEd2} onChange={(e) => setDemoEd2(e.target.value)}
                      style={{ width: 70, padding: "3px 6px", background: C.dim, border: `1px solid ${C.border2}`, borderRadius: 3, color: C.text, fontFamily: mono, fontSize: 11 }} />
                    <button onClick={buildDemoTrace} style={{ padding: "4px 12px", background: `${lc}18`, border: `1px solid ${lc}44`, borderRadius: 3, color: lc, fontSize: 10, cursor: "pointer", fontFamily: mono }}>Trace</button>
                  </div>
                )}

                {traceSteps.length > 0 && (
                  <div style={{ marginTop: 16 }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                      <span style={label9}>Step {traceIdx + 1} of {traceSteps.length}</span>
                      <div style={{ display: "flex", gap: 3 }}>
                        {traceNavBtns.map(([lbl, fn], i) => (
                          <button key={i} onClick={fn} style={{ width: 26, height: 24, background: C.dim, border: `1px solid ${C.border2}`, borderRadius: 3, color: C.textDim, fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: mono }}>{lbl}</button>
                        ))}
                      </div>
                    </div>
                    <input type="range" min={0} max={traceSteps.length - 1} value={traceIdx} onChange={(e) => setTraceIdx(+e.target.value)} style={{ width: "100%", accentColor: lc, marginBottom: 10 }} />
                    {cur && (
                      <DPTableViz
                        kind={cur.kind}
                        table={cur.table}
                        cursor={cur.cursor}
                        sources={cur.sources}
                        cellKind={cur.cellKind}
                        decision={cur.decision}
                        label={cur.note}
                        C={C}
                      />
                    )}
                  </div>
                )}

                <div style={{ marginTop: 20, padding: "10px 12px", background: C.dim, border: `1px solid ${C.border}`, borderRadius: 6, borderLeft: `3px solid ${lc}` }}>
                  <div style={{ fontSize: 9, fontWeight: 700, color: C.muted, letterSpacing: "0.1em", textTransform: "uppercase", fontFamily: mono, marginBottom: 4 }}>Real-World Connection</div>
                  <div style={{ fontSize: 11, color: C.textDim, lineHeight: 1.6, fontFamily: mono }}>{lesson.realWorldNote}</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── CENTER: Code editor ── */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", background: C.bg, overflow: "hidden", minWidth: 300 }}>
          <div style={{ minHeight: 44, background: C.surface, borderBottom: `1px solid ${C.border}`, display: "flex", flexWrap: "wrap", alignItems: "center", padding: "6px 14px", gap: 8, flexShrink: 0, whiteSpace: "nowrap" }}>
            <button
              onClick={handleRun}
              disabled={running}
              style={{
                height: 30, padding: "0 18px", borderRadius: 6,
                background: isComplete ? `linear-gradient(135deg, ${C.green}, ${C.blue})` : `linear-gradient(135deg, ${C.blue}, ${C.purple})`,
                border: "none", color: "#fff", fontSize: 12, fontWeight: 700,
                cursor: running ? "default" : "pointer", fontFamily: sans, letterSpacing: "0.02em",
                display: "flex", alignItems: "center", gap: 6, opacity: running ? 0.6 : 1,
                boxShadow: `0 0 12px ${C.blue}44`, transition: "all 0.2s ease-out",
              }}
            >
              <span style={{ fontSize: 9 }}>{running ? "⟳" : "▶"}</span>
              {running ? "Running…" : isComplete ? "Re-run" : "Run"}
            </button>

            <button onClick={handleStartOver} style={btn({ whiteSpace: "nowrap" })}>Start over</button>

            {lesson.hasTrace && (
              <button
                onClick={buildTestTrace}
                style={{ height: 28, padding: "0 14px", borderRadius: 6, background: `linear-gradient(135deg, ${C.purple}, ${C.blue})`, border: "none", color: "#fff", fontSize: 11, fontWeight: 600, cursor: "pointer", fontFamily: sans, boxShadow: `0 0 10px ${C.purple}44` }}
                title="Replay the algorithm trace — highlights the matching line in your code as each step runs"
              >
                ▶ Trace
              </button>
            )}

            {isComplete && (
              <span style={{ fontSize: 10, color: C.green, background: `${C.green}14`, border: `1px solid ${C.green}40`, borderRadius: 12, padding: "3px 10px", fontFamily: mono }}>✓ passing</span>
            )}

            <div style={{ marginLeft: "auto", display: "flex", gap: 4 }}>
              {[["js", "JS", "#f7df1e"], ["python", "Python", "#7dd3fc"]].map(([id, label, accent]) => (
                <button
                  key={id}
                  onClick={() => { setLang(id); }}
                  style={{
                    height: 24, padding: "0 10px", borderRadius: 4,
                    background: lang === id ? `${accent}18` : "transparent",
                    border: `1px solid ${lang === id ? accent : C.border2}`,
                    color: lang === id ? accent : C.muted, fontSize: 10, fontWeight: 700, cursor: "pointer", fontFamily: mono,
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <ExerciseGuide
            key={attempt}
            guide={guides[lessonIdx]}
            lang={lang}
            answer={answerText(currentBlanks, currentSols)}
            tried={tried}
            passed={Boolean(runResult?.testResult?.ok)}
            solved={isComplete}
            onUseAnswer={handleReveal}
          />

          <div style={{ flex: 1, overflow: "hidden" }}>
            <Editor
              height="100%"
              language={lang === "python" ? "python" : "javascript"}
              value={currentCode}
              onChange={(val) => setCurrentCode(val || "")}
              beforeMount={(monaco) => { monacoRef.current = monaco; setupOpenCalcMonaco(monaco); }}
              onMount={(editor) => { editorRef.current = editor; }}
              theme={isDarkGlobal ? "open-calc-dark" : "open-calc-light"}
              options={{
                fontSize: 14, lineHeight: 24, minimap: { enabled: false }, scrollBeyondLastLine: false,
                wordWrap: "on", tabSize: 2, renderLineHighlight: "line", padding: { top: 16, bottom: 16 },
                smoothScrolling: true, cursorBlinking: "smooth", fontLigatures: true,
                fontFamily: "'JetBrains Mono','Fira Code','Cascadia Code',monospace", letterSpacing: 0.3,
              }}
            />
          </div>

          <div style={{ flexShrink: 0, background: C.panel, borderTop: `1px solid ${C.border}`, maxHeight: "48%", overflowY: "auto", display: "flex", flexDirection: "column" }}>
            <div style={{ padding: "10px 14px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 10, flexShrink: 0, background: C.surface }}>
              <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", fontFamily: mono, color: C.muted }}>Output</span>
              {isComplete && <span style={{ fontSize: 10, color: C.green, background: `${HX.green}18`, border: `1px solid ${HX.green}44`, borderRadius: 10, padding: "2px 9px", fontFamily: mono }}>✓ passing</span>}
              {traceSteps.length > 0 && (
                <>
                  <span style={{ color: C.border2, fontSize: 10 }}>|</span>
                  <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", fontFamily: mono, color: C.muted }}>Trace {traceIdx + 1}/{traceSteps.length}</span>
                  <div style={{ display: "flex", gap: 3 }}>
                    {traceNavBtns.map(([lbl, fn], i) => (
                      <button key={i} onClick={fn} style={{ width: 22, height: 20, borderRadius: 3, background: C.dim, border: `1px solid ${C.border2}`, color: C.textDim, fontSize: 11, cursor: "pointer", fontFamily: mono }}>{lbl}</button>
                    ))}
                  </div>
                  <input type="range" min={0} max={traceSteps.length - 1} value={traceIdx} onChange={(e) => setTraceIdx(+e.target.value)} style={{ flex: 1, maxWidth: 200, accentColor: HX.blue }} />
                </>
              )}
            </div>

            <div style={{ padding: "10px 14px", display: "flex", gap: 16, flexWrap: "wrap", minHeight: 80 }}>
              <div style={{ flex: 1, minWidth: 240 }}>
                <RunReport
                  why={guides[lessonIdx].why}
                  result={runResult}
                  running={running}
                  idle="Read “What you need to know”, fill in the ___ blank, then press Run."
                />
              </div>

              {cur && (
                <div style={{ flex: 2, minWidth: 300, overflowX: "auto" }}>
                  <DPTableViz
                    kind={cur.kind}
                    table={cur.table}
                    cursor={cur.cursor}
                    sources={cur.sources}
                    cellKind={cur.cellKind}
                    decision={cur.decision}
                    label={cur.note}
                    C={HX.dim ? C : C}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── RIGHT: Real-world connection + Next ── */}
        <div style={{ width: 280, flexShrink: 0, background: C.panel, borderLeft: `1px solid ${C.border}`, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div style={{ flex: 1, padding: "14px", overflowY: "auto" }}>
            <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", fontFamily: mono, color: C.muted, marginBottom: 8 }}>Real-World Connection</div>
            <div style={{ padding: "10px 12px", background: C.dim, border: `1px solid ${C.border}`, borderRadius: 6, borderLeft: `3px solid ${lc}` }}>
              <div style={{ fontSize: 11, color: C.textDim, lineHeight: 1.7, fontFamily: mono, whiteSpace: "pre-line" }}>{lesson.realWorldNote}</div>
            </div>

            {lessonIdx < LESSONS.length - 1 && (
              <div style={{ marginTop: 20 }}>
                <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", fontFamily: mono, color: C.muted, marginBottom: 8 }}>Next</div>
                <button
                  onClick={() => switchLesson(lessonIdx + 1)}
                  style={{
                    width: "100%", padding: "10px 14px", background: C.dim, border: `1px solid ${C.border2}`, borderRadius: 6,
                    color: C.textDim, fontSize: 12, cursor: "pointer", textAlign: "left", fontFamily: mono,
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                  }}
                >
                  <span>{LESSONS[lessonIdx + 1].title}</span>
                  <span style={{ color: lc }}>›</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
