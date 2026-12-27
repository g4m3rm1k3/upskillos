// Runs the learner's JavaScript, Python or MATLAB, and writes the MATLAB that matches the arm.
import { getPyodide } from "../../utils/pyodideRuntime.js";
import { executeScript } from "../../engines/openmat/openmatEngine.js";
import { eye4, fk, mul4, Rz, Txy } from './kinematics.js'

// ================================================================
//  CODE RUNNERS
// ================================================================
const MATH_API = {
  sin:Math.sin, cos:Math.cos, tan:Math.tan,
  asin:Math.asin, acos:Math.acos, atan:Math.atan, atan2:Math.atan2,
  sqrt:Math.sqrt, abs:Math.abs, log:Math.log, exp:Math.exp,
  round:Math.round, floor:Math.floor, ceil:Math.ceil,
  max:Math.max, min:Math.min, sign:Math.sign, hypot:Math.hypot,
  pi:Math.PI, PI:Math.PI, e:Math.E,
  degrees: r => (r*180)/Math.PI,
  radians: d => (d*Math.PI)/180,
  deg2rad: d => (d*Math.PI)/180,
  rad2deg: r => (r*180)/Math.PI,
};

function makePrintFn(output) {
  return (...args) => output.push(
    args.map(a => typeof a==="number"
      ? (Number.isInteger(a) ? String(a) : a.toFixed(4).replace(/\.?0+$/,""))
      : String(a)
    ).join(" ")
  );
}

