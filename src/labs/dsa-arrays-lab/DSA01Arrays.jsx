import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { reflow } from "../../components/exercise/reflow.js";
import { useExerciseRun } from "../../components/exercise/useExerciseRun.js";
import { useLabDraft, useLabSolved } from "../../hooks/useLabProgress.js";
import { fillBlanks } from "../../utils/fillBlanks.ts";
import ExerciseGuide, { RunReport } from "../../components/exercise/ExerciseGuide.jsx";
import { answerText, runJs, runPython } from "../../components/exercise/runExercise.js";
import { LESSONS_DATA, PY_BLANKS, PY_SOLUTIONS, PY_STARTERS } from "./lessons.js";
import { pythonChecks, tests } from "./checks.js";
import { guides } from "./guides.js";
import { useThemeColors, withAlpha } from "../../hooks/useThemeColors.js";
import { useGlobalTheme } from "../../context/ThemeContext.jsx";
import Editor from "@monaco-editor/react";
import { setupOpenCalcMonaco } from "../../utils/monacoThemes.js";

// ─────────────────────────────────────────────────────────────────────────────
//  DSA SERIES — LAB 01: ARRAYS & MEMORY
//  Theme: serious hacker workstation. Fixed-hex canvas colors.
//  Canvas cannot resolve CSS variables — always use hex here.
// ─────────────────────────────────────────────────────────────────────────────

// Canvas-safe fixed palette (NOT CSS vars)
const HEX = {
  dark: {
    bg:      "#080c0f",
    surface: "#0d1117",
    panel:   "#111820",
    border:  "#1e2730",
    border2: "#263040",
    green:   "#00ff88",
    blue:    "#4fc3f7",
    amber:   "#ffb347",
    red:     "#ff4d6d",
    purple:  "#c084fc",
    muted:   "#3d5060",
    text:    "#c9d8e8",
    textDim: "#5a7080",
    bright:  "#e8f4ff",
    dim:     "#1e2a34",
  },
  light: {
    bg:      "#f8fafc",
    surface: "#ffffff",
    panel:   "#f1f5f9",
    border:  "#e2e8f0",
    border2: "#cbd5e1",
    green:   "#16a34a",
    blue:    "#2563eb",
    amber:   "#d97706",
    red:     "#dc2626",
    purple:  "#7c3aed",
    muted:   "#64748b",
    text:    "#1e293b",
    textDim: "#475569",
    bright:  "#0f172a",
    dim:     "#f1f5f9",
  },
};

// ── STEP TRACERS ─────────────────────────────────────────────────────────
// codePattern: string Monaco will search for in the user's code to highlight
// the line being executed at this step.

const traceInsert = (arr, idx, val) => {
  const steps = [], a = [...arr];
  steps.push({ state: [...a], highlight: null, note: `Insert ${val} at index ${idx} — need to shift elements right`, phase: "start", codePattern: "function " });
  for (let i = a.length - 1; i >= idx; i--) {
    a[i + 1] = a[i];
    steps.push({ state: [...a, 0].slice(0, a.length + 1), highlight: i, note: `Shift a[${i}] → a[${i+1}]`, phase: "shift", codePattern: "i - 1" });
  }
  a[idx] = val;
  steps.push({ state: [...a], highlight: idx, note: `Write ${val} at index ${idx} ✓`, phase: "write", codePattern: "= val" });
  return steps;
};

const traceDelete = (arr, idx) => {
  const steps = [], a = [...arr];
  steps.push({ state: [...a], highlight: idx, note: `Delete a[${idx}] = ${a[idx]} — shift elements left to fill gap`, phase: "start", codePattern: "function " });
  for (let i = idx; i < a.length - 1; i++) {
    a[i] = a[i + 1];
    steps.push({ state: [...a], highlight: i, note: `Shift a[${i+1}] → a[${i}]`, phase: "shift", codePattern: "i + 1" });
  }
  a.pop();
  steps.push({ state: [...a], highlight: null, note: `Done — length is now ${a.length}`, phase: "done", codePattern: "return" });
  return steps;
};

const traceBinarySearch = (arr, val) => {
  const steps = [];
  let lo = 0, hi = arr.length - 1;
  steps.push({ kind:"array", state: [...arr], lo, hi, mid: null, note: `lo=${lo}, hi=${hi} — begin search for ${val}`, found: -1, codePattern: "while" });
  while (lo <= hi) {
    const mid = lo + ((hi - lo) >> 1);
    steps.push({ kind:"array", state: [...arr], lo, hi, mid, note: `mid = ${mid}  →  arr[${mid}] = ${arr[mid]}`, found: -1, codePattern: "mid" });
    if (arr[mid] === val) {
      steps.push({ kind:"array", state: [...arr], lo, hi, mid, note: `arr[${mid}] === ${val} ✓ Found!`, found: mid, codePattern: "=== target" });
      break;
    }
    if (arr[mid] < val) {
      lo = mid + 1;
      steps.push({ kind:"array", state: [...arr], lo, hi, mid: null, note: `${arr[mid]} < ${val} → discard left half. lo = ${lo}`, found: -1, codePattern: "lo = mid" });
    } else {
      hi = mid - 1;
      steps.push({ kind:"array", state: [...arr], lo, hi, mid: null, note: `${arr[mid]} > ${val} → discard right half. hi = ${hi}`, found: -1, codePattern: "hi = mid" });
    }
  }
  if (steps[steps.length - 1].found === -1)
    steps.push({ kind:"array", state: [...arr], lo, hi, mid: null, note: `lo(${lo}) > hi(${hi}) — search space empty. Not found.`, found: -2, codePattern: "return -1" });
  return steps;
};

// ── LINKED LIST HELPERS ───────────────────────────────────────────────────
const listFrom = (arr) => {
  if (!arr.length) return null;
  let head = { val: arr[arr.length - 1], next: null };
  for (let i = arr.length - 2; i >= 0; i--) head = { val: arr[i], next: head };
  return head;
};
const listToArr = (head) => {
  const r = []; let c = head;
  while (c) { r.push(c.val); c = c.next; }
  return r;
};

// ── BST HELPERS ───────────────────────────────────────────────────────────
const _bstIns = (n, v) => {
  if (!n) return { val: v, left: null, right: null };
  if (v < n.val) return { ...n, left: _bstIns(n.left, v) };
  if (v > n.val) return { ...n, right: _bstIns(n.right, v) };
  return n;
};
const bstFromArr = (arr) => arr.reduce((root, v) => _bstIns(root, v), null);
const _inOrd = (n, r = []) => { if (!n) return r; _inOrd(n.left, r); r.push(n.val); _inOrd(n.right, r); return r; };

// ── LINKED LIST TRACERS ───────────────────────────────────────────────────
const traceListTraverse = (head, target) => {
  const steps = [];
  const nodes = listToArr(head);
  steps.push({ kind:"list", nodes, highlight: -1, note: `current = head  →  list is [${nodes.join(" → ")}]`, phase:"start", codePattern: "current =" });
  for (let i = 0; i < nodes.length; i++) {
    const found = nodes[i] === target;
    if (!found) {
      steps.push({ kind:"list", nodes, highlight: i, note: `current.val = ${nodes[i]} ≠ ${target}  →  advance current = current.next`, phase:"scan", codePattern: "current = current.next" });
    } else {
      steps.push({ kind:"list", nodes, highlight: i, note: `current.val = ${nodes[i]} === ${target} ✓  Found!`, phase:"found", codePattern: "current.val" });
      break;
    }
  }
  return steps;
};

