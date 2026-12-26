// The lab's own matrix code: the row operations, what the exercises are compared with, and the steps
// that Step Through shows.
const cloneM = (M) => M.map((r) => [...r]);
export const fmtN = (v) => {
  if (Math.abs(v) < 1e-10) return "0";
  const r = Math.round(v * 10000) / 10000;
  return r % 1 === 0 ? String(r) : r.toFixed(4).replace(/\.?0+$/, "");
};

export const rowSwap = (M, a, b) => { const N = cloneM(M); [N[a], N[b]] = [N[b], N[a]]; return N; };
export const rowScale = (M, r, k) => { const N = cloneM(M); N[r] = N[r].map((v) => v * k); return N; };
export const rowAdd = (M, t, s, k) => { const N = cloneM(M); N[t] = N[t].map((v, c) => v + k * M[s][c]); return N; };

export const forwardElim = (M, capture = false) => {
  let A = cloneM(M);
  const rows = A.length, cols = A[0].length, steps = [];
  let pr = 0, swaps = 0;
  for (let col = 0; col < cols && pr < rows; col++) {
    let mx = pr;
    for (let r = pr + 1; r < rows; r++) if (Math.abs(A[r][col]) > Math.abs(A[mx][col])) mx = r;
    if (Math.abs(A[mx][col]) < 1e-10) continue;
    if (mx !== pr) {
      A = rowSwap(A, pr, mx); swaps++;
      if (capture) steps.push({ type:"swap", r1:pr, r2:mx, matrix:cloneM(A), note:`Partial pivot: swap R${pr+1} ↔ R${mx+1}  (largest |value| to top)`, code:`A = rowSwap(A, ${pr}, ${mx})` });
    }
    for (let r = pr + 1; r < rows; r++) {
      if (Math.abs(A[r][col]) < 1e-10) continue;
      const f = -A[r][col] / A[pr][col];
      A = rowAdd(A, r, pr, f);
      if (capture) steps.push({ type:"add", target:r, source:pr, factor:f, matrix:cloneM(A), note:`Eliminate: R${r+1} ← R${r+1} + (${fmtN(f)}) × R${pr+1}`, code:`A = rowAdd(A, ${r}, ${pr}, ${fmtN(f)})` });
    }
    pr++;
  }
  return { result: A, steps, swapCount: swaps };
};

export const backSub = (M, capture = false) => {
  let A = cloneM(M);
  const rows = A.length, steps = [];
  for (let r = rows - 1; r >= 0; r--) {
    const pc = A[r].findIndex((v) => Math.abs(v) > 1e-10);
    if (pc < 0) continue;
    if (Math.abs(A[r][pc] - 1) > 1e-10) {
      const k = 1 / A[r][pc];
      A = rowScale(A, r, k);
      if (capture) steps.push({ type:"scale", row:r, k, matrix:cloneM(A), note:`Scale pivot to 1: R${r+1} × (${fmtN(k)})`, code:`A = rowScale(A, ${r}, ${fmtN(k)})` });
    }
    for (let ab = 0; ab < r; ab++) {
      if (Math.abs(A[ab][pc]) < 1e-10) continue;
      const f = -A[ab][pc];
      A = rowAdd(A, ab, r, f);
      if (capture) steps.push({ type:"add", target:ab, source:r, factor:f, matrix:cloneM(A), note:`Clear above: R${ab+1} ← R${ab+1} + (${fmtN(f)}) × R${r+1}`, code:`A = rowAdd(A, ${ab}, ${r}, ${fmtN(f)})` });
    }
  }
  return { result: A, steps };
};


export const inverse = (M) => {
  const n = M.length;
  const aug = M.map((row, i) => [...row, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
  const { result: up } = forwardElim(aug, false);
  const { result: rref } = backSub(up, false);
  if (!rref.every((row, i) => Math.abs(row[i] - 1) < 1e-8)) return null;
  return rref.map((row) => row.slice(n));
};

const norm = (v) => Math.sqrt(v.reduce((s, x) => s + x * x, 0));
export const gramSchmidt = (M) => {
  const cols = Array.from({ length: M[0].length }, (_, j) => M.map((r) => r[j]));
  const Q = [];
  for (let j = 0; j < cols.length; j++) {
    let u = [...cols[j]];
    for (let i = 0; i < j; i++) { const dot = u.reduce((s, v, k) => s + v * Q[i][k], 0); u = u.map((v, k) => v - dot * Q[i][k]); }
    const n = norm(u);
    if (n < 1e-10) continue;
    Q.push(u.map((x) => x / n));
  }
  return M.map((_, r) => Q.map((q) => q[r]));
};

export const generateTrace = (lessonId, M) => {
  if (lessonId === 3) return forwardElim(M, true).steps;
  if (lessonId === 4) {
    const { steps: s1, result: up } = forwardElim(M, true);
    const { steps: s2 } = backSub(up, true);
    return [...s1, ...s2];
  }
  if (lessonId === 5) {
    const { steps, result, swapCount } = forwardElim(M, true);
    let d = Math.pow(-1, swapCount);
    for (let i = 0; i < result.length; i++) d *= result[i][i];
    const diagStr = result.map((_, i) => fmtN(result[i][i])).join(" × ");
    const finalDet = Math.abs(d) < 1e-10 ? 0 : d;
    return [...steps, { type:"det", matrix:result, note:`det = (−1)^${swapCount} × ${diagStr} = ${fmtN(finalDet)}`, code:`det = ${fmtN(finalDet)}` }];
  }
  if (lessonId === 6) {
    const n = M.length;
    const aug = M.map((row, i) => [...row, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
    const { steps: s1, result: up } = forwardElim(aug, true);
    const { steps: s2 } = backSub(up, true);
    return [...s1, ...s2];
  }
  return [];
};
