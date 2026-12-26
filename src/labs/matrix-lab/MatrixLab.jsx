import { useState, useRef, useCallback } from "react";
import { useLabDraft, useLabSolved } from "../../hooks/useLabProgress.js";
import { fillBlanks } from "../../utils/fillBlanks.ts";
import Editor from "@monaco-editor/react";
import ExerciseGuide, { RunReport } from "../../components/exercise/ExerciseGuide.jsx";
import { answerText } from "../../components/exercise/runExercise.js";
import { reflow } from "../../components/exercise/reflow.js";
import { useExerciseRun } from "../../components/exercise/useExerciseRun.js";
import { setupOpenCalcMonaco } from "../../utils/monacoThemes.js";
import { useIsDark } from "../../utils/useIsDark.js";
import { LESSONS, MATLAB_BLANKS, MATLAB_SOLUTIONS, MATLAB_STARTERS, PYTHON_BLANKS, PYTHON_SOLUTIONS, PYTHON_STARTERS } from "./lessons.js";
import { fmtN, generateTrace } from "./engine.js";
import { run as runAnswer } from "./checks.js";
import { guides } from "./guides.js";
import { MatrixInput } from "./MatrixInputFix";
import { MatrixVisualizer, EigenExplorer } from "./MatrixVisualizer";

