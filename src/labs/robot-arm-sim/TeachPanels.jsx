// The two panels for moving the arm by hand: 2D, and a teach pendant for the 3D arm.
import { useState } from "react";
import { tint } from "../../utils/themeTokens.js";
import { A3D, fk, fk3d, getColX, getColZ, getPos3 } from './kinematics.js'

// ================================================================
//  TEACH PENDANT PANEL
// ================================================================
// ================================================================
//  2D TEACH PENDANT PANEL
// ================================================================
export function Teach2DPanel({ mission, angles, setAngles, waypoints, setWaypoints, highlightWpIdx, playing, onPlay, onStop }) {
  const [innerTab, setInnerTab] = useState("jog");
  const [codeLang, setCodeLang] = useState("python");
  const [copied, setCopied] = useState(false);

  const n = mission.numJoints;
  const limits = Array.from({length:n}, (_,i) => i===0 ? [-180,180] : [-150,150]);
  const labelList = Array.from({length:n}, (_,i) => ["J1 θ₁","J2 θ₂","J3 θ₃","J4 θ₄"][i] || `J${i+1}`);

  // FK for current angles
  const joints2d = fk(angles, mission.lengths);
  const tip2d = joints2d[joints2d.length-1];

  const genCode = () => {
    if (waypoints.length === 0) {
      return codeLang === "python"
        ? "# No waypoints recorded yet.\n# Move sliders then press Record Point."
        : "%% No waypoints recorded yet.\n%% Move sliders then press Record Point.";
    }
    const L = mission.lengths;
    const lStr = L.join(", ");
    if (codeLang === "python") {
      const wpLines = waypoints.map((wp,i) =>
        `    [${wp.map(a=>a.toFixed(1)).join(", ")}],  # P${i+1}  tip≈(${
          (() => { const j=fk(wp,L), t=j[j.length-1]; return `${t.x.toFixed(0)}, ${t.y.toFixed(0)}`; })()
        }) mm`
      ).join("\n");
      return [
        `# 2D Teach Pendant Recording — ${n}-joint arm`,
        `# Lengths: L = [${lStr}] mm`,
        `from math import *`,
        ``,
        `L = [${lStr}]`,
        ``,
        `waypoints = [`,
        wpLines,
        `]`,
        ``,
        `def fk2d(angles_deg, lengths):`,
        `    x, y, theta = 0.0, 0.0, 0.0`,
        `    for a, l in zip(angles_deg, lengths):`,
        `        theta += radians(a)`,
        `        x += l * cos(theta)`,
        `        y += l * sin(theta)`,
        `    return x, y, degrees(theta)`,
        ``,
        `for i, wp in enumerate(waypoints):`,
        `    x, y, ang = fk2d(wp, L)`,
        `    print(f"P{i+1}: angles={[round(a,1) for a in wp]}  tip=({x:.1f}, {y:.1f}) mm")`,
        `    # robot.move_joints(wp)  # ← send to real controller`,
      ].join("\n");
    } else {
      const wpMat = waypoints.map((wp,i) =>
        `  ${wp.map(a=>a.toFixed(1)).join(" ")};  %% P${i+1}`
      ).join("\n");
      return [
        `%% 2D Teach Pendant Recording — ${n}-joint arm`,
        `%% Lengths: L = [${lStr}] mm`,
        `L = [${lStr}];`,
        ``,
        `waypoints = [`,
        wpMat,
        `];`,
        ``,
        `function [x, y] = fk2d(angles_deg, L)`,
        `    theta = 0; x = 0; y = 0;`,
        `    for i = 1:length(L)`,
        `        theta = theta + deg2rad(angles_deg(i));`,
        `        x = x + L(i)*cos(theta);`,
        `        y = y + L(i)*sin(theta);`,
        `    end`,
        `end`,
        ``,
        `for i = 1:size(waypoints,1)`,
        `    wp = waypoints(i,:);`,
        `    [x, y] = fk2d(wp, L);`,
        `    fprintf('P%d: tip=(%.1f, %.1f) mm\\n', i, x, y)`,
        `    %% robot.move_joints(wp)  %% send to real controller`,
        `end`,
      ].join("\n");
    }
  };

  const copyCode = () => {
    navigator.clipboard?.writeText(genCode()).then(()=>{ setCopied(true); setTimeout(()=>setCopied(false), 1500); });
  };

  const TAB = {color:"var(--app-chart-teal)"};
  const INACTIVE = {color:"var(--app-muted)"};

  return (
    <div style={{flex:1,display:"flex",flexDirection:"column",minHeight:0,overflow:"hidden"}}>
      {/* Inner tab bar */}
      <div style={{display:"flex",background:"var(--app-panel)",borderBottom:"1px solid var(--app-line)",flexShrink:0,gap:2,padding:"0 8px"}}>
        {[["jog","Jog Joints"],["program","Program"],["code","Code"]].map(([id,lbl])=>(
          <button key={id} onClick={()=>setInnerTab(id)} style={{
            background:"none", border:"none",
            borderBottom:innerTab===id?"2px solid var(--app-chart-teal)":"2px solid transparent",
            color:innerTab===id?"var(--app-chart-teal)":"var(--app-muted)",
            padding:"7px 12px", fontSize:10, cursor:"pointer", fontFamily:"inherit",
          }}>{lbl}</button>
        ))}
        <div style={{marginLeft:"auto",display:"flex",alignItems:"center",gap:6,padding:"0 4px"}}>
          <span style={{fontSize:9,color:"var(--app-muted)"}}>tip:</span>
          <span style={{fontSize:9,color:"var(--app-chart-blue)",fontFamily:"monospace"}}>
            ({tip2d.x.toFixed(0)}, {tip2d.y.toFixed(0)}) mm
          </span>
        </div>
      </div>

      {/* JOG JOINTS */}
      {innerTab==="jog" && (
        <div style={{flex:1,overflowY:"auto",padding:"10px 14px",display:"flex",flexDirection:"column",gap:8}}>
          {Array.from({length:n},(_,i)=>{
            const [min,max] = limits[i];
            const val = angles[i] ?? 0;
            return (
              <div key={i}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}>
                  <span style={{fontSize:10,color:"var(--app-chart-teal)"}}>{labelList[i]}</span>
                  <span style={{fontSize:10,color:"var(--app-chart-blue)",fontFamily:"monospace"}}>{val.toFixed(1)}°</span>
                </div>
                <input type="range" min={min} max={max} step={0.5} value={val}
                  onChange={e=>{ const next=[...angles]; next[i]=parseFloat(e.target.value); setAngles(next); }}
                  style={{width:"100%",accentColor:"var(--app-chart-teal)",cursor:"pointer"}}
                />
              </div>
            );
          })}
          <div style={{borderTop:"1px solid var(--app-line)",paddingTop:10,marginTop:4,display:"flex",flexDirection:"column",gap:6}}>
            <div style={{fontSize:9,color:"var(--app-muted)",letterSpacing:1}}>FORWARD KINEMATICS</div>
            <div style={{fontFamily:"monospace",fontSize:11,color:"var(--app-chart-blue)",lineHeight:1.7}}>
              <div>tip X: <b>{tip2d.x.toFixed(2)}</b> mm</div>
              <div>tip Y: <b>{tip2d.y.toFixed(2)}</b> mm</div>
              <div>angle: <b>{((Math.atan2(tip2d.M[1][0],tip2d.M[0][0])*180)/Math.PI).toFixed(1)}</b>°</div>
            </div>
            <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
              <button onClick={()=>setWaypoints(wps=>[...wps,[...angles]])} style={{
                background:tint("var(--app-chart-teal)", 13),border:"1px solid color-mix(in srgb, var(--app-chart-teal) 40%, transparent)",borderRadius:5,
                color:"var(--app-chart-teal)",padding:"6px 14px",fontSize:11,cursor:"pointer",fontFamily:"inherit",
              }}>+ Record Point</button>
              <button onClick={()=>setAngles(Array(n).fill(0))} style={{
                background:"var(--app-sunk)",border:"1px solid var(--app-line)",borderRadius:5,
                color:"var(--app-muted)",padding:"6px 14px",fontSize:11,cursor:"pointer",fontFamily:"inherit",
              }}>Reset Home</button>
            </div>
          </div>
        </div>
      )}

      {/* PROGRAM */}
      {innerTab==="program" && (
        <div style={{flex:1,display:"flex",flexDirection:"column",minHeight:0,overflow:"hidden",padding:"10px 14px",gap:8}}>
          {waypoints.length===0 && (
            <div style={{fontSize:11,color:"var(--app-muted)",padding:"20px 0",textAlign:"center"}}>
              No waypoints yet. Go to Jog tab and press Record Point.
            </div>
          )}
          <div style={{flex:1,overflowY:"auto",display:"flex",flexDirection:"column",gap:4}}>
            {waypoints.map((wp,i)=>{
              const j=fk(wp,mission.lengths), t=j[j.length-1];
              const isHl = i===highlightWpIdx;
              return (
                <div key={i} style={{
                  display:"flex",alignItems:"center",gap:8,
                  background:isHl?tint("var(--app-chart-teal)", 13):"var(--app-sunk)",
                  border:`1px solid ${isHl?tint("var(--app-chart-teal)", 40):"var(--app-line)"}`,
                  borderRadius:5,padding:"6px 10px",
                }}>
                  <span style={{fontSize:9,color:"var(--app-chart-teal)",fontWeight:700,minWidth:22}}>P{i+1}</span>
                  <span style={{fontSize:9,color:"var(--app-chart-blue)",fontFamily:"monospace",flex:1}}>
                    [{wp.map(a=>a.toFixed(0)).join(", ")}]° → ({t.x.toFixed(0)}, {t.y.toFixed(0)}) mm
                  </span>
                  <button onClick={()=>setAngles([...wp])} style={{
                    background:"none",border:"none",color:"var(--app-muted)",cursor:"pointer",fontSize:10,padding:"0 3px",
                  }}>⟳</button>
                  <button onClick={()=>setWaypoints(wps=>wps.filter((_,j2)=>j2!==i))} style={{
                    background:"none",border:"none",color:"var(--app-chart-red)",cursor:"pointer",fontSize:11,padding:"0 3px",
                  }}>✕</button>
                </div>
              );
            })}
          </div>
          <div style={{display:"flex",gap:6,flexShrink:0,flexWrap:"wrap"}}>
            <button onClick={playing?onStop:onPlay} disabled={waypoints.length<2} style={{
              background:playing?tint("var(--app-chart-red)", 13):tint("var(--app-chart-teal)", 13),
              border:`1px solid ${playing?tint("var(--app-chart-red)", 40):tint("var(--app-chart-teal)", 40)}`,
              borderRadius:5,color:playing?"var(--app-chart-red)":"var(--app-chart-teal)",
              padding:"6px 14px",fontSize:11,cursor:waypoints.length<2?"not-allowed":"pointer",
              fontFamily:"inherit",opacity:waypoints.length<2?0.4:1,
            }}>{playing?"⏹ Stop":"▶ Play Sequence"}</button>
            <button onClick={()=>setWaypoints([])} disabled={waypoints.length===0} style={{
              background:"var(--app-sunk)",border:"1px solid var(--app-line)",borderRadius:5,
              color:"var(--app-muted)",padding:"6px 14px",fontSize:11,
              cursor:waypoints.length===0?"not-allowed":"pointer",fontFamily:"inherit",
              opacity:waypoints.length===0?0.4:1,
            }}>Clear All</button>
          </div>
        </div>
      )}

      {/* CODE */}
      {innerTab==="code" && (
        <div style={{flex:1,display:"flex",flexDirection:"column",minHeight:0,overflow:"hidden"}}>
          <div style={{display:"flex",alignItems:"center",gap:6,padding:"6px 12px",background:"var(--app-panel)",borderBottom:"1px solid var(--app-line)",flexShrink:0}}>
            {["python","matlab"].map(l=>(
              <button key={l} onClick={()=>setCodeLang(l)} style={{
                background:codeLang===l?l==="python"?tint("var(--app-chart-blue)", 13):tint("var(--app-chart-purple)", 13):"transparent",
                border:`1px solid ${codeLang===l?l==="python"?tint("var(--app-chart-blue)", 40):tint("var(--app-chart-purple)", 40):"var(--app-line)"}`,
                borderRadius:4,color:codeLang===l?l==="python"?"var(--app-chart-blue)":"var(--app-chart-purple)":"var(--app-muted)",
                padding:"3px 10px",fontSize:10,cursor:"pointer",fontFamily:"inherit",
              }}>{l==="python"?"Python":"MATLAB"}</button>
            ))}
            <button onClick={copyCode} style={{
              marginLeft:"auto",background:copied?tint("var(--app-chart-green)", 13):"var(--app-sunk)",
              border:`1px solid ${copied?tint("var(--app-chart-green)", 40):"var(--app-line)"}`,borderRadius:4,
              color:copied?"var(--app-chart-green)":"var(--app-muted)",padding:"3px 10px",fontSize:10,cursor:"pointer",fontFamily:"inherit",
            }}>{copied?"✓ Copied":"Copy"}</button>
          </div>
          <pre style={{
            flex:1,margin:0,padding:"12px 16px",background:"var(--app-sunk)",
            color:"var(--app-text)",fontFamily:"'JetBrains Mono',Consolas,monospace",
            fontSize:10.5,lineHeight:1.8,overflowY:"auto",whiteSpace:"pre",minHeight:0,
          }}>{genCode()}</pre>
        </div>
      )}
    </div>
  );
}

