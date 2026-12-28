// The first screen of the lab.
import { MISSIONS } from "./lessons/missions.js";
import { tint } from "../../utils/themeTokens.js";

// ================================================================
//  INTRO MODAL
// ================================================================
export function IntroModal({ onClose }) {
  return (
    <div style={{
      position:"absolute", inset:0, background:tint("var(--app-bg)", 94),
      zIndex:100, display:"flex", alignItems:"center", justifyContent:"center",
      fontFamily:"'JetBrains Mono',Consolas,monospace",
    }}>
      <div style={{
        width:"min(820px,95vw)", background:"var(--app-panel)",
        border:"1px solid var(--app-line)", borderRadius:10,
        padding:32, color:"var(--app-text)",
      }}>
        <div style={{fontSize:10,letterSpacing:3,color:"var(--app-chart-teal)",marginBottom:8}}>
          ROBOT ARM SIMULATOR
        </div>
        <div style={{fontSize:20,fontWeight:700,color:"var(--app-text)",marginBottom:6}}>
          Learn Robot Programming — From Zero
        </div>
        <div style={{fontSize:11,color:"var(--app-muted)",marginBottom:20}}>
          {MISSIONS.length} guided missions · Real Python (Pyodide) · Real MATLAB (OpenMat) · STEM Tutor included
        </div>

        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:20,marginBottom:20}}>
          <div>
            <div style={{fontSize:10,fontWeight:700,color:"var(--app-chart-green)",marginBottom:8,letterSpacing:1}}>
              CHAPTER 1 — FIRST STEPS (M0–M2)
            </div>
            <div style={{fontSize:11,color:"var(--app-muted)",lineHeight:1.8,marginBottom:12}}>
              <div style={{marginBottom:4}}>M0 — <span style={{color:"var(--app-chart-green)"}}>Hello Robot</span> — change one number, see it move</div>
              <div style={{marginBottom:4}}>M1 — <span style={{color:"var(--app-chart-teal)"}}>Trig Review</span> — sin, cos, the FK formula</div>
              <div>M2 — <span style={{color:"var(--app-chart-orange)"}}>atan2</span> — compute angles automatically</div>
            </div>
            <div style={{fontSize:10,fontWeight:700,color:"var(--app-chart-purple)",marginBottom:8,letterSpacing:1}}>
              CHAPTER 2 — MULTI-LINK ARMS (M3–M4)
            </div>
            <div style={{fontSize:11,color:"var(--app-muted)",lineHeight:1.8}}>
              <div style={{marginBottom:4}}>M3 — <span style={{color:"var(--app-chart-purple)"}}>2-Joint FK</span> — chain two links</div>
              <div>M4 — <span style={{color:"var(--app-chart-orange)"}}>Workspace</span> — reach any point in the annulus</div>
            </div>
          </div>
          <div>
            <div style={{fontSize:10,fontWeight:700,color:"var(--app-chart-teal)",marginBottom:8,letterSpacing:1}}>
              CHAPTER 3 — MATRIX MECHANICS (M5–M7)
            </div>
            <div style={{fontSize:11,color:"var(--app-muted)",lineHeight:1.8,marginBottom:12}}>
              <div style={{marginBottom:4}}>M5 — <span style={{color:"var(--app-chart-teal)"}}>4×4 Matrices</span> — why homogeneous coords?</div>
              <div style={{marginBottom:4}}>M6 — <span style={{color:"var(--app-chart-orange)"}}>FK Chain</span> — 3-joint matrix multiplication</div>
              <div>M7 — <span style={{color:"var(--app-chart-purple)"}}>Orientation</span> — gripper angle constraint</div>
            </div>
            <div style={{fontSize:10,fontWeight:700,color:"var(--app-chart-red)",marginBottom:8,letterSpacing:1}}>
              CHAPTER 4 — INVERSE KINEMATICS (M8–M9)
            </div>
            <div style={{fontSize:11,color:"var(--app-muted)",lineHeight:1.8}}>
              <div style={{marginBottom:4}}>M8 — <span style={{color:"var(--app-chart-red)"}}>Law of Cosines IK</span> — analytic 2-link solution</div>
              <div>M9 — <span style={{color:"var(--app-chart-green)"}}>Wrist Decoupling</span> — full 3-link with orientation</div>
            </div>
          </div>
        </div>

        <p style={{fontSize:11,color:"var(--app-muted)",lineHeight:1.8,marginBottom:20}}>
          Then M10–M11 steer around obstacles, M12–M14 move to a six-joint arm in 3D, and M15–M18 use what a
          factory robot uses: tool frames, pick and place, part coordinates and Fanuc code.
        </p>

        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:20,marginBottom:24}}>
          <div>
            <div style={{fontSize:10,fontWeight:700,color:"var(--app-chart-teal)",marginBottom:8,letterSpacing:1}}>THREE TABS</div>
            <div style={{fontSize:11,color:"var(--app-muted)",lineHeight:1.8}}>
              <div style={{padding:"5px 10px",background:"var(--app-sunk)",borderLeft:"2px solid var(--app-chart-blue)",borderRadius:"0 4px 4px 0",marginBottom:6}}>
                <span style={{color:"var(--app-chart-blue)",fontWeight:700}}>Python</span> — real Python via Pyodide. Set <code style={{background:"var(--app-sunk)",padding:"1px 4px"}}>joint_angles=[...]</code> and hit ▶ Run.
              </div>
              <div style={{padding:"5px 10px",background:"var(--app-sunk)",borderLeft:"2px solid var(--app-chart-purple)",borderRadius:"0 4px 4px 0",marginBottom:6}}>
                <span style={{color:"var(--app-chart-purple)",fontWeight:700}}>MATLAB</span> — real OpenMat engine. Live 4×4 Matrix View updates after each run.
              </div>
              <div style={{padding:"5px 10px",background:"var(--app-sunk)",borderLeft:"2px solid var(--app-chart-orange)",borderRadius:"0 4px 4px 0"}}>
                <span style={{color:"var(--app-chart-orange)",fontWeight:700}}>Theory</span> — math explanations for each mission.
              </div>
            </div>
          </div>
          <div>
            <div style={{fontSize:10,fontWeight:700,color:"var(--app-chart-teal)",marginBottom:8,letterSpacing:1}}>THE FLOW</div>
            <div style={{fontSize:11,color:"var(--app-muted)",lineHeight:1.9}}>
              <div><span style={{color:"var(--app-text)"}}>1.</span> Read Theory to learn the concept.</div>
              <div><span style={{color:"var(--app-text)"}}>2.</span> Edit the code (Python or MATLAB).</div>
              <div><span style={{color:"var(--app-text)"}}>3.</span> Press ▶ Run — arm animates.</div>
              <div><span style={{color:"var(--app-text)"}}>4.</span> Land the gripper inside the target circle.</div>
              <div><span style={{color:"var(--app-text)"}}>5.</span> Click 🤖 Tutor for AI help anytime.</div>
            </div>
          </div>
        </div>

        <button onClick={onClose} style={{
          background:tint("var(--app-chart-teal)", 13), border:"1px solid var(--app-chart-teal)",
          borderRadius:6, color:"var(--app-chart-teal)", padding:"10px 32px",
          fontSize:12, fontFamily:"inherit", fontWeight:700,
          letterSpacing:1, cursor:"pointer",
        }}>
          Start Mission 0: Hello, Robot! →
        </button>
      </div>
    </div>
  );
}
