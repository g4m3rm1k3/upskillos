import { useState, useRef, useEffect, useCallback } from "react";
import { LAB_META, LABS } from './lessons/experiments.js'
import { GUIDES } from './lessons/guides.js'
import { registerLiveCalcs } from './liveCalcs.js'
import { STYLES } from './styles.js'

// ─────────────────────────────────────────────────────────────────
//  LINEAR REGRESSION
// ─────────────────────────────────────────────────────────────────
function linReg(xs, ys) {
  const n = Math.min(xs.length, ys.length);
  const xm = xs.slice(0,n).reduce((a,b)=>a+b,0)/n;
  const ym = ys.slice(0,n).reduce((a,b)=>a+b,0)/n;
  let num=0, den=0;
  for (let i=0;i<n;i++) { num+=(xs[i]-xm)*(ys[i]-ym); den+=(xs[i]-xm)**2; }
  const slope = den>0 ? num/den : 0;
  const intercept = ym - slope*xm;
  const ss_res = ys.slice(0,n).reduce((s,y,i)=>s+(y-(slope*xs[i]+intercept))**2, 0);
  const ss_tot = ys.slice(0,n).reduce((s,y)=>s+(y-ym)**2, 0);
  const r2 = ss_tot>0 ? 1-ss_res/ss_tot : 1;
  return { slope, intercept, r2 };
}

