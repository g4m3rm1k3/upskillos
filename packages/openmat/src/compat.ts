// ── MATLAB compatibility warnings ─────────────────────────────────────────────

const COMPAT_CHECKS: Array<{ pattern: RegExp; message: string }> = [
  { pattern: /\b(dsolve|int|solve|vpasolve|fourier|laplace|ztrans|taylor)\s*\(/i,
    message: "This script uses Symbolic Math Toolbox solvers. OpenMAT does syms, diff, simplify, expand, subs, limit and sym2poly; integration and solving are numeric only (integral, fzero, ode45)." },
  { pattern: /\b(readtable|writetable|table|timetable|xlsread|xlswrite|readcell)\b/i,
    message: "This script uses MATLAB tables. OpenMAT reads and writes numeric CSV files (readmatrix, writematrix, csvread) and .mat files (load, save); tables are not supported yet." },
  { pattern: /\b(pdepe|fmincon|lsqnonlin|tf|ss|bode|lsim|step|fft2|imread|imshow|simulink)\s*\(/i,
    message: "This script calls a MATLAB toolbox function that OpenMAT does not have yet. Keep the numeric core and replace the toolbox call." },
  { pattern: /\bclassdef\b[^\n]*<\s*handle\b/i,
    message: "Handle classes (classdef ... < handle) run with value semantics in OpenMAT: a method must return the changed object, like obj = obj.update()." },
]

// Blank out string literals and % comments, so words inside disp('…') or a note never trigger a warning.
// A quote right after a name, a closing bracket, a dot or another quote is a transpose, not a string.
function codeOnly(source: string): string {
  return source.split(/\r?\n/).map(line => {
    let out = "", i = 0
    while (i < line.length) {
      const ch = line[i]
      if (ch === "%") break
      const before = out.trimEnd().slice(-1)
      if (ch === '"' || (ch === "'" && !/[\w)\]}.']/.test(before))) {
        let j = i + 1
        while (j < line.length && !(line[j] === ch && line[j + 1] !== ch)) j += line[j] === ch ? 2 : 1
        out += ch + ch
        i = j + 1
        continue
      }
      out += ch
      i++
    }
    return out
  }).join("\n")
}

export function detectMatlabCompatibilityWarnings(source: unknown): string[] {
  const text = codeOnly(String(source ?? ""))
  return COMPAT_CHECKS.filter(c => c.pattern.test(text)).map(c => c.message)
}