// ─────────────────────────────────────────────────────────────────────────────
//  MATRIX DISPLAY
// ─────────────────────────────────────────────────────────────────────────────
const MatDisplay = ({ M, small, augAt }) => {
  if (!M || !M[0]) return <span style={{ color:"var(--app-muted)", fontSize:11, fontFamily:"monospace" }}>—</span>;
  const fs = small ? 11 : 13;
  const px = small ? "3px 8px" : "5px 12px";
  return (
    <table style={{ borderCollapse:"collapse", fontFamily:"'SF Mono',Menlo,monospace", display:"inline-table", verticalAlign:"middle" }}>
      <tbody>
        {M.map((row, r) => (
          <tr key={r}>
            <td style={{ fontSize:fs+5, color:"var(--app-muted)", padding:"0 3px", lineHeight:1, fontWeight:200 }}>
              {r===0 ? "⎡" : r===M.length-1 ? "⎣" : "⎢"}
            </td>
            {row.map((v, c) => (
              <td key={c} style={{ padding:px, fontSize:fs, textAlign:"right", fontFamily:"'SF Mono',Menlo,monospace", minWidth:small?30:42, color:Math.abs(v)<1e-10?"var(--app-muted)":"var(--app-text)", borderLeft:augAt&&c===augAt?"1px solid var(--app-line-strong)":undefined }}>
                {fmtN(v)}
              </td>
            ))}
            <td style={{ fontSize:fs+5, color:"var(--app-muted)", padding:"0 3px", lineHeight:1, fontWeight:200 }}>
              {r===0 ? "⎤" : r===M.length-1 ? "⎦" : "⎥"}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

// MatrixInput is imported from ./MatrixInputFix

// ─────────────────────────────────────────────────────────────────────────────
//  MAIN COMPONENT
// ─────────────────────────────────────────────────────────────────────────────
export default function MatrixLab({ onBack }) {
  const isDark = useIsDark();
  const [lessonIdx, setLessonIdx] = useState(0);
  const [tab, setTab] = useState("concept");
  const [lang, setLang] = useState("js");
  // The learner's code for this lesson, kept when they switch lessons or close the lab.
  const [jsCode, setJsCode, resetJs] = useLabDraft("matrix", `${LESSONS[lessonIdx].title}:js`, LESSONS[lessonIdx].starterCode);
  const [pyCode, setPyCode, resetPy] = useLabDraft("matrix", `${LESSONS[lessonIdx].title}:py`, PYTHON_STARTERS[lessonIdx]);
  const [mlCode, setMlCode, resetMl] = useLabDraft("matrix", `${LESSONS[lessonIdx].title}:ml`, MATLAB_STARTERS[lessonIdx]);
  const attempt = `${lessonIdx}:${lang}`;
  const { result: runResult, running, tried, run, clear } = useExerciseRun(attempt);
  const [traceSteps, setTraceSteps] = useState([]);
  const [traceIdx, setTraceIdx] = useState(0);
  // Solved lessons are saved to the account, so the ✓ marks come back on every device.
  const solved = useLabSolved("matrix");
  const completed = { has: i => solved.isSolved(LESSONS[i].title), size: LESSONS.filter(l => solved.isSolved(l.title)).length };
  const [customMatrix, setCustomMatrix] = useState(() => (LESSONS[0].testMatrix || [[2,1,-1],[4,3,1],[-2,1,5]]).map(r=>[...r]));
  const [matrixInputKey, setMatrixInputKey] = useState(0);
  const [showViz, setShowViz] = useState(false);
  const editorRef = useRef(null);

  const lesson = LESSONS[lessonIdx];
  const isComplete = completed.has(lessonIdx);
  const lc = lesson.color;
  const hasSteps = lessonIdx >= 3 && lessonIdx <= 6;

  const currentCode = lang === "js" ? jsCode : lang === "python" ? pyCode : mlCode;
  const setCurrentCode = lang === "js" ? setJsCode : lang === "python" ? setPyCode : setMlCode;

  const currentBlanks = lang === "js" ? (lesson.blanks || []) : lang === "python" ? (PYTHON_BLANKS[lessonIdx] || []) : (MATLAB_BLANKS[lessonIdx] || []);
  const currentSolutions = lang === "js" ? (lesson.solutions || []) : lang === "python" ? (PYTHON_SOLUTIONS[lessonIdx] || []) : (MATLAB_SOLUTIONS[lessonIdx] || []);
  const currentStarter = lang === "js" ? lesson.starterCode : lang === "python" ? PYTHON_STARTERS[lessonIdx] : MATLAB_STARTERS[lessonIdx];

  const switchLesson = useCallback((idx) => {
    setLessonIdx(idx);
    setTraceSteps([]);
    setTraceIdx(0);
    setTab("concept");
    const defaultM = LESSONS[idx].testMatrix || [[2,1,-1],[4,3,1],[-2,1,5]];
    setCustomMatrix(defaultM.map(r=>[...r]));
    setMatrixInputKey(k => k + 1);
  }, []);

  const handleRun = async () => {
    const res = await run(() => runAnswer[lang](lessonIdx, currentCode, currentStarter, currentBlanks));
    if (res?.testResult?.ok) {
      solved.markSolved(lesson.title);
      setTraceSteps(generateTrace(lessonIdx, customMatrix));
      setTraceIdx(0);
    }
  };

  const handleTrace = () => {
    const trace = generateTrace(lessonIdx, customMatrix);
    if (trace.length > 0) {
      setTraceSteps(trace);
      setTraceIdx(0);
    }
  };

  // Forget this lesson's typed code and go back to the starter.
  const handleStartOver = () => {
    resetJs();
    resetPy();
    resetMl();
    clear();
  };

  const handleReveal = () => {
    setCurrentCode(fillBlanks(currentStarter, currentBlanks, currentSolutions));
  };

  const cur = traceSteps[traceIdx];

  const LANG_COLORS = { js: "var(--app-chart-orange)", python: "var(--app-chart-blue)", matlab: "var(--app-chart-purple)" };
  const langColor = LANG_COLORS[lang] || lc;

  return (
    <div style={{ height:"100%", display:"flex", flexDirection:"column", background:"var(--app-panel)", fontFamily:"-apple-system,'SF Pro Text','Helvetica Neue',sans-serif", color:"var(--app-text)", overflow:"hidden" }}>

      {/* ═══ HEADER ═══ */}
      <div style={{ height:44, background:"var(--app-sunk)", borderBottom:"1px solid var(--app-line)", display:"flex", alignItems:"center", padding:"0 16px", flexShrink:0, gap:12 }}>
        {onBack && (
          <button onClick={onBack} style={{ height:26, padding:"0 12px", borderRadius:5, background:"transparent", border:"1px solid var(--app-line)", color:"var(--app-muted)", fontSize:11, cursor:"pointer", fontFamily:"inherit", display:"flex", alignItems:"center", gap:6, flexShrink:0 }}>
            ✕ Close
          </button>
        )}
        <div style={{ fontSize:13, fontWeight:600, color:"var(--app-text)", letterSpacing:0.2 }}>
          Matrix Lab — Linear Algebra
        </div>
        <div style={{ marginLeft:"auto", display:"flex", gap:6, alignItems:"center" }}>
          {LESSONS.map((_, i) => (
            <div key={i} style={{ width:8, height:8, borderRadius:"50%", background:completed.has(i)?LESSONS[i].color:"transparent", border:`1px solid ${completed.has(i)?LESSONS[i].color:"var(--app-line-strong)"}`, transition:"background .3s" }} />
          ))}
          <span style={{ fontSize:11, color:"var(--app-muted)", marginLeft:6 }}>{completed.size}/{LESSONS.length}</span>
        </div>
      </div>

      <div style={{ display:"flex", flex:1, overflow:"hidden" }}>

        {/* ═══ SIDEBAR ═══ */}
        <div style={{ width:"17%", maxWidth:192, background:"var(--app-sunk)", borderRight:"1px solid var(--app-line)", display:"flex", flexDirection:"column", flexShrink:0, overflow:"hidden" }}>
          <div style={{ padding:"12px 14px 8px", fontSize:10, fontWeight:600, color:"var(--app-muted)", letterSpacing:"0.1em", textTransform:"uppercase" }}>Lessons</div>
          <div style={{ overflowY:"auto", flex:1 }}>
            {LESSONS.map((l, i) => {
              const active = i === lessonIdx;
              const done = completed.has(i);
              return (
                <div key={i} onClick={() => switchLesson(i)} style={{ padding:"9px 14px", cursor:"pointer", background:active?"var(--app-accent-soft)":"transparent", borderLeft:`2px solid ${active?l.color:"transparent"}`, display:"flex", alignItems:"center", gap:10, transition:"background .12s" }}>
                  <div style={{ width:20, height:20, borderRadius:5, flexShrink:0, background:done?l.color:"transparent", border:`1px solid ${done?l.color:active?`color-mix(in srgb, ${l.color} 40%, transparent)`:"var(--app-muted)"}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:10, fontWeight:700, color:done?"var(--app-on-accent)":active?l.color:"var(--app-muted)", transition:"all .2s" }}>
                    {done ? "✓" : i+1}
                  </div>
                  <div>
                    <div style={{ fontSize:12, fontWeight:active?600:400, color:active?"var(--app-text)":"var(--app-muted)", lineHeight:1.2 }}>{l.shortTitle}</div>
                    <div style={{ fontSize:10, color:"var(--app-muted)", marginTop:1 }}>{l.tag}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ═══ MAIN CONTENT ═══ */}
        <div style={{ flex:1, display:"flex", overflow:"hidden" }}>

          {/* ── LEFT: Lesson panel ── */}
          <div style={{ width:"28%", maxWidth:340, flexShrink:0, background:"var(--app-sunk)", borderRight:"1px solid var(--app-line)", display:"flex", flexDirection:"column", overflow:"hidden" }}>
            <div style={{ padding:"16px 18px 14px", borderBottom:"1px solid var(--app-line)", flexShrink:0 }}>
              <div style={{ display:"inline-block", fontSize:10, fontWeight:600, letterSpacing:"0.08em", color:lc, background:`color-mix(in srgb, ${lc} 9%, transparent)`, border:`1px solid color-mix(in srgb, ${lc} 19%, transparent)`, borderRadius:4, padding:"2px 8px", marginBottom:8 }}>
                {lesson.tag.toUpperCase()}
              </div>
              <div style={{ fontSize:18, fontWeight:700, color:"var(--app-text)", letterSpacing:-0.3, lineHeight:1.2 }}>{lesson.title}</div>
            </div>

            <div style={{ display:"flex", borderBottom:"1px solid var(--app-line)", flexShrink:0, background:"var(--app-panel)" }}>
              {[["concept","Concept"],["pseudo","Pseudocode"],["code","Your Code"]].map(([id,label]) => (
                <button key={id} onClick={() => setTab(id)} style={{ flex:1, padding:"9px 0", fontSize:11, fontWeight:tab===id?600:400, color:tab===id?lc:"var(--app-muted)", background:"transparent", border:"none", borderBottom:`2px solid ${tab===id?lc:"transparent"}`, cursor:"pointer", fontFamily:"inherit", letterSpacing:0.2, transition:"color .12s" }}>
                  {label}
                </button>
              ))}
            </div>

            <div style={{ flex:1, overflowY:"auto", padding:"16px 18px" }}>
              {tab === "concept" && lesson.concept.map((block, i) => (
                <div key={i} style={{ marginBottom:22 }}>
                  <div style={{ fontSize:11, fontWeight:700, color:lc, letterSpacing:"0.06em", marginBottom:6, textTransform:"uppercase" }}>{block.head}</div>
                  <pre style={{ fontSize:12, color:"var(--app-text)", lineHeight:1.8, whiteSpace:"pre-wrap", margin:0, fontFamily:"-apple-system,'SF Pro Text',sans-serif" }}>{reflow(block.body)}</pre>
                </div>
              ))}

              {tab === "pseudo" && (
                <div>
                  <div style={{ fontSize:11, fontWeight:600, color:"var(--app-muted)", letterSpacing:"0.08em", marginBottom:12, textTransform:"uppercase" }}>Algorithm — read this, then write the code</div>
                  <pre style={{ fontSize:12, color:"var(--app-text)", lineHeight:2, whiteSpace:"pre-wrap", margin:0, fontFamily:"'SF Mono',Menlo,monospace", background:"var(--app-panel)", border:"1px solid var(--app-line)", borderRadius:8, padding:"16px" }}>{lesson.pseudo}</pre>
                  <div style={{ marginTop:14, padding:"10px 14px", background:`color-mix(in srgb, ${lc} 5%, transparent)`, border:`1px solid color-mix(in srgb, ${lc} 15%, transparent)`, borderRadius:6, fontSize:11, color:"var(--app-muted)", lineHeight:1.6 }}>
                    Each <span style={{ color:lc, fontFamily:"monospace" }}>___</span> in the code tab corresponds to a line or expression in this pseudocode. Match them up.
                  </div>
                </div>
              )}

              {tab === "code" && (
                <div>
                  <div style={{ fontSize:11, fontWeight:600, color:"var(--app-muted)", letterSpacing:"0.08em", marginBottom:12, textTransform:"uppercase" }}>
                    {lesson.isVector ? "Test vectors" : "Input matrix"}
                  </div>
                  {lesson.isVector ? (
                    <div style={{ fontSize:12, color:"var(--app-text)", fontFamily:"'SF Mono',Menlo,monospace", lineHeight:2 }}>
                      <div>v = [3, 4]</div>
                      <div>v = [1, 2, 2]</div>
                      <div>v = [0, 0] ← should return null</div>
                    </div>
                  ) : (
                    <MatrixInput
                      key={matrixInputKey}
                      matrix={customMatrix}
                      onChange={setCustomMatrix}
                      onReset={() => {
                        const d = (lesson.testMatrix || [[2,1,-1],[4,3,1],[-2,1,5]]).map(r=>[...r]);
                        setCustomMatrix(d);
                        setMatrixInputKey(k => k + 1);
                      }}
                    />
                  )}
                  <div style={{ marginTop:14, fontSize:11, color:"var(--app-muted)", lineHeight:1.6 }}>
                    {lesson.isVector
                      ? "Run checks your function on all three."
                      : hasSteps
                        ? <>Edit this matrix, then <span style={{ color:"var(--app-chart-purple)" }}>Step Through</span> shows the method on it. Run checks your code on fixed examples.</>
                        : "This matrix is for Visualize Matrix, at the bottom right. Run checks your code on fixed examples."
                    }
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ── CENTER: Editor ── */}
          <div style={{ flex:1, display:"flex", flexDirection:"column", background:"var(--app-panel)", overflow:"hidden" }}>
            {/* Toolbar */}
            <div style={{ minHeight:42, background:"var(--app-sunk)", borderBottom:"1px solid var(--app-line)", display:"flex", flexWrap:"wrap", alignItems:"center", padding:"6px 14px", gap:8, flexShrink:0, whiteSpace:"nowrap" }}>
              <button onClick={handleRun} disabled={running} style={{ height:26, padding:"0 16px", borderRadius:5, background:isComplete?"color-mix(in srgb, var(--app-chart-green) 14%, transparent)":"color-mix(in srgb, var(--app-chart-blue) 14%, transparent)", border:`1px solid ${isComplete?"color-mix(in srgb, var(--app-chart-green) 45%, transparent)":"var(--app-chart-blue)"}`, color:isComplete?"var(--app-chart-green)":langColor, fontSize:11, fontWeight:600, cursor:running?"default":"pointer", fontFamily:"inherit", letterSpacing:0.3, display:"flex", alignItems:"center", gap:6, opacity:running?0.6:1 }}>
                {running ? <span style={{ fontSize:10 }}>⟳</span> : <span style={{ fontSize:9 }}>▶</span>}
                {running ? "Running…" : "Run"}
              </button>

              <button onClick={handleStartOver} style={{ whiteSpace:"nowrap", height:26, padding:"0 12px", borderRadius:5, background:"transparent", border:"1px solid var(--app-line)", color:"var(--app-muted)", fontSize:11, cursor:"pointer", fontFamily:"inherit" }}>
                Start over
              </button>

              <button onClick={handleTrace} disabled={!hasSteps} title={hasSteps ? "" : "For lessons 4 to 7, which take many steps"} style={{ height:26, padding:"0 12px", borderRadius:5, background:"transparent", border:"1px solid color-mix(in srgb, var(--app-chart-purple) 45%, transparent)", color:"var(--app-chart-purple)", fontSize:11, cursor:!hasSteps ? "default" : "pointer", fontFamily:"inherit", letterSpacing:0.2, opacity:!hasSteps ? 0.3 : 1 }}>
                Step Through
              </button>

              {isComplete && (
                <span style={{ marginLeft:4, fontSize:11, color:"var(--app-chart-green)", background:"color-mix(in srgb, var(--app-chart-green) 14%, transparent)", border:"1px solid color-mix(in srgb, var(--app-chart-green) 45%, transparent)", borderRadius:4, padding:"3px 10px" }}>✓ Solved</span>
              )}

              {/* Language selector */}
              <div style={{ marginLeft:"auto", display:"flex", gap:4 }}>
                {[["js","JS"],["python","Python"],["matlab","MATLAB"]].map(([id,label]) => (
                  <button key={id} onClick={() => { setLang(id); }} style={{ height:22, padding:"0 8px", borderRadius:4, background:lang===id?"var(--app-sunk)":"transparent", border:`1px solid ${lang===id?LANG_COLORS[id]:"var(--app-line)"}`, color:lang===id?LANG_COLORS[id]:"var(--app-muted)", fontSize:10, fontWeight:lang===id?700:400, cursor:"pointer", fontFamily:"inherit", letterSpacing:0.3 }}>
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <ExerciseGuide
              key={attempt}
              guide={guides[lessonIdx]}
              lang={lang}
              answer={answerText(currentBlanks, currentSolutions)}
              tried={tried}
              passed={Boolean(runResult?.testResult?.ok)}
              solved={isComplete}
              onUseAnswer={handleReveal}
            />

            <div style={{ flex:1, minHeight:0 }}>
              <Editor
                height="100%"
                language={lang === "js" ? "javascript" : lang === "python" ? "python" : "openmat"}
                value={currentCode}
                onChange={(v) => setCurrentCode(v ?? "")}
                theme={isDark ? "open-calc-dark" : "open-calc-light"}
                beforeMount={setupOpenCalcMonaco}
                onMount={(editor) => { editorRef.current = editor }}
                options={{
                  fontSize: 13,
                  lineHeight: 20,
                  fontFamily: '"Fira Code", "JetBrains Mono", "SF Mono", monospace',
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  padding: { top: 12, bottom: 12 },
                  tabSize: 2,
                  wordWrap: "on",
                  renderWhitespace: "none",
                  overviewRulerLanes: 0,
                  automaticLayout: true,
                }}
              />
            </div>
          </div>

          {/* ── RIGHT: Results + Trace ── */}
          <div style={{ width:"24%", maxWidth:300, background:"var(--app-sunk)", borderLeft:"1px solid var(--app-line)", display:"flex", flexDirection:"column", overflow:"hidden", flexShrink:0 }}>
            <div style={{ padding:"14px 16px", borderBottom:"1px solid var(--app-line)", flexShrink:0, maxHeight:"60%", overflowY:"auto" }}>
              <div style={{ fontSize:10, fontWeight:600, color:"var(--app-muted)", letterSpacing:"0.1em", textTransform:"uppercase", marginBottom:10 }}>Test Results</div>

              <RunReport
                why={guides[lessonIdx].why}
                result={runResult}
                running={running}
                idle="Read “What you need to know”, fill in the ___ blanks, then press Run."
              >
                {Array.isArray(runResult?.testResult?.result?.[0]) && (
                  <div><h4>Your first result</h4><MatDisplay M={runResult.testResult.result} small /></div>
                )}
              </RunReport>
            </div>

            {/* Execution trace */}
            {traceSteps.length > 0 ? (
              <div style={{ flex:1, overflow:"hidden", display:"flex", flexDirection:"column" }}>
                <div style={{ padding:"10px 16px", borderBottom:"1px solid var(--app-line)", display:"flex", alignItems:"center", justifyContent:"space-between", flexShrink:0 }}>
                  <div style={{ fontSize:10, fontWeight:600, color:"var(--app-muted)", letterSpacing:"0.1em", textTransform:"uppercase" }}>Execution Trace</div>
                  <span style={{ fontSize:11, color:"var(--app-muted)" }}>{traceIdx+1} / {traceSteps.length}</span>
                </div>

                <div style={{ padding:"10px 16px", borderBottom:"1px solid var(--app-line)", display:"flex", gap:6, alignItems:"center", flexShrink:0 }}>
                  {[["«",()=>setTraceIdx(0)],["‹",()=>setTraceIdx(i=>Math.max(0,i-1))],["›",()=>setTraceIdx(i=>Math.min(traceSteps.length-1,i+1))],["»",()=>setTraceIdx(traceSteps.length-1)]].map(([label,action],i) => (
                    <button key={i} onClick={action} style={{ width:28, height:26, borderRadius:5, background:"var(--app-sunk)", border:"1px solid var(--app-line)", color:"var(--app-muted)", fontSize:13, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>{label}</button>
                  ))}
                  <input type="range" min={0} max={traceSteps.length-1} value={traceIdx} onChange={(e)=>setTraceIdx(+e.target.value)} style={{ flex:1, accentColor:lc }} />
                </div>

                {cur && (
                  <div style={{ flex:1, overflowY:"auto", padding:"12px 16px" }}>
                    <div style={{ background:"var(--app-panel)", border:`1px solid color-mix(in srgb, ${lc} 13%, transparent)`, borderLeft:`3px solid ${lc}`, borderRadius:"0 6px 6px 0", padding:"10px 12px", marginBottom:12 }}>
                      <div style={{ fontSize:11, color:"var(--app-muted)", lineHeight:1.6, marginBottom:6 }}>{cur.note}</div>
                      {cur.code && <div style={{ fontFamily:"'SF Mono',Menlo,monospace", fontSize:11, color:lc }}>{cur.code}</div>}
                    </div>
                    <div style={{ fontSize:10, color:"var(--app-muted)", marginBottom:8, letterSpacing:"0.06em", textTransform:"uppercase" }}>Matrix after this step</div>
                    <MatDisplay M={cur.matrix} small augAt={lessonIdx === 6 ? customMatrix.length : cur.augAt} />
                  </div>
                )}
              </div>
            ) : (
              <div style={{ flex:1, display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}>
                <div style={{ textAlign:"center" }}>
                  <div style={{ fontSize:28, marginBottom:10, opacity:0.2 }}>⌥</div>
                  <div style={{ fontSize:11, color:"var(--app-muted)", lineHeight:1.7 }}>{!hasSteps ? "Step Through is for lessons 4 to 7, which work through a whole matrix." : "Press Step Through to watch the whole method on your matrix."}</div>
                </div>
              </div>
            )}

            {/* ── Visualizer ── */}
            <div style={{ borderTop:"1px solid var(--app-line)", flexShrink:0 }}>
              <button onClick={() => setShowViz(v => !v)} style={{ width:"100%", padding:"9px 16px", background:"transparent", border:"none", borderBottom:showViz?"1px solid var(--app-line)":"none", color:"var(--app-muted)", fontSize:10, fontWeight:600, cursor:"pointer", fontFamily:"inherit", letterSpacing:"0.08em", textTransform:"uppercase", textAlign:"left", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                Visualize Matrix
                <span style={{ fontSize:12, color:"var(--app-muted)" }}>{showViz ? "▲" : "▼"}</span>
              </button>
              {showViz && !lesson.isVector && (
                <div style={{ padding:"12px", overflowY:"auto", maxHeight:420 }}>
                  <MatrixVisualizer matrix={customMatrix} color={lc} lessonId={lessonIdx} />
                  {customMatrix.length === 2 && (
                    <div style={{ marginTop:12 }}>
                      <EigenExplorer matrix={customMatrix} />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