// ─────────────────────────────────────────────────────────────────
//  MAIN COMPONENT
// ─────────────────────────────────────────────────────────────────
export default function PhysicsLab({ onClose }) {
  const [labIdx,   setLabIdx]   = useState(0);
  const [panel,    setPanel]    = useState("theory");
  const [state,    setState]    = useState(() => LABS[0].initState());
  const [running,  setRunning]  = useState(false);
  const [dataRows, setDataRows] = useState([]);
  const [stepIdx,  setStepIdx]  = useState(0);
  const [regResult,setRegResult]= useState(null);

  const canvasRef  = useRef(null);
  const plotRef    = useRef(null);
  const animRef    = useRef(null);
  const stateRef   = useRef(state);
  const runningRef = useRef(running);
  const lastTimeRef= useRef(null);

  const lab = LABS[labIdx];
  stateRef.current  = state;
  runningRef.current= running;

  // ── Inject CSS once ──────────────────────────────────────────
  useEffect(() => {
    let el = document.getElementById("physlab-styles");
    if (!el) {
      el = document.createElement("style");
      el.id = "physlab-styles";
      document.head.appendChild(el);
    }
    el.textContent = STYLES;
    registerLiveCalcs();
    return () => { document.getElementById("physlab-styles")?.remove(); delete window.PLLIVE; };
  }, []);

  // ── Canvas sizing ────────────────────────────────────────────
  const sizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const wrap = canvas.parentElement;
    if (!wrap) return;
    const { width, height } = wrap.getBoundingClientRect();
    if (width > 0 && height > 0) {
      canvas.width  = width;
      canvas.height = height;
    }
  }, []);

  // ── Draw one frame ───────────────────────────────────────────
  const draw = useCallback((dt = 0) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    sizeCanvas();
    const ctx = canvas.getContext("2d");
    lab.drawApparatus(ctx, canvas.width, canvas.height, stateRef.current, runningRef.current, dt);
  }, [lab, sizeCanvas]);

  // ── Animation loop ───────────────────────────────────────────
  useEffect(() => {
    if (running) {
      lastTimeRef.current = null;
      const loop = (ts) => {
        if (!runningRef.current) return;
        const dt = lastTimeRef.current ? Math.min((ts - lastTimeRef.current) / 1000, 0.05) : 0.016;
        lastTimeRef.current = ts;
        // Mutate stateRef directly for animation (avoid React batching overhead)
        lab.drawApparatus(canvasRef.current?.getContext("2d"), canvasRef.current?.width || 800, canvasRef.current?.height || 500, stateRef.current, true, dt);
        animRef.current = requestAnimationFrame(loop);
      };
      animRef.current = requestAnimationFrame(loop);
    } else {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      draw(0);
    }
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, [running, draw, lab]);

  // Draw on state change (when not animating)
  useEffect(() => { if (!running) draw(0); }, [state, draw, running]);

  // Resize observer
  useEffect(() => {
    const obs = new ResizeObserver(() => { sizeCanvas(); if (!running) draw(0); });
    if (canvasRef.current?.parentElement) obs.observe(canvasRef.current.parentElement);
    return () => obs.disconnect();
  }, [sizeCanvas, draw, running]);

  // ── Switch lab ───────────────────────────────────────────────
  const switchLab = useCallback((idx) => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    setLabIdx(idx);
    const s = LABS[idx].initState();
    stateRef.current = s;
    setState(s);
    setRunning(false); runningRef.current = false;
    setDataRows([]); setStepIdx(0); setPanel("theory"); setRegResult(null);
  }, []);

  // ── Ctrl slider change ───────────────────────────────────────
  const onSlider = useCallback((stateKey, value) => {
    setState(prev => {
      const next = { ...prev, [stateKey]: value };
      stateRef.current = next;
      return next;
    });
  }, []);

  // ── Record point ─────────────────────────────────────────────
  const recordPoint = useCallback(() => {
    const row = lab.recordPoint(stateRef.current);
    if (!row) return;
    setDataRows(prev => [...prev, row]);
    setStepIdx(s => Math.max(s, 3));
  }, [lab]);

  // ── Toggle run ───────────────────────────────────────────────
  const toggleRun = useCallback(() => {
    setRunning(r => { runningRef.current = !r; return !r; });
  }, []);

  // ── Reset ────────────────────────────────────────────────────
  const resetLab = useCallback(() => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    const s = lab.initState();
    stateRef.current = s;
    setState(s);
    setRunning(false); runningRef.current = false;
    setDataRows([]); setStepIdx(0); setRegResult(null);
  }, [lab]);

  // ── Plot ─────────────────────────────────────────────────────
  const doPlot = useCallback(() => {
    if (dataRows.length < 2 || !plotRef.current) return;
    const setup = lab.analyzeSetup;
    const xi = setup.xi - 1, yi = setup.yi - 1;
    const xs = dataRows.map(r => parseFloat(r[xi])).filter(v => !isNaN(v));
    const ys = dataRows.map(r => parseFloat(r[yi])).filter(v => !isNaN(v));
    if (xs.length < 2) return;

    const { slope, intercept, r2 } = linReg(xs, ys);
    const res = lab.theoryResult(slope, stateRef.current);
    setRegResult({ slope, intercept, r2, res });
    setStepIdx(s => Math.max(s, 5));

    // Draw plot
    const canvas = plotRef.current;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    const pad = { l:60, r:18, t:22, b:46 };
    const aw = W-pad.l-pad.r, ah = H-pad.t-pad.b;
    const xMin=Math.min(...xs), xMax=Math.max(...xs);
    const yMin=Math.min(...ys), yMax=Math.max(...ys);
    const xR=xMax-xMin||1, yR=yMax-yMin||1;
    const xP=xR*.1, yP=yR*.15;
    const sx=x=>pad.l+(x-(xMin-xP))/(xR+xP*2)*aw;
    const sy=y=>pad.t+(yMax+yP-y)/(yR+yP*2)*ah;

    ctx.fillStyle="#ffffff"; ctx.fillRect(0,0,W,H);
    ctx.strokeStyle="rgba(148,163,184,0.28)"; ctx.lineWidth=0.8;
    for (let i=0;i<=5;i++) {
      const x=xMin-xP+i*(xR+xP*2)/5;
      ctx.beginPath(); ctx.moveTo(sx(x),pad.t); ctx.lineTo(sx(x),pad.t+ah); ctx.stroke();
      ctx.font="10px JetBrains Mono,monospace"; ctx.fillStyle="#64748b"; ctx.textAlign="center";
      ctx.fillText(x.toFixed(x<1?3:x<10?2:1), sx(x), pad.t+ah+18);
      const y=yMin-yP+i*(yR+yP*2)/5;
      ctx.beginPath(); ctx.moveTo(pad.l,sy(y)); ctx.lineTo(pad.l+aw,sy(y)); ctx.stroke();
      ctx.textAlign="right";
      ctx.fillText(y.toFixed(y<1?3:y<10?2:1), pad.l-4, sy(y)+4);
    }
    ctx.strokeStyle="#94a3b8"; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.moveTo(pad.l,pad.t); ctx.lineTo(pad.l,pad.t+ah); ctx.lineTo(pad.l+aw,pad.t+ah); ctx.stroke();

    const x1=xMin-xP, x2=xMax+xP;
    ctx.beginPath(); ctx.moveTo(sx(x1),sy(slope*x1+intercept)); ctx.lineTo(sx(x2),sy(slope*x2+intercept));
    ctx.strokeStyle="rgba(196,106,0,0.85)"; ctx.lineWidth=1.5; ctx.setLineDash([7,4]); ctx.stroke(); ctx.setLineDash([]);

    xs.forEach((x,i) => {
      ctx.beginPath(); ctx.arc(sx(x),sy(ys[i]),5,0,Math.PI*2);
      ctx.fillStyle="#0076d6"; ctx.fill();
      ctx.strokeStyle="rgba(0,118,214,0.24)"; ctx.lineWidth=1; ctx.stroke();
    });

    ctx.fillStyle="#475569"; ctx.font="11px JetBrains Mono,monospace"; ctx.textAlign="center";
    ctx.fillText(setup.xLabel, W/2, H-5);
    ctx.save(); ctx.translate(13,(H+pad.t)/2); ctx.rotate(-Math.PI/2);
    ctx.fillText(setup.yLabel,0,0); ctx.restore();
    ctx.textAlign="left";
  }, [dataRows, lab]);

  // ─────────────────────────────────────────────────────────────
  //  RENDER
  // ─────────────────────────────────────────────────────────────
  const sch = lab.dataSchema;
  const meta = LAB_META[lab.id];
  const theoryHtml = lab.theory();
  const guideHtml = GUIDES[lab.id] ?? "<div class='pl-guide'><div class='pl-guide-title'>No guide yet for this lab.</div></div>";

  return (
    <div id="physlab-root" style={{
      display:"flex", flexDirection:"column",
      width:"100%", height:"100%",
      background:"var(--bg)", color:"var(--text)", overflow:"hidden",
    }}>
      {/* ── HEADER ── */}
      <div className="pl-header">
        <div className="pl-logo">
          <div className="pl-logo-mark">φ</div>
          <div className="pl-logo-text">Physics Lab</div>
        </div>
        <div className="pl-lab-tabs">
          {LABS.map((l, i) => (
            <button key={l.id} className={`pl-lab-tab ${i===labIdx?"active":""}`} onClick={()=>switchLab(i)}>
              <span className="pl-tab-dot" />
              {l.name}
              <span className="pl-tab-cat">{l.category}</span>
            </button>
          ))}
        </div>
        <div className="pl-header-actions">
          <span style={{fontSize:"10px",color:"var(--text3)",marginRight:"2px"}}>{running?"Running":"Idle"}</span>
          <button className={`pl-hbtn ${running?"stop":"run"}`} onClick={toggleRun}>
            {running ? "Stop" : "Run"}
          </button>
          <button className="pl-hbtn" onClick={resetLab}>Reset</button>
          {onClose && <button className="pl-hbtn" onClick={onClose}>Close</button>}
        </div>
      </div>

      {/* ── BODY ── */}
      <div className="pl-body">

        {/* ── SIDEBAR ── */}
        <aside className="pl-sidebar">
          <div className="pl-sb-section">
            <div className="pl-sb-label">Current Lab</div>
            <div className="pl-lab-name">{`${lab.name} — ${lab.subtitle}`}</div>
            <div className="pl-lab-obj">{lab.objective}</div>
          </div>
          <div className="pl-sb-section" style={{paddingTop:"10px",paddingBottom:"6px"}}>
            <div className="pl-sb-label">Procedure</div>
          </div>
          <div className="pl-proc-scroll">
            {lab.steps.map((s, i) => (
              <div key={i}>
                <div
                  className={`pl-step ${i===stepIdx?"active":""} ${i<stepIdx?"done":""}`}
                  onClick={()=>setStepIdx(i)}
                >
                  <div className="pl-step-n">{i+1}</div>
                  <div>
                    <div className="pl-step-title">{s.title}</div>
                    <div className="pl-step-desc">{s.desc}</div>
                  </div>
                </div>
                {i===stepIdx && s.question && (
                  <div className="pl-question">{s.question}</div>
                )}
              </div>
            ))}
          </div>
          <div className="pl-sb-status">
            <div className="pl-status-row"><span>Data points</span><span className="pl-status-val">{dataRows.length}</span></div>
            <div className="pl-status-row"><span>Run state</span><span className="pl-status-val">{running?"Running":"Idle"}</span></div>
          </div>
        </aside>

        {/* ── MAIN ── */}
        <div className="pl-main">
          <div className="pl-panel-tabs">
            {["theory","apparatus","data","analysis","guide"].map(p => (
              <button key={p} className={`pl-ptab ${panel===p?"active":""}`} onClick={()=>setPanel(p)}>{p}</button>
            ))}
          </div>

          <div className="pl-panels">
            {/* THEORY */}
            <div className={`pl-panel ${panel==="theory"?"active":""}`}>
              <div className="pl-theory-wrap">
                {meta && (
                  <div className="pl-overview-grid">
                    <div className="pl-overview-card wide">
                      <div className="pl-overview-head">Concept</div>
                      <div className="pl-overview-copy">{meta.learn}</div>
                    </div>
                    <div className="pl-overview-card">
                      <div className="pl-overview-head">Variables</div>
                      <div className="pl-chip-row">
                        {meta.variables.map((item) => {
                          const [symbol, meaning] = item.split(" = ");
                          return <div key={item} className="pl-chip"><b>{symbol}</b> = {meaning}</div>;
                        })}
                      </div>
                    </div>
                    <div className="pl-overview-card">
                      <div className="pl-overview-head">Why This Plot Works</div>
                      <div className="pl-overview-copy">{meta.graphWhy}</div>
                    </div>
                    <div className="pl-overview-card wide">
                      <div className="pl-overview-head">Common Mistake</div>
                      <div className="pl-overview-copy">{meta.commonMistake}</div>
                    </div>
                  </div>
                )}
                <div dangerouslySetInnerHTML={{__html: theoryHtml}} />
              </div>
            </div>

            {/* APPARATUS */}
            <div className={`pl-panel ${panel==="apparatus"?"active":""}`}>
              <div className="pl-apparatus">
                <div className="pl-canvas-wrap">
                  <canvas ref={canvasRef} />
                </div>
                <div className="pl-controls">
                  {lab.controls().map(ctrl => (
                    <div key={ctrl.id} className="pl-ctrl-group">
                      <span className="pl-ctrl-label">{ctrl.label}</span>
                      <input
                        type="range" min={ctrl.min} max={ctrl.max} step={ctrl.step}
                        value={state[ctrl.stateKey] ?? ctrl.init}
                        onChange={e => onSlider(ctrl.stateKey, parseFloat(e.target.value))}
                      />
                      <span className="pl-ctrl-val">{ctrl.fmt(state[ctrl.stateKey] ?? ctrl.init)}</span>
                    </div>
                  ))}
                  <div style={{flex:1}} />
                  <div className="pl-ctrl-group">
                    <button className="pl-rec-btn" onClick={recordPoint}>Record Point</button>
                  </div>
                </div>
              </div>
            </div>

            {/* DATA */}
            <div className={`pl-panel ${panel==="data"?"active":""}`}>
              <div className="pl-data-wrap">
                <div className="pl-data-header">
                  <div>
                    <div className="pl-panel-title">{lab.name} — Data Table</div>
                    <div className="pl-panel-sub">{dataRows.length} point{dataRows.length!==1?"s":""} · {Math.max(0,6-dataRows.length)} more recommended</div>
                  </div>
                  <div className="pl-data-actions">
                    <button className="pl-dbtn" onClick={recordPoint}>⊕ Record</button>
                    <button className="pl-dbtn danger" onClick={()=>setDataRows([])}>⊗ Clear</button>
                  </div>
                </div>
                <div className="pl-tbl-wrap">
                  <table className="pl-tbl">
                    <thead>
                      <tr>{sch.cols.map((c,i)=><th key={i}>{c}</th>)}</tr>
                    </thead>
                    <tbody>
                      {dataRows.length===0 ? (
                        <tr><td colSpan={sch.cols.length} style={{textAlign:"center",color:"var(--text3)",padding:"20px"}}>
                          No data recorded — go to Apparatus and click Record Point
                        </td></tr>
                      ) : dataRows.map((row,i)=>(
                        <tr key={i}>
                          <td className="ci">{i+1}</td>
                          {row.map((cell,j)=>(
                            <td key={j} className={sch.types[j+1]==="measured"?"cm":sch.types[j+1]==="derived"?"cd":""}>{cell}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="pl-data-note">
                  <span style={{color:"var(--blue)"}}>■ Blue = measured</span> &nbsp;·&nbsp;
                  <span style={{color:"var(--amber)"}}>■ Amber = derived/calculated</span>
                </div>
              </div>
            </div>

            {/* ANALYSIS */}
            <div className={`pl-panel ${panel==="analysis"?"active":""}`}>
              <div className="pl-analysis-wrap">
                <div className="pl-data-header" style={{marginBottom:"16px"}}>
                  <div>
                    <div className="pl-panel-title">{lab.analyzeSetup.title}</div>
                    <div className="pl-panel-sub">{dataRows.length} points available</div>
                  </div>
                  <button className="pl-plot-btn" onClick={doPlot}>Plot & Fit Linear Regression</button>
                </div>
                <div className="pl-analysis-layout">
                  <div className="pl-plot-outer">
                    <canvas ref={plotRef} width={600} height={450} />
                  </div>
                  <div className="pl-analysis-right">
                    {regResult ? (
                      <>
                        <div className="pl-result-card">
                          <div className="pl-result-title">Regression Results</div>
                          <div className="pl-result-row"><span className="pl-rk">Slope</span><span className="pl-rv">{regResult.slope.toFixed(6)}</span></div>
                          <div className="pl-result-row"><span className="pl-rk">Intercept</span><span className="pl-rv">{regResult.intercept.toFixed(6)}</span></div>
                          <div className="pl-result-row"><span className="pl-rk">R²</span><span className={`pl-rv ${regResult.r2>0.99?"good":"warn"}`}>{regResult.r2.toFixed(6)}</span></div>
                          <div className="pl-result-row"><span className="pl-rk">{regResult.res.label}</span><span className="pl-rv">{regResult.res.value} {regResult.res.unit}</span></div>
                          <div className="pl-result-row"><span className="pl-rk">Theory</span><span className="pl-rv theory">{regResult.res.theory} {regResult.res.unit}</span></div>
                          <div className="pl-result-row"><span className="pl-rk">% Error</span><span className={`pl-rv ${parseFloat(regResult.res.pctError)<2?"good":parseFloat(regResult.res.pctError)<5?"":"warn"}`}>{regResult.res.pctError}%</span></div>
                        </div>
                        <div className="pl-analysis-insight" dangerouslySetInnerHTML={{__html:lab.analysisInsight(regResult.slope,regResult.intercept,regResult.r2,state)}} />
                      </>
                    ) : (
                      <div className="pl-result-card">
                        <div className="pl-result-title">Ready to Plot</div>
                        <div style={{color:"var(--text3)",fontSize:"12px"}}>
                          {dataRows.length<2?"Record ≥2 data points first":"Click 'Plot & Fit' to run analysis"}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* GUIDE */}
            <div className={`pl-panel ${panel==="guide"?"active":""}`}>
              <div className="pl-theory-wrap">
                <div dangerouslySetInnerHTML={{__html: guideHtml}} />
              </div>
            </div>

          </div>{/* panels */}
        </div>{/* main */}
      </div>{/* body */}
    </div>
  );
}