const traceListInsertHead = (head, val) => {
  const steps = [];
  const nodes = listToArr(head);
  steps.push({ kind:"list", nodes, highlight: -1, newNode: val, note: `const newNode = { val: ${val}, next: null }  — allocate new node`, phase:"create", codePattern: "newNode =" });
  steps.push({ kind:"list", nodes, highlight: 0, newNode: val, note: `newNode.next = head  — point new node at current first node`, phase:"link", codePattern: "newNode.next" });
  const newNodes = [val, ...nodes];
  steps.push({ kind:"list", nodes: newNodes, highlight: 0, newNode: null, note: `return newNode  — new node IS the head ✓  O(1) — no loop needed!`, phase:"done", codePattern: "return newNode" });
  return steps;
};

const traceListDelete = (head, val) => {
  const steps = [];
  const nodes = listToArr(head);
  steps.push({ kind:"list", nodes, highlight: -1, note: `deleteFirst(list, ${val})  — scanning for target`, phase:"start", codePattern: "function " });
  if (nodes[0] === val) {
    steps.push({ kind:"list", nodes, highlight: 0, note: `head.val === ${val}  — target is HEAD, return head.next`, phase:"scan", codePattern: "head.val === val" });
    steps.push({ kind:"list", nodes: nodes.slice(1), highlight: -1, note: `Done. New HEAD is ${nodes[1] ?? "null"} ✓`, phase:"done", codePattern: "return head.next" });
    return steps;
  }
  for (let i = 0; i < nodes.length - 1; i++) {
    steps.push({ kind:"list", nodes, highlight: i, note: `current.next.val = ${nodes[i+1]}  — is it ${val}?`, phase:"scan", codePattern: "current.next.val === val" });
    if (nodes[i+1] === val) {
      steps.push({ kind:"list", nodes, highlight: i, deletedIdx: i+1, note: `Yes! current.next = current.next.next  — bypass node(${val})`, phase:"bypass", codePattern: "current.next = current.next.next" });
      const newNodes = [...nodes.slice(0, i+1), ...nodes.slice(i+2)];
      steps.push({ kind:"list", nodes: newNodes, highlight: -1, note: `Node ${val} removed ✓  return head`, phase:"done", codePattern: "return head" });
      return steps;
    }
    steps.push({ kind:"list", nodes, highlight: i, note: `No. current = current.next  →  advance`, phase:"scan", codePattern: "current = current.next" });
  }
  steps.push({ kind:"list", nodes, highlight: -1, note: `${val} not found — return head unchanged`, phase:"done", codePattern: "return head" });
  return steps;
};

const traceBSTSearch = (root, target) => {
  const steps = [];
  let node = root;
  const visited = [];   // nodes already passed through
  steps.push({ kind:"bst", tree: root, highlight: -1, found: false, path: [], note: `bstSearch(root, ${target})  — start at root`, codePattern: "function " });
  while (node) {
    steps.push({ kind:"bst", tree: root, highlight: node.val, found: false, path: [...visited], note: `node.val = ${node.val}  — is it ${target}?`, codePattern: "node.val === target" });
    if (node.val === target) {
      steps.push({ kind:"bst", tree: root, highlight: node.val, found: true, path: [...visited, node.val], note: `node.val === ${target} ✓  return true`, codePattern: "return true" });
      return steps;
    }
    if (target < node.val) {
      visited.push(node.val);
      steps.push({ kind:"bst", tree: root, highlight: node.val, found: false, path: [...visited], note: `${target} < ${node.val}  → go LEFT (discard entire right subtree)`, codePattern: "node.left" });
      node = node.left;
    } else {
      visited.push(node.val);
      steps.push({ kind:"bst", tree: root, highlight: node.val, found: false, path: [...visited], note: `${target} > ${node.val}  → go RIGHT (discard entire left subtree)`, codePattern: "node.right" });
      node = node.right;
    }
  }
  steps.push({ kind:"bst", tree: root, highlight: -1, found: false, path: [...visited], note: `Reached null — ${target} not in tree. return false`, codePattern: "return false" });
  return steps;
};


// ── MEMORY VISUALIZER ────────────────────────────────────────────────────
function MemoryViz({ arr, highlight, lo, hi, mid, found, phase, label, C }) {
  const BASE = 0x7fff1000;
  return (
    <div style={{ overflowX: "auto" }}>
      {/* Address row */}
      <div style={{ display: "flex", gap: 0, marginBottom: 2 }}>
        <div style={{ width: 56, flexShrink: 0 }} />
        {arr.map((_, i) => (
          <div key={i} style={{ width: 52, flexShrink: 0, textAlign: "center", fontSize: 7, color: C.muted, fontFamily: "monospace", letterSpacing: -0.5 }}>
            {`0x${(BASE + i * 4).toString(16)}`}
          </div>
        ))}
      </div>
      {/* Index row */}
      <div style={{ display: "flex", gap: 0, marginBottom: 3 }}>
        <div style={{ width: 56, flexShrink: 0, fontSize: 8, color: C.muted, fontFamily: "monospace", paddingTop: 4 }}>index</div>
        {arr.map((_, i) => (
          <div key={i} style={{ width: 52, flexShrink: 0, textAlign: "center", fontSize: 9, color: C.textDim, fontFamily: "monospace" }}>
            [{i}]
          </div>
        ))}
      </div>
      {/* Cells */}
      <div style={{ display: "flex", gap: 0, alignItems: "stretch" }}>
        <div style={{ width: 56, flexShrink: 0, fontSize: 8, color: C.muted, fontFamily: "monospace", paddingTop: 14 }}>mem</div>
        {arr.map((v, i) => {
          const isFound = found === i, isMid = mid === i, isHL = highlight === i;
          const inRange = lo !== undefined && hi !== undefined && i >= lo && i <= hi;
          let bg = C.dim, border = `1px solid ${C.border2}`, textCol = C.text;
          if (isFound) { bg = "#1a4020"; border = `1px solid ${C.green}`; textCol = C.green; }
          else if (isMid) { bg = "#1a1a40"; border = `1px solid ${C.blue}`; textCol = C.blue; }
          else if (isHL && phase === "shift") { bg = "#2a1a00"; border = `1px solid ${C.amber}`; textCol = C.amber; }
          else if (isHL && phase === "write") { bg = "#0f2010"; border = `1px solid ${C.green}`; textCol = C.green; }
          else if (isHL) { bg = "#2a0810"; border = `1px solid ${C.red}`; textCol = C.red; }
          else if (inRange) { bg = "#0d1420"; border = `1px solid #1e2d45`; }
          return (
            <div key={i} style={{ width: 52, flexShrink: 0 }}>
              <div style={{ height: 44, background: bg, border, borderRadius: 3, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "monospace", fontSize: 13, fontWeight: 600, color: textCol, transition: "all .18s" }}>
                {v}
              </div>
              <div style={{ height: 14, display: "flex", alignItems: "center", justifyContent: "center", gap: 2 }}>
                {lo === i && <span style={{ fontSize: 8, color: C.purple, fontFamily: "monospace" }}>lo</span>}
                {mid === i && <span style={{ fontSize: 8, color: C.blue, fontFamily: "monospace" }}>mid</span>}
                {hi === i && <span style={{ fontSize: 8, color: C.purple, fontFamily: "monospace" }}>hi</span>}
              </div>
            </div>
          );
        })}
      </div>
      {label && (
        <div style={{ marginTop: 10, fontFamily: "monospace", fontSize: 11, color: C.textDim, lineHeight: 1.5, padding: "6px 10px", background: C.dim, borderRadius: 4, borderLeft: `2px solid ${C.border2}` }}>
          {label}
        </div>
      )}
    </div>
  );
}

