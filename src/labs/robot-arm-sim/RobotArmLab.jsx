import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import Editor from "@monaco-editor/react";
import { getPyodide } from "../../utils/pyodideRuntime.js";
import { useEditorTheme } from "../../hooks/useEditorTheme.js";
import { chartColor, tint } from "../../utils/themeTokens.js";
import TutorPanel from "../../components/tutor/TutorPanel.jsx";
import { Arm3DCanvas } from './Arm3DCanvas.jsx'
import { IntroModal } from './IntroModal.jsx'
import { Teach2DPanel, TeachPendantPanel } from './TeachPanels.jsx'
import { drawArm, drawAxes, drawBackground, drawBase, drawHUD, drawSceneObjects, drawTarget, jointColor } from './draw2d.js'
import { checkCollisions, checkCollisions3d, fk, fk3d } from './kinematics.js'
import { MISSIONS } from './lessons/missions.js'
import { generateMatlabText, runCode, runMatlabReal, runPythonReal } from './runCode.js'

// ================================================================
//  MAIN COMPONENT
// ================================================================
export default function RobotArmLab({ onBack }) {
  const editorTheme = useEditorTheme();
  const [mIdx, setMIdx] = useState(0);
  const [rightTab, setRightTab] = useState("python");
  const [code, setCode] = useState(MISSIONS[0].starterCode);
  const [matlabCode, setMatlabCode] = useState(MISSIONS[0].matlabStarterCode);
  const [angles, setAngles] = useState(Array(MISSIONS[0].numJoints).fill(0));
  const [targetAngles, setTargetAngles] = useState(null);
  const [consoleLines, setConsoleLines] = useState([]);
  const [codeError, setCodeError] = useState(null);
  const [hasRun, setHasRun] = useState(false);
  const [won, setWon] = useState(false);
  const [completed, setCompleted] = useState(()=>{
    try{return JSON.parse(localStorage.getItem("rfl-completed-v2")||"[]");}catch{return [];}
  });
  const [tutPage, setTutPage] = useState(0);
  const [matStep, setMatStep] = useState(null);
  const [playback, setPlayback] = useState({ active:false, frame:0, frames:45, start:null, end:null });
  const [showIntro, setShowIntro] = useState(() => !localStorage.getItem("rfl-intro-seen"));
  const [pyLoading, setPyLoading] = useState(false);
  const [showTutor, setShowTutor] = useState(false);

  // ── 3D Teach Pendant state ──────────────────────────────────────
  const [teachAngles, setTeachAngles] = useState([0,-30,60,0,-30,0]);
  const [waypoints,   setWaypoints]   = useState([]);
  const [teachPlaying, setTeachPlaying] = useState(false);
  const [teachPlayIdx, setTeachPlayIdx] = useState(-1);

  // ── 2D Teach Pendant state ──────────────────────────────────────
  const [teach2dAngles, setTeach2dAngles] = useState(null); // null = follow main angles
  const [teach2dWaypoints, setTeach2dWaypoints] = useState([]);
  const [teach2dPlaying, setTeach2dPlaying] = useState(false);
  const [teach2dPlayIdx, setTeach2dPlayIdx] = useState(-1);
  const teach2dPlayRef = useRef(null);

  const rafRef       = useRef(null);
  const canvasRef    = useRef(null);
  const teachPlayRef = useRef(null);
  const SC = 0.78;

  const mission = MISSIONS[mIdx];
  const isUnlocked = () => true; // all missions open — no device-lock dependency

  useEffect(()=>{
    const m = MISSIONS[mIdx];
    setCode(m.starterCode);
    setMatlabCode(m.matlabStarterCode);
    setConsoleLines([]); setCodeError(null); setHasRun(false);
    setWon(false); setTutPage(0); setMatStep(null);
    setTargetAngles(null);
    setTeach2dAngles(null);
    setTeach2dWaypoints([]);
    setTeach2dPlaying(false);
    setTeach2dPlayIdx(-1);
    stopPlayback();
    if (m.type === "3d") {
      setAngles([0, -30, 60, 0, -30, 0]);
    } else {
      const {angles:a} = runCode(m.starterCode, m.numJoints);
      setAngles(a || Array(m.numJoints).fill(0));
    }
  }, [mIdx]);

  const stopPlayback = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setPlayback(p=>({...p, active:false}));
  };

  useEffect(()=>{
    if (!playback.active || !playback.start || !playback.end) return;
    const step = () => {
      setPlayback(p=>{
        if (!p.active) return p;
        const nextFrame = p.frame + 1;
        const t = nextFrame / p.frames;
        const lerped = p.start.map((s,i)=>s+(p.end[i]-s)*t);
        setAngles(lerped);
        if (nextFrame >= p.frames) {
          setAngles([...p.end]);
          return {...p, active:false, frame:p.frames};
        }
        rafRef.current = requestAnimationFrame(step);
        return {...p, frame:nextFrame};
      });
    };
    rafRef.current = requestAnimationFrame(step);
    return () => { if(rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [playback.active]);

  const is3D = mission.type === "3d";
  const joints = is3D ? [] : fk(angles, mission.lengths);
  const tip = is3D ? { x:0, y:0, M:[[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]] } : joints[joints.length-1];
  const tipAngle = is3D ? 0 : (Math.atan2(tip.M[1][0], tip.M[0][0])*180)/Math.PI;

  // 3D end-effector position derived from fk3d
  const tip3D = useMemo(()=>{
    if (!is3D) return null;
    const frames = fk3d(angles.length===6 ? angles : [0,0,0,0,0,0]);
    const M = frames[frames.length-1];
    return { x: M[0][3], y: M[1][3], z: M[2][3] };
  }, [is3D, angles]);

  useEffect(()=>{
    if (is3D) {
      if (!tip3D || !mission.target3d) return;
      const [tx,ty,tz] = mission.target3d;
      const dist = Math.sqrt((tip3D.x-tx)**2+(tip3D.y-ty)**2+(tip3D.z-tz)**2);
      setWon(dist < mission.target3dTol);
    } else {
      const dx=tip.x-mission.targetX, dy=tip.y-mission.targetY;
      const posOk = Math.sqrt(dx*dx+dy*dy)<mission.tolerance;
      if (mission.targetAngle!==null && mission.angleTolerance) {
        let d=Math.abs(tipAngle-mission.targetAngle); while(d>180) d=Math.abs(d-360);
        setWon(posOk && d<mission.angleTolerance);
      } else setWon(posOk);
    }
  }, [tip,tip3D,tipAngle,mission,is3D]);

  useEffect(()=>{
    if (won && !completed.includes(mIdx)) {
      const n=[...completed,mIdx]; setCompleted(n);
      localStorage.setItem("rfl-completed-v2",JSON.stringify(n));
    }
  }, [won]);

  const handleRun = useCallback(async ()=>{
    const isMatlab = rightTab === "matlab";
    let runResult;
    if (isMatlab) {
      runResult = runMatlabReal(matlabCode, mission.numJoints);
    } else {
      setPyLoading(true);
      runResult = await runPythonReal(code, mission.numJoints);
      setPyLoading(false);
    }
    const {angles:a, output, error} = runResult;
    setHasRun(true); setCodeError(error);
    const extra = [];
    if (a) {
      setTargetAngles(a);
      if (is3D) {
        // 3D FK analysis
        const frames = fk3d(a);
        const M = frames[frames.length-1];
        const ex=M[0][3], ey=M[1][3], ez=M[2][3];
        extra.push(`→ end-effector: x=${ex.toFixed(1)}  y=${ey.toFixed(1)}  z=${ez.toFixed(1)} mm`);
        if (mission.target3d) {
          const [tx,ty,tz] = mission.target3d;
          const dist = Math.sqrt((ex-tx)**2+(ey-ty)**2+(ez-tz)**2);
          extra.push(`→ target: (${tx}, ${ty}, ${tz}) mm`);
          extra.push(`→ distance to target: ${dist.toFixed(1)} mm  ${dist<mission.target3dTol?"✓":"✗"}`);
        }
        // Show the X-axis and Z-axis of tool frame
        extra.push(`→ tool X-axis: [${M[0][0].toFixed(3)}, ${M[1][0].toFixed(3)}, ${M[2][0].toFixed(3)}]`);
        extra.push(`→ tool Z-axis: [${M[0][2].toFixed(3)}, ${M[1][2].toFixed(3)}, ${M[2][2].toFixed(3)}]`);
        if (mission.obstacles3d) {
          const c3 = checkCollisions3d(frames, mission.obstacles3d);
          if (c3.length > 0) c3.forEach(msg => extra.push(msg));
          else extra.push("✓ No obstacle collisions in this configuration");
        }
        setAngles([...a]);
      } else {
        const j2=fk(a,mission.lengths), t2=j2[j2.length-1];
        const dx=t2.x-mission.targetX, dy=t2.y-mission.targetY;
        const dist=Math.sqrt(dx*dx+dy*dy);
        const ang=(Math.atan2(t2.M[1][0],t2.M[0][0])*180)/Math.PI;
        extra.push(`→ tip: (${t2.x.toFixed(2)}, ${t2.y.toFixed(2)}) mm`);
        extra.push(`→ distance to target: ${dist.toFixed(2)} mm  ${dist<mission.tolerance?"✓":"✗"}`);
        if (mission.targetAngle!==null) {
          let d=Math.abs(ang-mission.targetAngle); while(d>180) d=Math.abs(d-360);
          extra.push(`→ gripper angle: ${ang.toFixed(2)}°  (target: ${mission.targetAngle}°)  ${d<(mission.angleTolerance||15)?"✓":"✗"}`);
        }
        // Collision check for obstacle missions
        if (mission.obstacles) {
          const collisions = checkCollisions(j2, mission.obstacles);
          if (collisions.length > 0) {
            collisions.forEach(msg => extra.push(msg));
          } else {
            extra.push("✓ No collisions detected");
          }
        }
        const startA=[...angles];
        setPlayback({ active:true, frame:0, frames:45, start:startA, end:a });
      }
    }
    setConsoleLines([...output, ...extra]);
  }, [code, matlabCode, rightTab, mission, angles, is3D]);

  const handleStep = useCallback(()=>{
    if (!targetAngles) return;
    const total=45;
    setPlayback(p=>{
      const nextFrame = Math.min(p.frame+3, total);
      const t = nextFrame/total;
      const start = p.start || [...angles];
      const lerped = start.map((s,i)=>s+(targetAngles[i]-s)*t);
      setAngles(lerped);
      if (nextFrame>=total) setAngles([...targetAngles]);
      return {...p, active:false, frame:nextFrame, start, end:targetAngles};
    });
  }, [targetAngles, angles]);

  const handleReset = useCallback(()=>{
    stopPlayback();
    if (is3D) {
      setAngles([0, -30, 60, 0, -30, 0]);
    } else {
      const {angles:a}=runCode(mission.starterCode, mission.numJoints);
      setAngles(a||Array(mission.numJoints).fill(0));
    }
    setCode(mission.starterCode);
    setMatlabCode(mission.matlabStarterCode);
    setConsoleLines([]); setCodeError(null); setHasRun(false); setTargetAngles(null);
  }, [mission, is3D]);

  const makeKeyDownHandler = (setter, getCode) => (e) => {
    if ((e.ctrlKey||e.metaKey)&&e.key==="Enter"){e.preventDefault();handleRun();}
    if (e.key==="Tab"){
      e.preventDefault();
      const ta=e.target, s=ta.selectionStart, end=ta.selectionEnd;
      const n=getCode().slice(0,s)+"    "+getCode().slice(end); setter(n);
      requestAnimationFrame(()=>{ta.selectionStart=ta.selectionEnd=s+4;});
    }
  };

  const handleKeyDown = useCallback(makeKeyDownHandler(setCode, ()=>code), [handleRun,code]);
  const handleMatlabKeyDown = useCallback(makeKeyDownHandler(setMatlabCode, ()=>matlabCode), [handleRun,matlabCode]);

  useEffect(()=>{
    if (is3D) return; // 3D missions use Arm3DCanvas, not the 2D canvas
    const canvas=canvasRef.current; if(!canvas) return;
    const ctx=canvas.getContext("2d");
    const W=canvas.width, H=canvas.height;
    ctx.clearRect(0,0,W,H);
    const ox=W/2, oy=H*0.6;
    drawBackground(ctx,W,H);
    drawAxes(ctx,W,H,ox,oy);
    drawSceneObjects(ctx,W,H,ox,oy,SC,mission.scene,mission,won);
    drawTarget(ctx,ox,oy,SC,mission,won);
    drawBase(ctx,ox,oy);
    drawArm(ctx,joints,SC,ox,oy,won,matStep);
    drawHUD(ctx,W,H,tip,tipAngle,mission,won);
    // Draw teach2d waypoint dots when in teach2d mode
    if (rightTab==="teach2d" && teach2dWaypoints.length>0) {
      teach2dWaypoints.forEach((wp,i)=>{
        const j=fk(wp,mission.lengths), t=j[j.length-1];
        const bx=ox+t.x*SC, by=oy-t.y*SC;
        const isHl = i===teach2dPlayIdx;
        ctx.beginPath(); ctx.arc(bx,by,isHl?7:4.5,0,Math.PI*2);
        ctx.fillStyle=isHl?"#10b981":"#00c2a8cc";
        ctx.fill();
        ctx.fillStyle="#e8f4ff"; ctx.font="bold 8px monospace";
        ctx.textAlign="center"; ctx.fillText(`P${i+1}`,bx,by-9); ctx.textAlign="left";
        if (i<teach2dWaypoints.length-1) {
          const wp2=teach2dWaypoints[i+1], j2=fk(wp2,mission.lengths), t2=j2[j2.length-1];
          ctx.beginPath(); ctx.moveTo(bx,by); ctx.lineTo(ox+t2.x*SC,oy-t2.y*SC);
          ctx.strokeStyle="#00c2a866"; ctx.lineWidth=1.5; ctx.setLineDash([3,3]); ctx.stroke(); ctx.setLineDash([]);
        }
      });
    }
  }, [is3D,joints,tip,tipAngle,won,mission,matStep,rightTab,teach2dWaypoints,teach2dPlayIdx]);

  // Pre-warm Pyodide so first run is faster
  useEffect(() => { getPyodide().catch(()=>{}); }, []);

  // ── Teach Pendant playback ──────────────────────────────────────
  const handleTeachPlay = useCallback(() => {
    if (waypoints.length < 2) return;
    const wps = waypoints; // snapshot at call time
    let idx = 0, frame = 0;
    const FRAMES = 60;
    setTeachPlaying(true);
    setTeachPlayIdx(0);
    setTeachAngles([...wps[0]]);

    const step = () => {
      frame++;
      const t = Math.min(frame / FRAMES, 1);
      const from = wps[idx], to = wps[idx+1];
      setTeachAngles(from.map((a,j) => a + (to[j]-a)*t));
      if (t >= 1) {
        idx++;  frame = 0;
        setTeachPlayIdx(idx);
        if (idx >= wps.length-1) {
          setTeachAngles([...wps[wps.length-1]]);
          setTeachPlaying(false);
          setTeachPlayIdx(-1);
          return;
        }
      }
      teachPlayRef.current = requestAnimationFrame(step);
    };
    teachPlayRef.current = requestAnimationFrame(step);
  }, [waypoints]);

  const handleTeachStop = useCallback(() => {
    if (teachPlayRef.current) cancelAnimationFrame(teachPlayRef.current);
    setTeachPlaying(false);
    setTeachPlayIdx(-1);
  }, []);

  // Cleanup teach playback on unmount
  useEffect(() => () => { if (teachPlayRef.current) cancelAnimationFrame(teachPlayRef.current); }, []);

  // ── 2D Teach Pendant play/stop ─────────────────────────────────
  const handleTeach2dPlay = useCallback(() => {
    if (teach2dWaypoints.length < 2) return;
    const wps = teach2dWaypoints;
    let idx = 0, frame = 0;
    const FRAMES = 60;
    setTeach2dPlaying(true);
    setTeach2dPlayIdx(0);
    setAngles([...wps[0]]);

    const step = () => {
      frame++;
      const t = Math.min(frame / FRAMES, 1);
      const from = wps[idx], to = wps[idx+1];
      setAngles(from.map((a,j) => a + (to[j]-a)*t));
      if (t >= 1) {
        idx++;  frame = 0;
        setTeach2dPlayIdx(idx);
        if (idx >= wps.length-1) {
          setAngles([...wps[wps.length-1]]);
          setTeach2dPlaying(false);
          setTeach2dPlayIdx(-1);
          return;
        }
      }
      teach2dPlayRef.current = requestAnimationFrame(step);
    };
    teach2dPlayRef.current = requestAnimationFrame(step);
  }, [teach2dWaypoints]);

  const handleTeach2dStop = useCallback(() => {
    if (teach2dPlayRef.current) cancelAnimationFrame(teach2dPlayRef.current);
    setTeach2dPlaying(false);
    setTeach2dPlayIdx(-1);
  }, []);

  useEffect(() => () => { if (teach2dPlayRef.current) cancelAnimationFrame(teach2dPlayRef.current); }, []);

  const langNote = rightTab === "matlab"
    ? `CURRENT LANGUAGE: MATLAB\nThe user is writing MATLAB code. Use MATLAB syntax ONLY in all examples and suggestions.\nMATLAB: use deg2rad(), rad2deg(), fprintf('val = %.2f', x), disp(x), % for comments, ^ for power, semicolons (;) suppress output.\nNEVER suggest Python syntax (print, degrees, radians, **, #) when in MATLAB mode.`
    : `CURRENT LANGUAGE: Python\nThe user is writing Python code. Use Python syntax ONLY in all examples and suggestions.\nPython: use print(), degrees(), radians(), from math import *, ** for power, # for comments.\nNEVER suggest MATLAB syntax (fprintf, disp, deg2rad, rad2deg, ^, %) when in Python mode.`;

  const tutorContext = useMemo(() => ({
    title: `Robot Arm Simulator — Mission ${mission.id}: ${mission.title}`,
    summary: `${mission.tagline} (${mission.numJoints}-joint arm${mission.lengths ? `, lengths: ${mission.lengths.join(", ")} mm` : ", 6-DOF 3D"})`,
    activeCode: rightTab === "matlab" ? matlabCode : code,
    output: consoleLines.join("\n"),
    lastRunStatus: codeError ? "error" : hasRun ? "success" : "not run",
    lastRunSource: rightTab === "matlab" ? "MATLAB (OpenMat engine)" : "Python (Pyodide)",
    docsExcerpt: `${langNote}\n\nMISSION THEORY:\n${mission.tutorial.map(t => `## ${t.heading}\n${t.body}`).join("\n\n")}`,
  }), [mission, rightTab, code, matlabCode, consoleLines, codeError, hasRun, langNote]);

  const matlabText = is3D ? "" : generateMatlabText(angles, mission.lengths, mission, matStep);
  const playProgress = playback.frames>0 ? Math.round((playback.frame/playback.frames)*100) : 0;

  const accent = chartColor(mission.hue);
  const runBtn = (
    <button onClick={handleRun} disabled={pyLoading} className={`
      ml-auto rounded-lg px-4 py-1.5 text-[11px] font-black uppercase tracking-widest transition-all cursor-pointer shadow-md
      ${pyLoading ? 'bg-app-line border-app-line-strong text-app-muted cursor-not-allowed opacity-70' : 'hover:scale-[1.02] active:scale-[0.98]'}
    `} style={!pyLoading ? {
      background: accent,
      color: 'var(--app-on-accent)',
      border: `2px solid ${accent}`
    } : {}}>
      {pyLoading ? "⏳ Loading Python…" : "▶ Run"}
    </button>
  );

  const consolePanel = (
    <div className="shrink-0 bg-app-bg p-4 min-h-[68px] max-h-[140px] overflow-y-auto border-t border-app-line shadow-inner">
      <div className="text-[9px] text-app-muted font-black tracking-widest uppercase mb-1">
        CONSOLE {pyLoading && <span className="text-app-accent ml-1">— loading Python runtime…</span>}
        {!hasRun && !pyLoading && <span className="text-app-muted ml-1">— press ▶ Run</span>}
      </div>
      {codeError && <div className="text-[11px] font-mono text-app-error mb-1">✗ {codeError}</div>}
      {consoleLines.map((line, i) => (
        <div key={i} className={`text-[11px] font-mono leading-relaxed ${
          line.startsWith("→") 
            ? (line.includes("✓") ? "text-app-ok" : line.includes("✗") ? "text-app-error" : "text-app-accent") 
            : "text-app-muted"
        }`}>
          {line.startsWith("→") ? line : `> ${line}`}
        </div>
      ))}
      {hasRun && !codeError && consoleLines.length === 0 && (
        <div className="text-[11px] text-app-muted font-mono">(add print(...) to see intermediate values)</div>
      )}
    </div>
  );

  return (
    <div className="w-full h-full bg-app-bg backdrop-blur-xl text-app-text font-mono flex flex-col overflow-hidden relative shadow-2xl rounded-2xl border border-app-line">
      {showIntro && (
        <IntroModal onClose={()=>{
          localStorage.setItem("rfl-intro-seen","1");
          setShowIntro(false);
        }}/>
      )}

      {/* ── HEADER ── */}
      <div className="bg-app-panel border-b border-app-line px-6 py-4 flex items-center gap-4 shrink-0 shadow-sm z-10 backdrop-blur-md transition-colors duration-500">
        {onBack && <>
          <button onClick={onBack} className="bg-transparent border-none text-app-muted hover:text-app-text cursor-pointer text-[11px] tracking-widest font-sans font-bold px-0 transition-colors uppercase">
            ✕ Close
          </button>
          <div className="w-px h-6 bg-app-line"/>
        </>}
        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-[22px] shrink-0 shadow-inner" style={{ background: tint(accent, 13) }}>
          🦾
        </div>
        <div>
          <div className="text-[16px] font-black tracking-wide text-app-text font-sans">Robot Arm Lab</div>
          <div className="text-[10px] text-app-muted tracking-[0.15em] uppercase font-bold mt-0.5">
            4×4 HOMOGENEOUS TRANSFORMS · FORWARD & INVERSE KINEMATICS
          </div>
        </div>
        
        <button onClick={()=>setShowIntro(true)} className="bg-transparent border border-app-line text-app-muted hover:bg-app-accent-soft rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide cursor-pointer transition-colors shadow-sm ml-4">
          ? Help
        </button>
        <button onClick={()=>setShowTutor(t=>!t)} className={`border rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide cursor-pointer transition-colors shadow-sm ${
          showTutor 
            ? 'bg-app-sunk border-app-ok text-app-ok'
            : 'bg-transparent border-app-line text-app-muted hover:bg-app-accent-soft'
        }`}>
          🤖 Tutor
        </button>

        <div className="ml-auto flex gap-1.5 flex-wrap items-center">
          {MISSIONS.map((m,i)=>{
            const unlocked=isUnlocked(i), done=completed.includes(i);
            return (
              <button key={i} onClick={()=>unlocked&&setMIdx(i)}
                title={!unlocked?`Complete Mission ${i-1} first`:`M${i}: ${m.title}`}
                className={`rounded-md px-2.5 py-1 text-[10px] font-bold font-sans tracking-wide transition-all flex items-center gap-1 border ${
                  i === mIdx 
                    ? 'shadow-sm' 
                    : unlocked 
                      ? 'bg-transparent border-app-line text-app-muted hover:bg-app-accent-soft hover:text-app-text cursor-pointer'
                      : 'bg-transparent border-app-line text-app-muted cursor-not-allowed opacity-50'
                }`}
                style={i === mIdx 
                  ? { background: accent, color: 'var(--app-on-accent)', border: `1px solid ${accent}` } 
                  : done && unlocked ? { borderColor: tint(chartColor(m.hue), 27), color: chartColor(m.hue), background: tint(chartColor(m.hue), 6) } : {}
                }
              >
                {done&&<span className="text-[8px]">✓</span>}
                {!unlocked&&<span className="text-[8px]">🔒</span>}
                M{i}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── MISSION BANNER ── */}
      <div className="bg-app-sunk border-b px-6 py-3 flex items-center justify-between gap-4 shrink-0 transition-colors duration-500 z-10" style={{ borderBottomColor: tint(accent, 27) }}>
        <div className="flex items-center gap-4 flex-wrap">
          <span className="text-[10px] font-black tracking-widest px-2.5 py-1 rounded shadow-sm" style={{ background: accent, color: 'var(--app-on-accent)' }}>
            {mission.badge.toUpperCase()}
          </span>
          <span className="text-[14px] font-bold text-app-text font-sans">{mission.title}</span>
          <span className="text-[12px] text-app-muted font-medium font-sans">— {mission.tagline}</span>
          {won&&<span className="text-[11px] font-bold text-app-ok bg-app-sunk border border-app-ok rounded-lg px-3 py-1 shadow-sm tracking-wide flex items-center gap-1.5 ml-2">
            <span>✓</span> Mission Complete!
          </span>}
        </div>
        {won&&mIdx<MISSIONS.length-1&&(
          <button onClick={()=>setMIdx(mIdx+1)} className="rounded-lg px-4 py-1.5 text-[11px] font-black uppercase tracking-widest transition-all cursor-pointer shadow-sm hover:scale-[1.02] active:scale-[0.98] border"
            style={{
              background: tint(chartColor(MISSIONS[mIdx+1].hue), 13),
              borderColor: tint(chartColor(MISSIONS[mIdx+1].hue), 33),
              color: chartColor(MISSIONS[mIdx+1].hue)
            }}>
            Next Mission →
          </button>
        )}
      </div>

      {/* ── BODY ── */}
      <div className="flex flex-1 min-h-0 overflow-hidden bg-app-panel">

        {/* LEFT: 2D canvas (2D missions) or 3D canvas (3D missions / teach3d tab) */}
        <div className="flex-[0_0_62%] flex flex-col border-r border-app-line min-h-0 overflow-hidden bg-app-panel">
          
          {/* 2D canvas — shown for 2D missions, hidden in teach3d mode or 3D missions */}
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden" style={{ display: (is3D||rightTab==="teach3d") ? "none" : "flex" }}>
            <div className="flex-1 relative min-h-0 overflow-hidden bg-app-bg shadow-inner">
              <canvas ref={canvasRef} width={620} height={520} className="w-full h-full block"/>
            </div>
            {/* Playback controls */}
            <div className="px-4 py-2 border-t border-app-line bg-app-sunk flex items-center gap-3 shrink-0 backdrop-blur-md">
              <button onClick={()=>{ if(playback.active){stopPlayback();}else if(targetAngles){setPlayback({active:true,frame:0,frames:45,start:[...angles],end:targetAngles});}}}
                disabled={!targetAngles}
                className={`rounded-md px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide transition-colors border shadow-sm ${
                  !targetAngles ? 'opacity-40 cursor-not-allowed bg-app-sunk border-app-line text-app-muted' 
                  : playback.active ? 'opacity-100 cursor-pointer text-app-on-accent' 
                  : 'opacity-100 cursor-pointer bg-app-panel border-app-line text-app-muted hover:bg-app-accent-soft'
                }`} style={playback.active && targetAngles ? { background: accent, borderColor: accent } : {}}>
                {playback.active?"⏸ Pause":"▶ Replay"}
              </button>
              <button onClick={handleStep} disabled={!targetAngles||playback.active}
                className={`rounded-md px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide transition-colors border shadow-sm bg-app-panel border-app-line text-app-muted ${
                  (!targetAngles||playback.active) ? 'opacity-40 cursor-not-allowed' : 'opacity-100 cursor-pointer hover:bg-app-accent-soft'
                }`}>
                ⏭ Step
              </button>
              <div className="flex-1 h-1.5 bg-app-line rounded-full overflow-hidden">
                {targetAngles&&<div className="h-full transition-all duration-100" style={{ width: `${playProgress}%`, background: accent }}/>}
              </div>
              <button onClick={handleReset} className="rounded-md px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide transition-colors border shadow-sm bg-app-panel border-app-line text-app-muted hover:bg-app-accent-soft cursor-pointer">
                ↺ Reset
              </button>
            </div>
          </div>

          {/* 3D canvas — shown for 3D missions OR teach3d tab */}
          <div className="flex-1 flex flex-col min-h-0 bg-app-bg shadow-inner" style={{ display: (is3D||rightTab==="teach3d") ? "flex" : "none" }}>
            <Arm3DCanvas
              angles={is3D && rightTab!=="teach3d" ? angles : teachAngles}
              waypoints={rightTab==="teach3d" ? waypoints : []}
              highlightWpIdx={rightTab==="teach3d" ? teachPlayIdx : -1}
              target3d={is3D && rightTab!=="teach3d" ? mission.target3d : null}
              target3dTol={is3D && rightTab!=="teach3d" ? mission.target3dTol : null}
              obstacles3d={is3D ? mission.obstacles3d : null}
            />
          </div>
        </div>

        {/* RIGHT: tabs */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden bg-app-panel">
          {/* Tab bar */}
          <div className="flex items-center bg-app-sunk border-b border-app-line shrink-0 px-2 overflow-x-auto scrollbar-hide">
            {[
              ["python","Python"],
              ["matlab","MATLAB"],
              ["theory","Theory"],
              ...(!is3D ? [["teach2d","2D Teach"]] : []),
              ["teach3d","3D Teach"],
            ].map(([id,label])=>(
              <button key={id} onClick={()=>setRightTab(id)} className={`
                border-none px-4 py-3 text-[10px] font-black uppercase tracking-[0.15em] cursor-pointer transition-all bg-transparent whitespace-nowrap
                ${rightTab===id ? 'text-app-text border-b-2' : 'text-app-muted hover:text-app-text border-b-2 border-transparent'}
              `} style={rightTab === id ? { borderBottomColor: id==="teach3d"||id==="teach2d" ? "var(--app-ok)" : accent } : {}}>
                {label}
              </button>
            ))}
          </div>

          {/* PYTHON TAB */}
          {rightTab==="python" && (
            <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-app-bg">
              <div className="flex items-center gap-3 px-4 py-2.5 bg-app-sunk border-b border-app-line shrink-0">
                <span className="text-[10px] font-bold tracking-wide text-app-muted flex-1 font-mono">
                  set <span className="text-app-accent font-black">joint_angles</span> = [...]  ·  Ctrl+Enter to run
                </span>
                {runBtn}
              </div>
              <div className="flex-1 min-h-0">
                <Editor
                  height="100%"
                  language="python"
                  value={code}
                  onChange={v=>setCode(v??'')}
                  {...editorTheme}
                  options={{
                    fontSize:13,lineHeight:22,
                    fontFamily:'"Fira Code","JetBrains Mono","SF Mono",monospace',
                    minimap:{enabled:false},scrollBeyondLastLine:false,
                    padding:{top:16,bottom:16},tabSize:4,wordWrap:'on',
                    renderWhitespace:'none',overviewRulerLanes:0,
                  }}
                />
              </div>
              {consolePanel}
            </div>
          )}

          {/* MATLAB TAB */}
          {rightTab==="matlab" && (
            <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-app-bg">
              {/* Editor header */}
              <div className="flex items-center gap-3 px-4 py-2.5 bg-app-sunk border-b border-app-line shrink-0">
                <span className="text-[10px] font-bold tracking-wide text-app-muted flex-1 font-mono">
                  set <span className="text-app-accent font-black">joint_angles</span> = [...]  ·  % comments · ^ for power
                </span>
                {runBtn}
              </div>
              {/* MATLAB code editor */}
              <div className="flex-[0_0_42%] min-h-0 border-b border-app-line">
                <Editor
                  height="100%"
                  language="openmat"
                  value={matlabCode}
                  onChange={v=>setMatlabCode(v??'')}
                  {...editorTheme}
                  options={{
                    fontSize:13,lineHeight:22,
                    fontFamily:'"Fira Code","JetBrains Mono","SF Mono",monospace',
                    minimap:{enabled:false},scrollBeyondLastLine:false,
                    padding:{top:16,bottom:16},tabSize:4,wordWrap:'on',
                    renderWhitespace:'none',overviewRulerLanes:0,
                  }}
                />
              </div>
              {/* Console */}
              {consolePanel}
              {/* Matrix view header */}
              <div className="flex items-center gap-2 px-3 py-1.5 bg-app-sunk border-y border-app-line shrink-0 flex-wrap">
                <span className="text-[9px] font-black uppercase tracking-widest text-app-muted mr-2">Matrix View:</span>
                <button onClick={()=>setMatStep(null)} className={`
                  px-2.5 py-1 text-[10px] font-bold rounded cursor-pointer transition-all border
                  ${matStep===null ? 'shadow-sm bg-app-sunk border-app-accent text-app-accent' : 'bg-transparent border-app-line text-app-muted hover:bg-app-accent-soft'}
                `}>All</button>
                {(mission.lengths||[]).map((_,i)=>(
                  <button key={i} onClick={()=>setMatStep(i+1)} className={`
                    px-2.5 py-1 text-[10px] font-bold rounded cursor-pointer transition-all border
                    ${matStep===i+1 ? 'shadow-sm' : 'bg-transparent border-app-line text-app-muted hover:bg-app-accent-soft'}
                  `} style={matStep===i+1 ? { background: tint(jointColor(i), 13), borderColor: tint(jointColor(i), 40), color: jointColor(i) } : {}}>
                    T_{Array.from({length:i+1},(_,k)=>k+1).join("..")}
                  </button>
                ))}
                <span className="text-[9px] text-app-muted ml-auto italic">live · updates with ▶ Run</span>
              </div>
              {/* Live matrix display */}
              <pre className="flex-1 m-0 p-4 bg-app-panel text-app-text text-[11px] leading-relaxed overflow-y-auto whitespace-pre min-h-0 font-medium">
                {matlabText}
              </pre>
            </div>
          )}

          {/* THEORY TAB */}
          {rightTab==="theory" && (
            <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-app-panel">
              <div className="flex items-center justify-between px-4 py-2.5 bg-app-sunk border-b border-app-line shrink-0">
                <div className="text-[10px] font-black tracking-[0.2em] uppercase text-app-muted">Theory</div>
                <div className="flex gap-1.5">
                  {mission.tutorial.map((_,i)=>(
                    <div key={i} onClick={()=>setTutPage(i)} className={`
                      w-2 h-2 rounded-full cursor-pointer transition-colors border
                    `} style={{
                      background: i === tutPage ? accent : 'transparent',
                      borderColor: i === tutPage ? accent : 'var(--app-line-strong)'
                    }}/>
                  ))}
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-8 scroll-smooth">
                <div className="text-[16px] font-black mb-4 leading-snug font-sans" style={{color:accent}}>
                  {mission.tutorial[tutPage].heading}
                </div>
                <pre className="text-[13px] text-app-text font-medium leading-relaxed whitespace-pre-wrap m-0 font-sans">
                  {mission.tutorial[tutPage].body}
                </pre>
              </div>
              <div className="px-4 py-3 border-t border-app-line flex justify-between items-center shrink-0 bg-app-bg">
                <button onClick={()=>setTutPage(p=>Math.max(0,p-1))} disabled={tutPage===0} className={`
                  bg-transparent border rounded-md px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide transition-colors
                  ${tutPage===0 ? 'border-app-line text-app-muted cursor-not-allowed' : 'border-app-line-strong text-app-muted hover:bg-app-accent-soft cursor-pointer'}
                `}>prev</button>
                <span className="text-[10px] font-bold text-app-muted">
                  {tutPage+1} / {mission.tutorial.length}
                </span>
                <button onClick={()=>setTutPage(p=>Math.min(mission.tutorial.length-1,p+1))}
                  disabled={tutPage===mission.tutorial.length-1} className={`
                  bg-transparent border rounded-md px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide transition-colors
                  ${tutPage===mission.tutorial.length-1 ? 'border-app-line text-app-muted cursor-not-allowed' : 'border-app-line-strong hover:bg-app-accent-soft cursor-pointer shadow-sm'}
                `} style={tutPage!==mission.tutorial.length-1 ? { color: accent, borderColor: tint(accent, 40) } : {}}>
                  next
                </button>
              </div>
            </div>
          )}

          {/* 2D TEACH TAB */}
          {rightTab==="teach2d" && !is3D && (
            <Teach2DPanel
              mission={mission}
              angles={angles}
              setAngles={setAngles}
              waypoints={teach2dWaypoints}
              setWaypoints={setTeach2dWaypoints}
              highlightWpIdx={teach2dPlayIdx}
              playing={teach2dPlaying}
              onPlay={handleTeach2dPlay}
              onStop={handleTeach2dStop}
            />
          )}

          {/* 3D TEACH TAB */}
          {rightTab==="teach3d" && (
            <TeachPendantPanel
              angles={teachAngles}
              setAngles={setTeachAngles}
              waypoints={waypoints}
              setWaypoints={setWaypoints}
              highlightWpIdx={teachPlayIdx}
              teachPlaying={teachPlaying}
              onPlay={handleTeachPlay}
              onStop={handleTeachStop}
            />
          )}

        </div>
      </div>
      {showTutor && <TutorPanel context={tutorContext} />}
    </div>
  );
}