// ================================================================
//  3D TEACH PENDANT PANEL
// ================================================================
export function TeachPendantPanel({ angles, setAngles, waypoints, setWaypoints, highlightWpIdx, teachPlaying, onPlay, onStop }) {
  const [innerTab, setInnerTab] = useState("jog");
  const [codeLang, setCodeLang] = useState("python");

  const frames = fk3d(angles);
  const tipT   = frames[frames.length-1];
  const [ex, ey, ez] = getPos3(tipT);

  const genCode = () => {
    if (waypoints.length === 0) return codeLang === "python"
      ? "# No waypoints recorded yet.\n# Go to Jog tab and press Record Point."
      : "%% No waypoints recorded yet.\n%% Go to Jog tab and press Record Point.";

    if (codeLang === "python") {
      const wpLines = waypoints.map((wp,i) =>
        `    [${wp.map(a=>a.toFixed(1)).join(", ")}],  # P${i+1}`
      ).join("\n");
      return [
        "from math import *",
        "",
        "# 6-DOF Robot Arm — Teach Pendant Recording",
        "# Angles in degrees: [J1-Base, J2-Shoulder, J3-Elbow,",
        "#                     J4-Wrist Roll, J5-Wrist, J6-Tool]",
        "",
        "waypoints = [",
        wpLines,
        "]",
        "",
        "for i, joint_angles in enumerate(waypoints):",
        "    j1, j2, j3, j4, j5, j6 = joint_angles",
        "    print(f'Moving to P{i+1}: {joint_angles}')",
        "    # robot.move_joints(joint_angles)  # ← send to real robot",
      ].join("\n");
    } else {
      const wpLines = waypoints.map((wp,i) =>
        `    ${wp.map(a=>a.toFixed(1)).join(", ")};  %% P${i+1}`
      ).join("\n");
      return [
        "%% 6-DOF Robot Arm — Teach Pendant Recording",
        "%% Angles in degrees: [J1-Base, J2-Shoulder, J3-Elbow,",
        "%%                     J4-Wrist Roll, J5-Wrist, J6-Tool]",
        "",
        "waypoints = [",
        wpLines,
        "];",
        "",
        "for i = 1:size(waypoints,1)",
        "    joint_angles = waypoints(i,:);",
        "    fprintf('Moving to P%d\\n', i);",
        "    disp(joint_angles);",
        "    %% robot.move_joints(joint_angles);  %% send to real robot",
        "end",
      ].join("\n");
    }
  };

  const STYL = { width:"100%", accentColor:"var(--app-chart-teal)", cursor:"pointer", height:4 };

  return (
    <div style={{ display:"flex", flexDirection:"column", height:"100%", overflow:"hidden" }}>
      {/* Inner tab bar */}
      <div style={{ display:"flex", background:"var(--app-panel)", borderBottom:"1px solid var(--app-line)", flexShrink:0 }}>
        {[["jog","Jog Joints"],["program","Program"],["code","Code"]].map(([id,lbl]) => (
          <button key={id} onClick={() => setInnerTab(id)} style={{
            background:innerTab===id?"var(--app-panel)":"transparent",
            border:"none", borderBottom:innerTab===id?"2px solid var(--app-chart-teal)":"2px solid transparent",
            color:innerTab===id?"var(--app-chart-teal)":"var(--app-muted)",
            padding:"8px 16px", fontSize:10, cursor:"pointer", fontFamily:"inherit", letterSpacing:0.3,
          }}>{lbl}</button>
        ))}
      </div>

      <div style={{ flex:1, overflowY:"auto", padding:"12px 14px" }}>

        {/* ── JOG TAB ── */}
        {innerTab === "jog" && (
          <div>
            <div style={{ fontSize:9, color:"var(--app-muted)", letterSpacing:1, marginBottom:10 }}>JOINT ANGLES</div>
            {A3D.labels.map((label, i) => (
              <div key={i} style={{ marginBottom:10 }}>
                <div style={{ display:"flex", justifyContent:"space-between", marginBottom:3 }}>
                  <span style={{ fontSize:9, color:"var(--app-muted)", letterSpacing:0.5 }}>{label}</span>
                  <span style={{ fontSize:11, color:"var(--app-text)", fontFamily:"monospace", fontWeight:700 }}>
                    {angles[i].toFixed(1)}°
                  </span>
                </div>
                <input type="range"
                  min={A3D.limits[i][0]} max={A3D.limits[i][1]} step={1}
                  value={angles[i]}
                  onChange={e => { const a=[...angles]; a[i]=Number(e.target.value); setAngles(a); }}
                  style={STYL}
                />
              </div>
            ))}

            {/* FK result */}
            <div style={{ marginTop:10, background:"var(--app-sunk)", borderRadius:4, padding:"10px 12px", fontSize:10, lineHeight:1.9, color:"var(--app-muted)" }}>
              <div style={{ fontSize:9, color:"var(--app-muted)", letterSpacing:1, marginBottom:4 }}>END-EFFECTOR</div>
              <div>x = <span style={{color:"var(--app-chart-blue)"}}>{ex.toFixed(1)}</span> mm</div>
              <div>y = <span style={{color:"var(--app-chart-blue)"}}>{ey.toFixed(1)}</span> mm</div>
              <div>z = <span style={{color:"var(--app-chart-blue)"}}>{ez.toFixed(1)}</span> mm</div>
              <div style={{marginTop:4,fontSize:9,color:"var(--app-muted)"}}>
                X-axis: [{getColX(tipT).map(v=>v.toFixed(2)).join(", ")}]
              </div>
              <div style={{fontSize:9,color:"var(--app-muted)"}}>
                Z-axis: [{getColZ(tipT).map(v=>v.toFixed(2)).join(", ")}]
              </div>
            </div>

            <button onClick={() => setWaypoints(w => [...w, [...angles]])} style={{
              marginTop:10, width:"100%", background:tint("var(--app-chart-teal)", 13),
              border:"1px solid color-mix(in srgb, var(--app-chart-teal) 33%, transparent)", borderRadius:5, color:"var(--app-chart-teal)",
              padding:"7px", fontSize:11, cursor:"pointer", fontFamily:"inherit", fontWeight:700,
            }}>+ Record Point  P{waypoints.length+1}</button>

            <button onClick={() => setAngles([0,-30,60,0,-30,0])} style={{
              marginTop:6, width:"100%", background:"none",
              border:"1px solid var(--app-line)", borderRadius:5, color:"var(--app-muted)",
              padding:"5px", fontSize:10, cursor:"pointer", fontFamily:"inherit",
            }}>⌂ Reset to Home</button>
          </div>
        )}

        {/* ── PROGRAM TAB ── */}
        {innerTab === "program" && (
          <div>
            {waypoints.length === 0 ? (
              <div style={{ fontSize:11, color:"var(--app-muted)", textAlign:"center", padding:"30px 0", lineHeight:2.2 }}>
                No waypoints yet.<br/>
                <span style={{fontSize:10,color:"var(--app-muted)"}}>
                  Go to Jog, position the arm,<br/>then press "Record Point".
                </span>
              </div>
            ) : (
              <div>
                <div style={{fontSize:9,color:"var(--app-muted)",letterSpacing:1,marginBottom:8}}>
                  WAYPOINTS ({waypoints.length})  ·  click to preview
                </div>
                {waypoints.map((wp, i) => {
                  const fr = fk3d(wp);
                  const [px,py,pz] = getPos3(fr[fr.length-1]);
                  return (
                    <div key={i} onClick={() => setAngles([...wp])} style={{
                      display:"flex", alignItems:"center", gap:6, marginBottom:5,
                      padding:"7px 10px", borderRadius:4, cursor:"pointer",
                      background:highlightWpIdx===i?"var(--app-accent-soft)":"var(--app-sunk)",
                      border:`1px solid ${highlightWpIdx===i?tint("var(--app-chart-teal)", 33):"var(--app-line)"}`,
                      transition:"border-color .15s",
                    }}>
                      <span style={{ fontSize:10, color:"var(--app-chart-teal)", fontWeight:700, minWidth:24 }}>P{i+1}</span>
                      <div style={{ flex:1 }}>
                        <div style={{ fontSize:9, color:"var(--app-muted)" }}>
                          ({px.toFixed(0)}, {py.toFixed(0)}, {pz.toFixed(0)}) mm
                        </div>
                        <div style={{ fontSize:8, color:"var(--app-muted)" }}>
                          [{wp.map(a=>a.toFixed(0)).join(", ")}]°
                        </div>
                      </div>
                      <button onClick={e=>{e.stopPropagation();setWaypoints(w=>w.filter((_,j)=>j!==i));}} style={{
                        background:"none", border:"none", color:"var(--app-chart-red)",
                        cursor:"pointer", fontSize:14, lineHeight:1, padding:"0 2px",
                      }} title="Delete">×</button>
                    </div>
                  );
                })}
                <div style={{ display:"flex", gap:6, marginTop:12 }}>
                  <button
                    onClick={teachPlaying ? onStop : onPlay}
                    disabled={waypoints.length < 2}
                    style={{
                      flex:1, background:teachPlaying?tint("var(--app-chart-red)", 13):tint("var(--app-chart-purple)", 13),
                      border:`1px solid ${teachPlaying?tint("var(--app-chart-red)", 33):tint("var(--app-chart-purple)", 33)}`,
                      borderRadius:5, color:teachPlaying?"var(--app-chart-red)":"var(--app-chart-purple)",
                      padding:"7px", fontSize:11, cursor:waypoints.length>=2?"pointer":"not-allowed",
                      fontFamily:"inherit", fontWeight:700, opacity:waypoints.length>=2?1:0.4,
                    }}>
                    {teachPlaying ? "⏹ Stop" : "▶ Play Sequence"}
                  </button>
                  <button onClick={()=>setWaypoints([])} style={{
                    background:"none", border:"1px solid var(--app-line)",
                    borderRadius:5, color:"var(--app-muted)", padding:"7px 10px",
                    fontSize:10, cursor:"pointer", fontFamily:"inherit",
                  }}>Clear All</button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── CODE TAB ── */}
        {innerTab === "code" && (
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            <div style={{ display:"flex", gap:6, alignItems:"center" }}>
              {["python","matlab"].map(l => (
                <button key={l} onClick={()=>setCodeLang(l)} style={{
                  background:codeLang===l?"var(--app-panel)":"transparent",
                  border:`1px solid ${codeLang===l?"var(--app-chart-blue)":"var(--app-line)"}`,
                  borderRadius:4, color:codeLang===l?"var(--app-text)":"var(--app-muted)",
                  padding:"3px 12px", fontSize:10, cursor:"pointer", fontFamily:"inherit",
                }}>{l==="python"?"Python":"MATLAB"}</button>
              ))}
              <button onClick={()=>navigator.clipboard?.writeText(genCode())} style={{
                marginLeft:"auto", background:"none", border:"1px solid var(--app-line)",
                borderRadius:4, color:"var(--app-muted)", padding:"3px 8px",
                fontSize:9, cursor:"pointer", fontFamily:"inherit", letterSpacing:0.5,
              }}>Copy</button>
            </div>
            <pre style={{
              margin:0, padding:"12px 14px", background:"var(--app-sunk)", borderRadius:4,
              fontSize:10, lineHeight:1.75, color:"var(--app-chart-blue)",
              overflowX:"auto", whiteSpace:"pre-wrap", fontFamily:"inherit",
            }}>{genCode()}</pre>
          </div>
        )}

      </div>
    </div>
  );
}