// ── COMPLEXITY CHART — uses canvas-safe hex colors ───────────────────────
function ComplexityChart({ active, C }) {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = C.panel;
    ctx.fillRect(0, 0, W, H);

    const PAD = 36, plotW = W - PAD * 2, plotH = H - PAD * 2;
    const maxN = 100, maxOps = 200;

    // Grid lines
    ctx.strokeStyle = C.border;
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= 4; i++) {
      const x = PAD + i * (plotW / 4);
      const y = PAD + i * (plotH / 4);
      ctx.beginPath(); ctx.moveTo(x, PAD); ctx.lineTo(x, PAD + plotH); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(PAD, y); ctx.lineTo(PAD + plotW, y); ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = C.muted; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(PAD, PAD); ctx.lineTo(PAD, PAD + plotH); ctx.lineTo(PAD + plotW, PAD + plotH);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = C.muted; ctx.font = `9px monospace`;
    ctx.fillText("n (input size)", PAD + plotW / 2 - 24, H - 6);
    ctx.save(); ctx.translate(12, PAD + plotH / 2 + 20); ctx.rotate(-Math.PI / 2);
    ctx.fillText("operations", 0, 0); ctx.restore();

    const curves = [
      { key: "1",     label: "O(1)",     fn: () => 1,                           col: C.green  },
      { key: "log n", label: "O(log n)", fn: n => Math.log2(n + 1) * 10,        col: C.blue   },
      { key: "n",     label: "O(n)",     fn: n => n * 2,                        col: C.amber  },
    ];

    curves.forEach(({ key, label, fn, col }) => {
      const isActive = active && active.includes(key);
      ctx.strokeStyle = isActive ? col : col + "44";
      ctx.lineWidth   = isActive ? 2.5 : 1;
      ctx.setLineDash([]);
      ctx.beginPath();
      let first = true;
      for (let n = 1; n <= maxN; n++) {
        const ops = fn(n);
        const x = PAD + (n / maxN) * plotW;
        const y = PAD + plotH - (Math.min(ops, maxOps) / maxOps) * plotH;
        first ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        first = false;
      }
      ctx.stroke();

      // Label at 80% of the way across
      const lN = maxN * 0.8;
      const lOps = fn(lN);
      const lx = PAD + (lN / maxN) * plotW + 4;
      const ly = PAD + plotH - (Math.min(lOps, maxOps) / maxOps) * plotH;
      if (ly > PAD + 6 && ly < PAD + plotH - 4) {
        ctx.fillStyle = isActive ? col : col + "66";
        ctx.font = `${isActive ? "bold " : ""}${isActive ? 10 : 9}px monospace`;
        ctx.fillText(label, lx, ly);
      }
    });
  }, [active, C]);

  return (
    <canvas
      ref={canvasRef}
      width={300} height={160}
      style={{ width: "100%", borderRadius: 6, border: `1px solid ${C.border}`, display: "block" }}
    />
  );
}