export function runCode(rawCode, numJoints) {
  const output = [];
  const printFn = makePrintFn(output);
  const jsCode = rawCode
    .replace(/#[^\n]*/g, m => "//"+m.slice(1))
    .replace(/^(\s*)([a-zA-Z_$][a-zA-Z0-9_$]*)\s*(?<![+\-*/%&|^!=<>])=(?![=>])/gm, "$1var $2 =");
  try {
    const fn = new Function(...Object.keys(MATH_API), "print",
      jsCode + "\nreturn typeof joint_angles!=='undefined'?joint_angles:undefined;"
    );
    const result = fn(...Object.values(MATH_API), printFn);
    if (result===undefined) return { angles:null, output, error:"Set joint_angles = [...] at the end." };
    if (!Array.isArray(result)) return { angles:null, output, error:"joint_angles must be an array." };
    if (result.length!==numJoints) return { angles:null, output, error:`Need ${numJoints} values in joint_angles for this mission.` };
    if (result.some(isNaN)) return { angles:null, output, error:"joint_angles contains NaN — check for sqrt of negative or ÷0." };
    return { angles:result, output, error:null };
  } catch(e) {
    return { angles:null, output, error:e.message };
  }
}

export function runMatlabReal(rawCode, numJoints) {
  try {
    const result = executeScript(rawCode, {});
    const rawOut = (result.output === "No output." || !result.output) ? "" : result.output;
    const output = rawOut ? rawOut.split("\n").filter(Boolean) : [];
    const wv = (result.workspace || []).find(v => v.name === "joint_angles");
    if (!wv) return { angles:null, output, error:"Set joint_angles = [...] at the end." };
    const flat = Array.isArray(wv.value) ? wv.value.flat(Infinity).map(Number) : [Number(wv.value)];
    if (flat.length !== numJoints) return { angles:null, output, error:`Need ${numJoints} values in joint_angles for this mission.` };
    if (flat.some(isNaN)) return { angles:null, output, error:"joint_angles contains NaN — check for sqrt of negative or ÷0." };
    return { angles:flat, output, error:null };
  } catch(e) {
    return { angles:null, output:[], error:e.message };
  }
}

export async function runPythonReal(userCode, numJoints) {
  const output = [];
  try {
    const pyodide = await getPyodide();
    pyodide.setStdout({ batched: (msg) => output.push(msg) });
    pyodide.setStderr({ batched: (msg) => output.push("⚠ " + msg) });
    const wrapped =
      `from math import *\n${userCode}\ntry:\n    _rfl_result = list(joint_angles)\nexcept NameError:\n    _rfl_result = None`;
    await pyodide.runPythonAsync(wrapped);
    const proxy = pyodide.globals.get("_rfl_result");
    if (proxy === null || proxy === undefined) {
      return { angles:null, output, error:"Set joint_angles = [...] at the end." };
    }
    const arr = proxy.toJs ? proxy.toJs() : Array.from(proxy);
    if (typeof proxy.destroy === "function") proxy.destroy();
    const numbers = arr.map(Number);
    if (numbers.length !== numJoints) return { angles:null, output, error:`Need ${numJoints} values in joint_angles for this mission.` };
    if (numbers.some(isNaN)) return { angles:null, output, error:"joint_angles contains NaN — check for sqrt of negative or ÷0." };
    return { angles:numbers, output, error:null };
  } catch(e) {
    return { angles:null, output, error:e.message };
  }
}

// ================================================================
//  MATLAB TEXT GENERATOR  —  live matrix display
// ================================================================
function fmt(v, w=8) {
  if (v === undefined || v === null || isNaN(v)) return "    ?   ".padStart(w);
  const s = v>=0 ? " "+v.toFixed(4) : v.toFixed(4);
  return s.padStart(w);
}

function matRow(row) {
  if (!row) return "[ ? ]";
  return `[ ${row.map(v=>fmt(v)).join("  ")} ]`;
}

export function generateMatlabText(angles, lengths, mission, highlightJoint) {
  if (!angles || !lengths || angles.length===0 || lengths.length===0) return "% (run code first)";
  const n = Math.min(angles.length, lengths.length);
  const lines = [];

  lines.push(`%% Robot Arm — Forward Kinematics`);
  lines.push(`%% Mission: ${mission.title}`);
  lines.push(`%% ${angles.slice(0,n).map((a,i)=>`θ${i+1} = ${a.toFixed(2)}°`).join(",  ")}`);
  lines.push(``);

  let Tcum = eye4();

  for (let i=0;i<n;i++) {
    const isHigh = highlightJoint===null || highlightJoint>=i+1;
    const dim = !isHigh ? "%% (not yet applied)" : "";
    const t = (angles[i]*Math.PI)/180;
    const L = lengths[i];

    lines.push(`%%${"─".repeat(42)} Joint ${i+1} ${dim}`);
    lines.push(`t${i+1} = deg2rad(${angles[i].toFixed(2)});   %% = ${t.toFixed(4)} rad`);
    lines.push(``);

    if (isHigh) {
      const Rzm = Rz(t);
      const Txym = Txy(L,0);
      lines.push(`Rz(t${i+1}) =`);
      Rzm.forEach(row => lines.push(`    ${matRow(row)}`));
      lines.push(``);
      lines.push(`Txy(${L}, 0) =`);
      Txym.forEach(row => lines.push(`    ${matRow(row)}`));
      lines.push(``);

      Tcum = mul4(mul4(Tcum, Rzm), Txym);
      const label = i===0
        ? "Rz(t1) * Txy(L1, 0)"
        : `T_${Array.from({length:i},(_,k)=>k+1).join("..")} * Rz(t${i+1}) * Txy(L${i+1}, 0)`;
      lines.push(`T_${Array.from({length:i+1},(_,k)=>k+1).join("..")} = ${label} =`);
      Tcum.forEach((row,ri) => {
        const note = ri===0 ? `  %% pos-x = ${Tcum[0][3].toFixed(3)}`
                   : ri===1 ? `  %% pos-y = ${Tcum[1][3].toFixed(3)}` : "";
        lines.push(`    ${matRow(row)}${note}`);
      });
      lines.push(``);
    } else {
      lines.push(`%% (step forward to reveal joint ${i+1})`);
      lines.push(``);
    }
  }

  const joints = fk(angles.slice(0,n), lengths.slice(0,n));
  const tip = joints[joints.length-1];
  const psi = (Math.atan2(Tcum[1][0], Tcum[0][0])*180)/Math.PI;
  const detR = Tcum[0][0]*Tcum[1][1]-Tcum[0][1]*Tcum[1][0];

  lines.push(`%%${"─".repeat(42)} End Effector`);
  lines.push(`x  = T_total(1,4) = ${tip.x.toFixed(3)} mm`);
  lines.push(`y  = T_total(2,4) = ${tip.y.toFixed(3)} mm`);
  lines.push(`ψ  = atan2(T(2,1), T(1,1)) = ${psi.toFixed(3)}°`);
  lines.push(`det(R) = ${detR.toFixed(6)}   %% must be 1.0 for valid rotation`);

  const dx=tip.x-mission.targetX, dy=tip.y-mission.targetY;
  const dist=Math.sqrt(dx*dx+dy*dy);
  lines.push(``);
  lines.push(`%% Distance to target: ${dist.toFixed(2)} mm  ${dist<mission.tolerance?"✓ WITHIN TOLERANCE":"✗ not there yet"}`);

  return lines.join("\n");
}