// ── LIST VISUALIZER ──────────────────────────────────────────────────────
function ListViz({ nodes, highlight, newNode, deletedIdx, note, C }) {
  const mono = "'JetBrains Mono','Fira Code',monospace";
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 0, marginBottom: 10 }}>
        {/* HEAD label */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginRight: 4 }}>
          <span style={{ fontSize: 8, color: C.green, fontFamily: mono, marginBottom: 2, fontWeight: 700 }}>HEAD</span>
          <span style={{ fontSize: 14, color: C.green }}>→</span>
        </div>

        {/* New node being inserted (shown before list) */}
        {newNode != null && (
          <>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              <span style={{ fontSize: 8, color: C.purple, fontFamily: mono, marginBottom: 2 }}>new</span>
              <div style={{ width: 40, height: 40, borderRadius: 6, background: `${C.purple}22`, border: `2px solid ${C.purple}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: mono, fontSize: 14, fontWeight: 700, color: C.purple }}>
                {newNode}
              </div>
            </div>
            <span style={{ fontSize: 14, color: C.purple, margin: "0 4px", alignSelf: "center", paddingTop: 14 }}>→</span>
          </>
        )}

        {/* List nodes */}
        {nodes.map((v, i) => {
          const isHL = highlight === i;
          const isDel = deletedIdx === i;
          let borderCol = C.border2, bgCol = C.dim, textCol = C.text;
          if (isDel)  { borderCol = C.red;    bgCol = `${C.red}20`;    textCol = C.red; }
          else if (isHL) { borderCol = C.blue; bgCol = `${C.blue}20`; textCol = C.blue; }
          return (
            <div key={i} style={{ display: "flex", alignItems: "center" }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                <span style={{ fontSize: 8, color: C.muted, fontFamily: mono, marginBottom: 2 }}>[{i}]</span>
                <div style={{
                  width: 40, height: 40, borderRadius: 6,
                  background: bgCol, border: `2px solid ${borderCol}`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontFamily: mono, fontSize: 14, fontWeight: 700, color: textCol,
                  transition: "all .18s",
                  opacity: isDel ? 0.4 : 1,
                  textDecoration: isDel ? "line-through" : "none",
                }}>
                  {v}
                </div>
              </div>
              {i < nodes.length - 1 ? (
                <span style={{ fontSize: 12, color: isDel && deletedIdx === i ? C.red : C.muted, margin: "0 3px", paddingTop: 14 }}>→</span>
              ) : (
                <span style={{ fontSize: 11, color: C.muted, margin: "0 6px", paddingTop: 14, fontFamily: mono }}>→ null</span>
              )}
            </div>
          );
        })}
        {nodes.length === 0 && (
          <span style={{ fontSize: 11, color: C.muted, fontFamily: mono, paddingTop: 14 }}>null (empty list)</span>
        )}
      </div>
      {note && (
        <div style={{ fontFamily: mono, fontSize: 11, color: C.textDim, lineHeight: 1.5, padding: "6px 10px", background: C.dim, borderRadius: 4, borderLeft: `2px solid ${C.border2}` }}>
          {note}
        </div>
      )}
    </div>
  );
}

// ── BST VISUALIZER ────────────────────────────────────────────────────────
function TreeNode({ node, highlight, found, path = [], C, depth = 0 }) {
  if (!node) return <div style={{ width: 44, opacity: 0 }} />;
  const mono = "'JetBrains Mono','Fira Code',monospace";
  const isHL    = highlight === node.val;
  const isFound = found && isHL;
  const isVisited = path.includes(node.val) && !isHL;

  let bg, border, color, shadow, badge;
  if (isFound)   { bg = `${C.green}28`; border = C.green; color = C.green; shadow = `0 0 14px ${C.green}55`; badge = "✓"; }
  else if (isHL) { bg = `${C.blue}28`;  border = C.blue;  color = C.blue;  shadow = `0 0 14px ${C.blue}55`; badge = "→"; }
  else if (isVisited) { bg = `${C.muted}18`; border = C.muted; color = C.muted; shadow = "none"; badge = "✔"; }
  else           { bg = C.dim; border = C.border2; color = C.text; shadow = "none"; badge = null; }

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      {/* Node circle */}
      <div style={{ position: "relative" }}>
        <div style={{
          width: 44, height: 44, borderRadius: "50%",
          background: bg, border: `2px solid ${border}`,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontFamily: mono, fontSize: 13, fontWeight: 700, color,
          transition: "all .25s", boxShadow: shadow,
          opacity: (!isHL && !isFound && !isVisited) ? 0.55 : 1,
        }}>
          {node.val}
        </div>
        {badge && (
          <div style={{
            position: "absolute", top: -6, right: -6,
            width: 16, height: 16, borderRadius: "50%",
            background: isFound ? C.green : isHL ? C.blue : C.muted,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 8, color: "#000", fontWeight: 900,
          }}>
            {badge}
          </div>
        )}
      </div>

      {/* Children + connector lines */}
      {(node.left || node.right) && (
        <div style={{ display: "flex", gap: Math.max(6, 36 - depth * 10), marginTop: 6 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            {node.left && (
              <div style={{ fontSize: 8, color: C.muted, fontFamily: mono, marginBottom: 1, opacity: 0.6 }}>L</div>
            )}
            <TreeNode node={node.left}  highlight={highlight} found={found} path={path} C={C} depth={depth+1} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            {node.right && (
              <div style={{ fontSize: 8, color: C.muted, fontFamily: mono, marginBottom: 1, opacity: 0.6 }}>R</div>
            )}
            <TreeNode node={node.right} highlight={highlight} found={found} path={path} C={C} depth={depth+1} />
          </div>
        </div>
      )}
    </div>
  );
}

function TreeViz({ tree, highlight, found, path = [], note, C }) {
  const mono = "'JetBrains Mono','Fira Code',monospace";

  // Build human-readable breadcrumb from path
  const crumbs = path.map((v, i) => {
    const isLast = i === path.length - 1;
    return (
      <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
        <span style={{
          fontSize: 10, fontFamily: mono, fontWeight: 700,
          color: isLast ? C.blue : C.muted,
          padding: "1px 6px", borderRadius: 3,
          background: isLast ? `${C.blue}20` : "transparent",
          border: `1px solid ${isLast ? C.blue : C.border}`,
          textDecoration: isLast ? "none" : "line-through",
          opacity: isLast ? 1 : 0.5,
        }}>
          {v}
        </span>
        {i < path.length - 1 && (
          <span style={{ color: C.muted, fontSize: 10 }}>→</span>
        )}
      </span>
    );
  });

  return (
    <div>
      {/* Decision breadcrumb trail */}
      {path.length > 0 && (
        <div style={{
          display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap",
          marginBottom: 10, padding: "5px 8px",
          background: C.dim, borderRadius: 4,
          border: `1px solid ${C.border}`,
          borderLeft: `3px solid ${found ? C.green : C.blue}`,
        }}>
          <span style={{ fontSize: 8, color: C.muted, fontFamily: mono, fontWeight: 700, marginRight: 4, textTransform: "uppercase", letterSpacing: "0.08em" }}>path</span>
          {crumbs}
          {highlight !== -1 && !found && (
            <>
              <span style={{ color: C.muted, fontSize: 10 }}>→</span>
              <span style={{ fontSize: 10, fontFamily: mono, fontWeight: 700, color: C.blue, padding: "1px 6px", borderRadius: 3, background: `${C.blue}20`, border: `1px solid ${C.blue}` }}>
                {highlight} ← checking
              </span>
            </>
          )}
          {found && (
            <>
              <span style={{ color: C.green, fontSize: 10 }}>→</span>
              <span style={{ fontSize: 10, fontFamily: mono, fontWeight: 700, color: C.green, padding: "1px 6px", borderRadius: 3, background: `${C.green}20`, border: `1px solid ${C.green}` }}>
                {highlight} ✓ FOUND
              </span>
            </>
          )}
        </div>
      )}

      {/* Tree render */}
      <div style={{ display: "flex", justifyContent: "center", padding: "4px 0 8px" }}>
        <TreeNode node={tree} highlight={highlight} found={found} path={path} C={C} />
      </div>

      {/* Note strip */}
      {note && (
        <div style={{ fontFamily: mono, fontSize: 11, color: C.textDim, lineHeight: 1.5, padding: "6px 10px", background: C.dim, borderRadius: 4, borderLeft: `2px solid ${found ? C.green : C.blue}` }}>
          {note}
        </div>
      )}
    </div>
  );
}

// ── ANNOTATED PSEUDOCODE ──────────────────────────────────────────────────
// Each line can have an optional annotation explaining what it means
function PseudoBlock({ lines, C }) {
  const [hoveredLine, setHoveredLine] = useState(null);
  return (
    <div style={{ fontFamily: "monospace", fontSize: 13, lineHeight: 1.9, background: C.panel, border: `1px solid ${C.border}`, borderRadius: 8, overflow: "hidden" }}>
      {/* Header bar */}
      <div style={{ padding: "6px 14px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 8, background: C.dim }}>
        <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.1em", color: C.muted, textTransform: "uppercase" }}>pseudocode</span>
        <span style={{ fontSize: 9, color: C.muted }}>— hover a line to explain it</span>
      </div>
      {/* Lines */}
      <div style={{ padding: "8px 0" }}>
        {lines.map((line, i) => {
          const isHovered = hoveredLine === i;
          const isComment = line.code.trimStart().startsWith("//") || line.code.trimStart().startsWith("--");
          return (
            <div
              key={i}
              onMouseEnter={() => setHoveredLine(i)}
              onMouseLeave={() => setHoveredLine(null)}
              style={{
                display: "flex",
                flexDirection: "column",
                padding: "0 14px",
                background: isHovered && line.note ? `${C.blue}12` : "transparent",
                borderLeft: isHovered && line.note ? `3px solid ${C.blue}` : "3px solid transparent",
                cursor: line.note ? "help" : "default",
                transition: "background 0.1s",
              }}
            >
              {/* The code line */}
              <div style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 26 }}>
                <span style={{
                  color: isComment ? C.muted
                       : line.code.trimStart().startsWith("FUNCTION") || line.code.trimStart().startsWith("IF") || line.code.trimStart().startsWith("FOR") || line.code.trimStart().startsWith("WHILE") || line.code.trimStart().startsWith("RETURN") || line.code.trimStart().startsWith("ELSE")
                         ? C.blue : C.text,
                  whiteSpace: "pre",
                  flex: 1,
                }}>
                  {line.code}
                </span>
                {line.note && !isHovered && (
                  <span style={{ fontSize: 9, color: C.muted, opacity: 0.5 }}>(?)</span>
                )}
                {line.note && isHovered && (
                  <span style={{ fontSize: 9, color: C.blue, fontWeight: 600 }}>↑</span>
                )}
              </div>
              {/* Annotation bubble */}
              {isHovered && line.note && (
                <div style={{
                  margin: "2px 0 6px 0",
                  padding: "7px 12px",
                  background: `${C.blue}18`,
                  border: `1px solid ${C.blue}44`,
                  borderRadius: 6,
                  fontSize: 11,
                  color: C.text,
                  lineHeight: 1.6,
                }}>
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

// ── MAIN COMPONENT ──────────────────────────────────────────────────────────
export default function DSA01Arrays({ onBack }) {
  const T = useThemeColors();               // real app theme — CSS vars, DOM only
  const { isDarkGlobal } = useGlobalTheme();
  const HX = isDarkGlobal ? HEX.dark : HEX.light; // canvas-safe hex (canvas can't resolve CSS vars)

  // C = theme for DOM elements (uses real app theme tokens)
  const C = {
    bg:      T.bg,
    surface: T.surface,
    panel:   T.surface2,
    border:  T.border,
    border2: withAlpha(T.border, "cc"),
    green:   T.green,
    blue:    T.blue,
    amber:   T.amber,
    red:     T.red,
    purple:  T.purple,
    muted:   T.muted,
    text:    T.text,
    textDim: T.hint,
    bright:  T.text,
    dim:     T.surface2,
  };

  // Lesson accent colors (hex from HX so they work correctly)
  const ACCENT = { green: HX.green, blue: HX.blue, amber: HX.amber, purple: HX.purple, red: HX.red };
  const mono = "'JetBrains Mono','Fira Code','Cascadia Code',monospace";
  const sans = "'IBM Plex Sans','SF Pro Text',system-ui,sans-serif";

  // Build LESSONS with correct accent colors
  const LESSONS = useMemo(() =>
    LESSONS_DATA.map(l => ({ ...l, color: ACCENT[l.colorKey] })),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [isDarkGlobal]);

  const [lessonIdx, setLessonIdx] = useState(0);
  const [tab, setTab] = useState("concept");
  const [chosenLang, setLang] = useState("js");
  // Only the first lessons have a Python version; the others are JavaScript only.
  const lang = PY_STARTERS[lessonIdx] ? chosenLang : "js";
  // The learner's code for this lesson, kept when they switch lessons or close the lab.
  const [jsCode, setJsCode, resetJs] = useLabDraft("dsa-arrays", `${LESSONS_DATA[lessonIdx].title}:js`, LESSONS_DATA[lessonIdx].starterCode);
  const [pyCode, setPyCode, resetPy] = useLabDraft("dsa-arrays", `${LESSONS_DATA[lessonIdx].title}:py`, PY_STARTERS[lessonIdx]);
  const attempt = `${lessonIdx}:${lang}`;
  const { result: runResult, running, tried, run, clear } = useExerciseRun(attempt);
  const [traceSteps, setTraceSteps] = useState([]);
  const [traceIdx, setTraceIdx] = useState(0);

  // Monaco editor refs — used for line highlighting during trace
  const editorRef   = useRef(null);
  const monacoRef   = useRef(null);
  const decorRef    = useRef([]);   // active decoration IDs

  // Inject CSS for the trace highlight once
  useEffect(() => {
    const id = "dsa-trace-line-css";
    if (document.getElementById(id)) return;
    const el = document.createElement("style");
    el.id = id;
    el.textContent = `
      .trace-current-line {
        background: rgba(79, 195, 247, 0.13) !important;
        border-left: 3px solid #4fc3f7 !important;
      }
      .trace-current-line-error {
        background: rgba(255, 77, 109, 0.13) !important;
        border-left: 3px solid #ff4d6d !important;
      }
    `;
    document.head.appendChild(el);
    return () => el.remove();
  }, []);

  // Highlight the line in Monaco that matches the current trace step's codePattern
  const cur = traceSteps[traceIdx];
  useEffect(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    if (!editor || !monaco) return;
    const model = editor.getModel();
    if (!model) return;

    // Always clear previous decorations first
    decorRef.current = editor.deltaDecorations(decorRef.current, []);

    const pattern = cur?.codePattern;
    if (!pattern) return;

    const matches = model.findMatches(pattern, false, false, false, null, true);
    if (!matches.length) return;

    const ln = matches[0].range.startLineNumber;
    const isError = cur?.phase === "error";
    decorRef.current = editor.deltaDecorations([], [{
      range: new monaco.Range(ln, 1, ln, 999),
      options: {
        isWholeLine: true,
        className: isError ? "trace-current-line-error" : "trace-current-line",
      },
    }]);
    editor.revealLineInCenter(ln, 0 /* Immediate */);
  }, [cur]);
  // Solved lessons are saved to the account, so the ✓ marks come back on every device.
  const solved = useLabSolved("dsa-arrays");
  const completed = { has: i => solved.isSolved(LESSONS_DATA[i].title) };
  const [demoArr] = useState([12, 34, 56, 78, 90, 23, 45]);
  const [demoSorted] = useState([2, 5, 8, 12, 16, 23, 35, 42, 58, 72]);
  const [demoIdx, setDemoIdx] = useState(2);
  const [demoVal, setDemoVal] = useState(99);
  // Linked list demos
  const [demoList] = useState(listFrom([3, 7, 12, 19, 25]));
  const [demoListVal, setDemoListVal] = useState(7);
  const [demoInsertVal, setDemoInsertVal] = useState(5);
  // BST demo
  const [demoBST] = useState(bstFromArr([10, 5, 15, 2, 7, 12, 20]));
  const [demoBSTTarget, setDemoBSTTarget] = useState(7);

  const lesson = LESSONS[lessonIdx];
  const lc = lesson.color;
  const isComplete = completed.has(lessonIdx);
  const currentCode = lang === "js" ? jsCode : pyCode;
  const setCurrentCode = lang === "js" ? setJsCode : setPyCode;
  const currentBlanks = lang === "js" ? lesson.blanks : PY_BLANKS[lessonIdx] || [];
  const currentSols   = lang === "js" ? lesson.solutions : PY_SOLUTIONS[lessonIdx] || [];
  const currentStarter = lang === "js" ? lesson.starterCode : PY_STARTERS[lessonIdx];

  const switchLesson = (idx) => {
    setLessonIdx(idx);
    clear();
    setTraceSteps([]);
    setTraceIdx(0);
    setTab("concept");
  };

  const buildTrace = useCallback(() => {
    const l = LESSONS[lessonIdx];
    if (!l.hasTrace) return;
    let steps = [];
    if (l.traceType === "insert")         steps = traceInsert(demoArr, demoIdx, demoVal);
    if (l.traceType === "delete")         steps = traceDelete(demoArr, demoIdx);
    if (l.traceType === "binarySearch")   steps = traceBinarySearch(demoSorted, demoVal);
    if (l.traceType === "listTraverse")   steps = traceListTraverse(demoList, demoListVal);
    if (l.traceType === "listInsertHead") steps = traceListInsertHead(demoList, demoInsertVal);
    if (l.traceType === "listDelete")     steps = traceListDelete(demoList, demoListVal);
    if (l.traceType === "bstSearch")      steps = traceBSTSearch(demoBST, demoBSTTarget);
    setTraceSteps(steps);
    setTraceIdx(0);
  }, [LESSONS, lessonIdx, demoArr, demoSorted, demoIdx, demoVal, demoList, demoListVal, demoInsertVal, demoBST, demoBSTTarget]);

  // Build a trace using the SAME inputs as the lesson's test suite so the
  // trace matches exactly what just ran. Falls back to demo inputs when no
  // test-specific trace is defined.
  const buildTestTrace = useCallback((lessonId) => {
    const steps = (() => {
      switch (lessonId) {
        case 1: return traceInsert([1, 2, 3, 4, 5], 2, 99);
        case 2: return traceDelete([10, 20, 30, 40, 50], 2);
        case 4: return traceBinarySearch([1, 3, 5, 7, 9, 11, 13, 15, 17, 19], 7);
        case 5: return traceListTraverse(listFrom([1, 2, 3, 4, 5]), 3);
        case 6: return traceListInsertHead(listFrom([2, 3, 4]), 1);
        case 7: return traceListDelete(listFrom([1, 2, 3, 4, 5]), 3);
        case 8: return traceBSTSearch(bstFromArr([10, 5, 15, 2, 7, 12, 20]), 7);
        default: return null;
      }
    })();
    if (steps) { setTraceSteps(steps); setTraceIdx(0); }
    else buildTrace(); // fall back to demo trace
  }, [buildTrace]);

  const handleRun = async () => {
    const res = await run(() => (lang === "js"
      ? runJs({ code: jsCode, starter: lesson.starterCode, blanks: currentBlanks, test: tests[lessonIdx] })
      : runPython({ code: pyCode, blanks: currentBlanks, checks: pythonChecks[lessonIdx] })));
    if (!res) return;
    if (res.testResult?.ok) solved.markSolved(lesson.title);
    if (lesson.hasTrace && !res.error) buildTestTrace(lesson.id);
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

  // ── UI helpers ───────────────────────────────────────────────────────────
  const btn = (style = {}) => ({
    cursor: "pointer",
    fontFamily: mono,
    border: `1px solid ${C.border2}`,
    borderRadius: 4,
    background: "transparent",
    color: C.muted,
    fontSize: 11,
    padding: "0 10px",
    height: 26,
    ...style,
  });

  const label9 = { fontSize: 9, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", fontFamily: mono, color: C.muted };

  // Scanlines
  const scanlineStyle = {
    position: "fixed", inset: 0, pointerEvents: "none", zIndex: 9999,
    backgroundImage: "repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,0,0,0.025) 2px,rgba(0,0,0,0.025) 4px)",
  };

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", background: C.bg, fontFamily: sans, color: C.text, overflow: "hidden", position: "relative" }}>
      <div style={scanlineStyle} />

      {/* ═══ HEADER ═══ */}
      <div style={{ height: 48, background: C.surface, borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", padding: "0 18px", gap: 14, flexShrink: 0 }}>
        {onBack && (
          <button onClick={onBack} style={btn({ height: 28, display: "flex", alignItems: "center", gap: 5 })}>
            ‹ Back
          </button>
        )}

        {/* Badge */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 10px", borderRadius: 4, background: `${C.green}18`, border: `1px solid ${C.green}44` }}>
          <div style={{ width: 6, height: 6, borderRadius: "50%", background: C.green, boxShadow: `0 0 6px ${C.green}` }} />
          <span style={{ fontSize: 10, fontFamily: mono, color: C.green, letterSpacing: "0.12em", fontWeight: 700 }}>DSA SERIES</span>
        </div>

        <div style={{ fontSize: 14, fontWeight: 700, color: C.bright, letterSpacing: -0.3 }}>01 — Arrays &amp; Memory</div>
        <div style={{ fontSize: 11, color: C.textDim, fontFamily: mono }}>/dev/memory → O(1) access → O(n) mutation</div>

        {/* Lesson pills */}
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
                  display: "flex", alignItems: "center", gap: 5,
                  transition: "all 0.15s",
                }}
              >
                {done && <span style={{ fontSize: 8, color: C.green }}>✓</span>}
                {l.shortTitle}
              </button>
            );
          })}
        </div>
      </div>

      {/* ═══ BODY — 2 columns: LEFT concept | RIGHT (editor on top, output below) ═══ */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>

        {/* ── LEFT: Concept panel ── */}
        <div style={{ width: 380, minWidth: 300, maxWidth: 440, background: C.panel, borderRight: `1px solid ${C.border}`, display: "flex", flexDirection: "column", overflow: "hidden", flexShrink: 0 }}>

          {/* Lesson title + OS hook */}
          <div style={{ padding: "12px 16px 10px", borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5 }}>
              <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.1em", color: lc, background: `${lc}18`, border: `1px solid ${lc}30`, borderRadius: 3, padding: "2px 7px", fontFamily: mono, textTransform: "uppercase" }}>
                {lesson.osHook}
              </span>
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: C.bright, letterSpacing: -0.3 }}>{lesson.title}</div>
          </div>

          {/* Tabs */}
          <div style={{ display: "flex", borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
            {[["concept", "Concept"], ["pseudo", "Pseudocode"], ["demo", "Demo"]].map(([id, label]) => (
              <button key={id} onClick={() => setTab(id)} style={{
                flex: 1, padding: "8px 0",
                fontSize: 11, fontWeight: tab === id ? 700 : 400,
                color: tab === id ? lc : C.muted,
                background: "transparent", border: "none",
                borderBottom: `2px solid ${tab === id ? lc : "transparent"}`,
                cursor: "pointer", fontFamily: mono, letterSpacing: "0.04em", transition: "color .12s",
              }}>
                {label}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div style={{ flex: 1, overflowY: "auto", padding: "14px 16px" }}>

            {/* CONCEPT TAB */}
            {tab === "concept" && (
              <>
                {lesson.concept.map((b, i) => (
                  <div key={i} style={{ marginBottom: 22 }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: lc, letterSpacing: "0.1em", marginBottom: 6, textTransform: "uppercase", fontFamily: mono }}>{b.head}</div>
                    <pre style={{ fontSize: 13, color: C.textDim, lineHeight: 1.7, whiteSpace: "pre-wrap", margin: 0, fontFamily: mono }}>{reflow(b.body)}</pre>
                  </div>
                ))}

                {/* Complexity chart — always visible in concept tab */}
                <div style={{ marginTop: 24, paddingTop: 16, borderTop: `1px solid ${C.border}` }}>
                  <div style={{ ...label9, marginBottom: 8 }}>Complexity</div>
                  <ComplexityChart active={lesson.complexity.active} C={HX} />
                  <div style={{ marginTop: 8, fontSize: 11, color: lc, fontFamily: mono, fontWeight: 600 }}>{lesson.complexity.label}</div>
                </div>
              </>
            )}

            {/* PSEUDOCODE TAB */}
            {tab === "pseudo" && (
              <div>
                <div style={{ marginBottom: 12, padding: "8px 12px", background: `${lc}10`, border: `1px solid ${lc}30`, borderRadius: 6, fontSize: 11, color: C.textDim, lineHeight: 1.6, fontFamily: mono }}>
                  <span style={{ color: lc, fontWeight: 700 }}>How to use: </span>
                  Read the pseudocode top to bottom. <span style={{ color: lc }}>Hover any line</span> to see a plain-English explanation. Then go to the editor and fill in the blanks.
                </div>
                <PseudoBlock lines={lesson.pseudoLines} C={C} />
                <div style={{ marginTop: 12, padding: "8px 12px", background: `${C.amber}12`, border: `1px solid ${C.amber}30`, borderRadius: 6, fontSize: 11, color: C.textDim, lineHeight: 1.6, fontFamily: mono }}>
                  <span style={{ color: C.amber, fontWeight: 700 }}>Your job: </span>
                  The starter code in the editor has <code style={{ color: lc, background: `${lc}15`, padding: "1px 5px", borderRadius: 3 }}>___</code> blanks. Replace each blank with the correct code, guided by this pseudocode.
                </div>
              </div>
            )}

            {/* DEMO TAB */}
            {tab === "demo" && (
              <div>
                <div style={{ ...label9, marginBottom: 10 }}>Interactive Demo</div>

                {/* Array visualizer */}
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 9, color: C.muted, marginBottom: 6, fontFamily: mono }}>{lessonIdx === 4 ? "sorted array" : "working array"}</div>
                  <div style={{ display: "flex", gap: 3, flexWrap: "wrap" }}>
                    {(lessonIdx === 4 ? demoSorted : demoArr).map((v, i) => (
                      <div key={i} style={{ width: 38, height: 38, background: C.dim, border: `1px solid ${C.border2}`, borderRadius: 3, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: mono, fontSize: 11, color: C.text }}>
                        <span>{v}</span>
                        <span style={{ fontSize: 7, color: C.muted }}>[{i}]</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Controls for insert */}
                {lessonIdx === 1 && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <div style={{ fontSize: 9, color: C.muted, fontFamily: mono }}>Try it — trace the shift operation:</div>
                    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <span style={{ fontSize: 10, color: C.textDim, fontFamily: mono, width: 30 }}>idx</span>
                      <input type="number" value={demoIdx} min={0} max={demoArr.length} onChange={e => setDemoIdx(+e.target.value)}
                        style={{ width: 50, padding: "3px 6px", background: C.dim, border: `1px solid ${C.border2}`, borderRadius: 3, color: C.text, fontFamily: mono, fontSize: 11 }} />
                      <span style={{ fontSize: 10, color: C.textDim, fontFamily: mono, width: 30 }}>val</span>
                      <input type="number" value={demoVal} onChange={e => setDemoVal(+e.target.value)}
                        style={{ width: 50, padding: "3px 6px", background: C.dim, border: `1px solid ${C.border2}`, borderRadius: 3, color: C.text, fontFamily: mono, fontSize: 11 }} />
                      <button onClick={() => { setTraceSteps(traceInsert(demoArr, demoIdx, demoVal)); setTraceIdx(0); setTab("demo"); }}
                        style={{ padding: "4px 12px", background: `${lc}18`, border: `1px solid ${lc}44`, borderRadius: 3, color: lc, fontSize: 10, cursor: "pointer", fontFamily: mono }}>
                        Trace
                      </button>
                    </div>
                  </div>
                )}

                {/* Controls for delete */}
                {lessonIdx === 2 && (
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <span style={{ fontSize: 10, color: C.textDim, fontFamily: mono, width: 30 }}>idx</span>
                    <input type="number" value={demoIdx} min={0} max={demoArr.length - 1} onChange={e => setDemoIdx(+e.target.value)}
                      style={{ width: 50, padding: "3px 6px", background: C.dim, border: `1px solid ${C.border2}`, borderRadius: 3, color: C.text, fontFamily: mono, fontSize: 11 }} />
                    <button onClick={() => { setTraceSteps(traceDelete(demoArr, demoIdx)); setTraceIdx(0); }}
                      style={{ padding: "4px 12px", background: `${lc}18`, border: `1px solid ${lc}44`, borderRadius: 3, color: lc, fontSize: 10, cursor: "pointer", fontFamily: mono }}>
                      Trace
                    </button>
                  </div>
                )}

                {/* Controls for binary search */}
                {lessonIdx === 4 && (
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <span style={{ fontSize: 10, color: C.textDim, fontFamily: mono, width: 50 }}>search</span>
                    <input type="number" value={demoVal} onChange={e => setDemoVal(+e.target.value)}
                      style={{ width: 60, padding: "3px 6px", background: C.dim, border: `1px solid ${C.border2}`, borderRadius: 3, color: C.text, fontFamily: mono, fontSize: 11 }} />
                    <button onClick={() => { setTraceSteps(traceBinarySearch(demoSorted, demoVal)); setTraceIdx(0); }}
                      style={{ padding: "4px 12px", background: `${lc}18`, border: `1px solid ${lc}44`, borderRadius: 3, color: lc, fontSize: 10, cursor: "pointer", fontFamily: mono }}>
                      Trace
                    </button>
                  </div>
                )}

                {/* Trace viewer */}
                {traceSteps.length > 0 && (
                  <div style={{ marginTop: 16 }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                      <div>
                        <span style={label9}>Step {traceIdx + 1} of {traceSteps.length}</span>
                        {cur?.codePattern && (
                          <span style={{ fontSize: 9, color: C.blue, fontFamily: mono, marginLeft: 8, opacity: 0.7 }}>
                            ↑ highlighted in editor
                          </span>
                        )}
                      </div>
                      <div style={{ display: "flex", gap: 3 }}>
                        {[["«", () => setTraceIdx(0)], ["‹", () => setTraceIdx(i => Math.max(0, i - 1))], ["›", () => setTraceIdx(i => Math.min(traceSteps.length - 1, i + 1))], ["»", () => setTraceIdx(traceSteps.length - 1)]].map(([lbl, fn], i) => (
                          <button key={i} onClick={fn} style={{ width: 26, height: 24, background: C.dim, border: `1px solid ${C.border2}`, borderRadius: 3, color: C.textDim, fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: mono }}>{lbl}</button>
                        ))}
                      </div>
                    </div>
                    <input type="range" min={0} max={traceSteps.length - 1} value={traceIdx} onChange={e => setTraceIdx(+e.target.value)} style={{ width: "100%", accentColor: lc, marginBottom: 10 }} />
                    {cur && <MemoryViz arr={cur.state} highlight={cur.highlight} lo={cur.lo} hi={cur.hi} mid={cur.mid} found={cur.found} phase={cur.phase} label={cur.note} C={C} />}
                  </div>
                )}

                {/* OS connection note */}
                <div style={{ marginTop: 20, padding: "10px 12px", background: C.dim, border: `1px solid ${C.border}`, borderRadius: 6, borderLeft: `3px solid ${lc}` }}>
                  <div style={{ fontSize: 9, fontWeight: 700, color: C.muted, letterSpacing: "0.1em", textTransform: "uppercase", fontFamily: mono, marginBottom: 4 }}>OS connection</div>
                  <div style={{ fontSize: 11, color: C.textDim, lineHeight: 1.6, fontFamily: mono }}>{lesson.osNote}</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── CENTER: Code editor ── */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", background: C.bg, overflow: "hidden", minWidth: 300 }}>

          {/* Editor toolbar */}
          <div style={{ minHeight: 44, background: C.surface, borderBottom: `1px solid ${C.border}`, display: "flex", flexWrap: "wrap", alignItems: "center", padding: "6px 14px", gap: 8, flexShrink: 0, whiteSpace: "nowrap" }}>

            {/* Run button */}
            <button
              onClick={handleRun}
              disabled={running}
              style={{
                height: 30, padding: "0 18px", borderRadius: 6,
                background: isComplete
                  ? `linear-gradient(135deg, ${C.green}, ${C.blue})`
                  : `linear-gradient(135deg, ${C.blue}, ${C.purple})`,
                border: "none",
                color: "#fff", fontSize: 12, fontWeight: 700,
                cursor: running ? "default" : "pointer",
                fontFamily: sans, letterSpacing: "0.02em",
                display: "flex", alignItems: "center", gap: 6,
                opacity: running ? 0.6 : 1,
                boxShadow: `0 0 12px ${C.blue}44`,
                transition: "all 0.2s ease-out",
              }}
            >
              <span style={{ fontSize: 9 }}>{running ? "⟳" : "▶"}</span>
              {running ? "Running…" : isComplete ? "Re-run" : "Run"}
            </button>

            <button onClick={handleStartOver} style={btn({ whiteSpace: "nowrap" })}>Start over</button>

            {lesson.hasTrace && (
              <button
                onClick={() => buildTestTrace(lesson.id)}
                style={{ height: 28, padding: "0 14px", borderRadius: 6, background: `linear-gradient(135deg, ${C.purple}, ${C.blue})`, border: "none", color: "#fff", fontSize: 11, fontWeight: 600, cursor: "pointer", fontFamily: sans, boxShadow: `0 0 10px ${C.purple}44` }}
                title="Replay the algorithm trace — highlights matching lines in your code as each step runs"
              >
                ▶ Trace
              </button>
            )}

            {isComplete && (
              <span style={{ fontSize: 10, color: C.green, background: `${C.green}14`, border: `1px solid ${C.green}40`, borderRadius: 12, padding: "3px 10px", fontFamily: mono, boxShadow: `0 0 8px ${C.green}30` }}>
                ✓ passing
              </span>
            )}

            {/* Language switcher */}
            <div style={{ marginLeft: "auto", display: "flex", gap: 4 }}>
              {[["js", "JS", "#f7df1e"], ["python", "Python", "#7dd3fc"]].filter(([id]) => id === "js" || PY_STARTERS[lessonIdx]).map(([id, label, accent]) => (
                <button key={id} onClick={() => { setLang(id); }} style={{
                  height: 24, padding: "0 10px", borderRadius: 4,
                  background: lang === id ? `${accent}18` : "transparent",
                  border: `1px solid ${lang === id ? accent : C.border2}`,
                  color: lang === id ? accent : C.muted,
                  fontSize: 10, fontWeight: 700, cursor: "pointer", fontFamily: mono,
                }}>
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

          {/* Monaco editor */}
          <div style={{ flex: 1, overflow: "hidden" }}>
            <Editor
              height="100%"
              language={lang === "python" ? "python" : "javascript"}
              value={currentCode}
              onChange={val => setCurrentCode(val || "")}
              beforeMount={monaco => { monacoRef.current = monaco; setupOpenCalcMonaco(monaco); }}
              onMount={editor => { editorRef.current = editor; }}
              theme={isDarkGlobal ? "open-calc-dark" : "open-calc-light"}
              options={{
                fontSize: 14,
                lineHeight: 24,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                wordWrap: "on",
                tabSize: 2,
                renderLineHighlight: "line",
                padding: { top: 16, bottom: 16 },
                smoothScrolling: true,
                cursorBlinking: "smooth",
                fontLigatures: true,
                fontFamily: "'JetBrains Mono','Fira Code','Cascadia Code',monospace",
                letterSpacing: 0.3,
              }}
            />
          </div>

          {/* ── BOTTOM: Results (always visible) + Trace (when active) ── */}
          <div style={{ flexShrink: 0, background: C.panel, borderTop: `1px solid ${C.border}`, maxHeight: "45%", overflowY: "auto", display: "flex", flexDirection: "column" }}>

            {/* Results header row */}
            <div style={{ padding: "10px 14px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 10, flexShrink: 0, background: C.surface }}>
              <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", fontFamily: mono, color: C.muted }}>Output</span>
              {isComplete && (
                <span style={{ fontSize: 10, color: C.green, background: `${HX.green}18`, border: `1px solid ${HX.green}44`, borderRadius: 10, padding: "2px 9px", fontFamily: mono }}>✓ passing</span>
              )}
              {traceSteps.length > 0 && (
                <>
                  <span style={{ color: C.border2, fontSize: 10 }}>|</span>
                  <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", fontFamily: mono, color: C.muted }}>Trace {traceIdx + 1}/{traceSteps.length}</span>
                  <div style={{ display: "flex", gap: 3 }}>
                    {[["«", () => setTraceIdx(0)], ["‹", () => setTraceIdx(i => Math.max(0, i - 1))], ["›", () => setTraceIdx(i => Math.min(traceSteps.length - 1, i + 1))], ["»", () => setTraceIdx(traceSteps.length - 1)]].map(([lbl, fn], i) => (
                      <button key={i} onClick={fn} style={{ width: 22, height: 20, borderRadius: 3, background: C.dim, border: `1px solid ${C.border2}`, color: C.textDim, fontSize: 11, cursor: "pointer", fontFamily: mono }}>{lbl}</button>
                    ))}
                  </div>
                  <input type="range" min={0} max={traceSteps.length - 1} value={traceIdx} onChange={e => setTraceIdx(+e.target.value)} style={{ flex: 1, maxWidth: 200, accentColor: HX.blue }} />
                </>
              )}
            </div>

            {/* Results body */}
            <div style={{ padding: "10px 14px", display: "flex", gap: 16, flexWrap: "wrap", minHeight: 80 }}>

              {/* Left: test checks */}
              <div style={{ flex: 1, minWidth: 240 }}>
                <RunReport
                  why={guides[lessonIdx].why}
                  result={runResult}
                  running={running}
                  idle="Read “What you need to know”, fill in the ___ blanks, then press Run."
                />
              </div>

              {/* Right: trace viz — dispatched by step kind */}
              {cur && (
                <div style={{ flex: 2, minWidth: 300, overflowX: "auto" }}>
                  {cur.kind === "list" && (
                    <ListViz nodes={cur.nodes} highlight={cur.highlight} newNode={cur.newNode ?? null} deletedIdx={cur.deletedIdx ?? -1} note={cur.note} C={HX} />
                  )}
                  {cur.kind === "bst" && (
                    <TreeViz tree={cur.tree} highlight={cur.highlight} found={!!cur.found} path={cur.path ?? []} note={cur.note} C={HX} />
                  )}
                  {(cur.kind === "array" || !cur.kind) && (
                    <MemoryViz arr={cur.state} highlight={cur.highlight} lo={cur.lo} hi={cur.hi} mid={cur.mid} found={cur.found} phase={cur.phase} label={cur.note} C={HX} />
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── RIGHT: OS note + Next ── (narrow, no trace) */}
        <div style={{ width: 280, flexShrink: 0, background: C.panel, borderLeft: `1px solid ${C.border}`, display: "flex", flexDirection: "column", overflow: "hidden" }}>

          {/* OS connection */}
          <div style={{ flex: 1, padding: "14px", overflowY: "auto" }}>
            <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", fontFamily: mono, color: C.muted, marginBottom: 8 }}>OS Connection</div>
            <div style={{ padding: "10px 12px", background: C.dim, border: `1px solid ${C.border}`, borderRadius: 6, borderLeft: `3px solid ${lc}` }}>
              <div style={{ fontSize: 11, color: C.textDim, lineHeight: 1.7, fontFamily: mono, whiteSpace: "pre-line" }}>{lesson.osNote}</div>
            </div>

            {/* Coming next */}
            {lessonIdx < LESSONS.length - 1 && (
              <div style={{ marginTop: 20 }}>
                <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", fontFamily: mono, color: C.muted, marginBottom: 8 }}>Next</div>
                <button onClick={() => switchLesson(lessonIdx + 1)} style={{
                  width: "100%", padding: "10px 14px", background: C.dim,
                  border: `1px solid ${C.border2}`, borderRadius: 6,
                  color: C.textDim, fontSize: 12, cursor: "pointer",
                  textAlign: "left", fontFamily: mono, display: "flex",
                  alignItems: "center", justifyContent: "space-between",
                }}>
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
