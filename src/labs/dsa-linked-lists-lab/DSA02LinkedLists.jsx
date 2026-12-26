import { useIsDark } from "../../utils/useIsDark.js";
import { useState, useRef, useEffect, useCallback } from "react";
import { useLabDraft, useLabSolved } from "../../hooks/useLabProgress.js";
import ExerciseGuide, { RunReport } from "../../components/exercise/ExerciseGuide.jsx";
import { answerText, runJs, runPython } from "../../components/exercise/runExercise.js";
import { reflow } from "../../components/exercise/reflow.js";
import { useExerciseRun } from "../../components/exercise/useExerciseRun.js";
import { LESSONS, PY_BLANKS, PY_SOLUTIONS, PY_STARTERS } from "./lessons.js";
import { nodeClass, pythonChecks, tests } from "./checks.js";
import { guides } from "./guides.js";
import { fillBlanks } from "../../utils/fillBlanks.ts";
import Editor from "@monaco-editor/react";
import { setupOpenCalcMonaco } from "../../utils/monacoThemes.js";

// ─────────────────────────────────────────────────────────────────────────────
//  DSA SERIES — APP 02: LINKED LISTS
//  Same aesthetic as App 01: mono everything, in the theme's colours.
//  New visual: animated node boxes with pointer arrows, not memory grid.
// ─────────────────────────────────────────────────────────────────────────────

const T = {
  panel: "var(--app-panel)",
  border: "var(--app-line)",
  border2: "var(--app-line-strong)",
  green: "var(--app-chart-green)",
  green2: "var(--app-chart-green)",
  blue: "var(--app-chart-blue)",
  amber: "var(--app-chart-orange)",
  red: "var(--app-chart-red)",
  purple: "var(--app-chart-purple)",
  cyan: "var(--app-chart-teal)",
  muted: "var(--app-muted)",
  dim: "var(--app-sunk)",
  text: "var(--app-text)",
  textDim: "var(--app-muted)",
  textBright: "var(--app-text)",
  mono: "'JetBrains Mono','Fira Code','Cascadia Code',monospace",
  sans: "'IBM Plex Sans','SF Pro Text',system-ui,sans-serif",
};

// ─────────────────────────────────────────────────────────────────────────────
//  INTERNAL LIST REPRESENTATION
//  We represent a linked list as an array of node objects for rendering.
//  Each node: { id, value, next (id or null) }
//  This mirrors how the kernel's task_struct works in memory.
// ─────────────────────────────────────────────────────────────────────────────
let _nodeId = 1;
const makeNode = (value) => ({ id: _nodeId++, value, next: null });

const arrayToList = (arr) => {
  if (!arr.length) return null;
  const nodes = arr.map((v) => makeNode(v));
  for (let i = 0; i < nodes.length - 1; i++) nodes[i].next = nodes[i + 1].id;
  return nodes;
};

const listToArray = (nodes) => {
  if (!nodes || !nodes.length) return [];
  const map = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const head = nodes[0];
  const result = [];
  let cur = head;
  let safety = 0;
  while (cur && safety < 100) {
    result.push(cur.value);
    cur = cur.next ? map[cur.next] : null;
    safety++;
  }
  return result;
};

// ─────────────────────────────────────────────────────────────────────────────
//  TRACE GENERATORS — produce step arrays for the visualizer
// ─────────────────────────────────────────────────────────────────────────────

const tracePrepend = (arr, val) => {
  const steps = [];
  const nodes = arrayToList([...arr]);

  steps.push({
    nodes: nodes ? [...nodes] : [],
    highlight: null,
    newNode: null,
    note: `State before prepend(${val}). head → ${arr[0] ?? "null"}`,
    phase: "start",
    pointers: { head: nodes?.[0]?.id ?? null },
  });

  const newNode = makeNode(val);
  steps.push({
    nodes: [newNode, ...(nodes || [])],
    highlight: newNode.id,
    newNode: newNode.id,
    note: `Allocate new node(${val}) somewhere in memory. next = null so far.`,
    phase: "alloc",
    pointers: { head: nodes?.[0]?.id ?? null, newNode: newNode.id },
  });

  newNode.next = nodes?.[0]?.id ?? null;
  steps.push({
    nodes: [newNode, ...(nodes || [])],
    highlight: newNode.id,
    newNode: newNode.id,
    note: `newNode.next = head  (point new node at old head)`,
    phase: "link",
    pointers: { head: nodes?.[0]?.id ?? null, newNode: newNode.id },
  });

  steps.push({
    nodes: [newNode, ...(nodes || [])],
    highlight: newNode.id,
    note: `head = newNode  ✓  Done in O(1) — no traversal needed.`,
    phase: "done",
    pointers: { head: newNode.id },
  });

  return steps;
};

const traceAppend = (arr, val) => {
  const steps = [];
  const nodes = arrayToList([...arr]);
  const nodeMap = nodes ? Object.fromEntries(nodes.map((n) => [n.id, n])) : {};

  steps.push({
    nodes: nodes ? [...nodes] : [],
    highlight: null,
    note: `Append(${val}). Must walk to the tail first — O(n).`,
    phase: "start",
    pointers: { head: nodes?.[0]?.id ?? null },
  });

  // Walk to tail
  let cur = nodes?.[0];
  while (cur?.next) {
    steps.push({
      nodes: nodes ? [...nodes] : [],
      highlight: cur.id,
      note: `cur = node(${cur.value}). cur.next exists → keep walking.`,
      phase: "walk",
      pointers: { head: nodes?.[0]?.id ?? null, cur: cur.id },
    });
    cur = nodeMap[cur.next];
  }
  if (cur) {
    steps.push({
      nodes: nodes ? [...nodes] : [],
      highlight: cur.id,
      note: `cur = node(${cur.value}). cur.next = null → this is the tail.`,
      phase: "tail",
      pointers: { head: nodes?.[0]?.id ?? null, cur: cur.id },
    });
  }

  const newNode = makeNode(val);
  const allNodes = [...(nodes || []), newNode];
  steps.push({
    nodes: allNodes,
    highlight: newNode.id,
    newNode: newNode.id,
    note: `Allocate new node(${val}).`,
    phase: "alloc",
    pointers: { head: nodes?.[0]?.id ?? null, cur: cur?.id ?? null },
  });

  if (cur) cur.next = newNode.id;
  steps.push({
    nodes: allNodes,
    highlight: newNode.id,
    note: `tail.next = newNode  ✓  Done. O(n) because of the walk.`,
    phase: "done",
    pointers: { head: nodes?.[0]?.id ?? null },
  });

  return steps;
};

const traceDelete = (arr, targetVal) => {
  const steps = [];
  const nodes = arrayToList([...arr]);
  if (!nodes) return steps;
  const nodeMap = Object.fromEntries(nodes.map((n) => [n.id, n]));

  steps.push({
    nodes: [...nodes],
    highlight: null,
    note: `Delete node with value ${targetVal}. Need prev pointer to rewire.`,
    phase: "start",
    pointers: { head: nodes[0].id },
  });

  // Special case: delete head
  if (nodes[0].value === targetVal) {
    steps.push({
      nodes: [...nodes],
      highlight: nodes[0].id,
      note: `Found target at head! head = head.next — no rewiring needed.`,
      phase: "found",
      pointers: { head: nodes[0].id },
    });
    const newNodes = nodes.slice(1);
    steps.push({
      nodes: newNodes,
      highlight: newNodes[0]?.id ?? null,
      note: `head = node(${newNodes[0]?.value ?? "null"})  ✓  O(1) delete.`,
      phase: "done",
      pointers: { head: newNodes[0]?.id ?? null },
    });
    return steps;
  }

  let prev = nodes[0],
    cur = nodeMap[nodes[0].next];
  steps.push({
    nodes: [...nodes],
    highlight: prev.id,
    note: `prev = head(${prev.value}), cur = node(${cur?.value}).`,
    phase: "walk",
    pointers: { head: nodes[0].id, prev: prev.id, cur: cur?.id },
  });

  while (cur) {
    if (cur.value === targetVal) {
      steps.push({
        nodes: [...nodes],
        highlight: cur.id,
        note: `Found! cur = node(${cur.value}). Rewire prev.next to skip cur.`,
        phase: "found",
        pointers: { head: nodes[0].id, prev: prev.id, cur: cur.id },
      });
      prev.next = cur.next;
      const newNodes = nodes.filter((n) => n.id !== cur.id);
      steps.push({
        nodes: newNodes,
        highlight: prev.id,
        note: `prev.next = cur.next  ✓  cur is now unreachable (garbage collected). O(1) pointer rewire.`,
        phase: "done",
        pointers: { head: nodes[0].id },
      });
      return steps;
    }
    steps.push({
      nodes: [...nodes],
      highlight: cur.id,
      note: `cur(${cur.value}) ≠ ${targetVal} → advance. prev = cur.`,
      phase: "walk",
      pointers: { head: nodes[0].id, prev: prev.id, cur: cur.id },
    });
    prev = cur;
    cur = nodeMap[cur.next];
  }

  steps.push({
    nodes: [...nodes],
    highlight: null,
    note: `Value ${targetVal} not found in list.`,
    phase: "notfound",
    pointers: { head: nodes[0].id },
  });
  return steps;
};

const traceReverse = (arr) => {
  const steps = [];
  const nodes = arrayToList([...arr]);
  if (!nodes || nodes.length < 2) return steps;
  const nodeMap = Object.fromEntries(nodes.map((n) => [n.id, n]));

  steps.push({
    nodes: [...nodes],
    highlight: null,
    note: `Reverse. Three pointers: prev=null, cur=head, next=null`,
    phase: "start",
    pointers: { head: nodes[0].id },
    prev: null,
    cur: nodes[0].id,
    nxt: null,
  });

  let prev = null;
  let cur = nodes[0];

  while (cur) {
    const next = cur.next ? nodeMap[cur.next] : null;
    steps.push({
      nodes: [...nodes],
      highlight: cur.id,
      note: `Save next = cur.next = ${next?.value ?? "null"}`,
      phase: "save",
      pointers: { head: nodes[0].id },
      prev: prev?.id ?? null,
      cur: cur.id,
      nxt: next?.id ?? null,
    });

    cur.next = prev ? prev.id : null;
    steps.push({
      nodes: [...nodes],
      highlight: cur.id,
      note: `cur.next = prev (${prev?.value ?? "null"}) — flip the arrow`,
      phase: "flip",
      pointers: { head: nodes[0].id },
      prev: prev?.id ?? null,
      cur: cur.id,
      nxt: next?.id ?? null,
    });

    prev = cur;
    cur = next;

    if (cur) {
      steps.push({
        nodes: [...nodes],
        highlight: cur.id,
        note: `Advance: prev = old cur, cur = saved next(${cur.value})`,
        phase: "advance",
        pointers: { head: nodes[0].id },
        prev: prev?.id ?? null,
        cur: cur.id,
        nxt: null,
      });
    }
  }

  steps.push({
    nodes: [...nodes].reverse(),
    highlight: prev?.id ?? null,
    note: `Done. head = prev = node(${prev?.value})  ✓  O(n), O(1) space.`,
    phase: "done",
    pointers: { head: prev?.id ?? null },
    prev: null,
    cur: null,
    nxt: null,
  });

  return steps;
};

const traceCycle = (arr, cycleAt) => {
  const steps = [];
  const vals = [...arr];
  const nodes = vals.map((v, i) => ({
    id: i,
    value: v,
    next: i < vals.length - 1 ? i + 1 : cycleAt >= 0 ? cycleAt : null,
  }));

  steps.push({
    nodes: [...nodes],
    slow: 0,
    fast: 0,
    note: `Floyd's cycle detection. slow and fast both start at head.`,
    phase: "start",
    hasCycle: cycleAt >= 0,
  });

  let slow = 0,
    fast = 0,
    safety = 0;
  while (safety < 20) {
    const nextFast =
      nodes[fast]?.next != null
        ? (nodes[nodes[fast].next]?.next ?? null)
        : null;
    if (nextFast === null && nodes[fast]?.next === null) {
      fast = null;
      break;
    }
    slow = nodes[slow].next;
    fast = nodes[nodes[fast].next]?.next ?? null;
    if (fast === null) break;
    safety++;

    steps.push({
      nodes: [...nodes],
      slow,
      fast,
      note: `slow → ${nodes[slow]?.value}, fast → ${fast !== null ? nodes[fast]?.value : "null"}  ${slow === fast ? "EQUAL — cycle detected!" : ""}`,
      phase: slow === fast ? "found" : "walk",
      hasCycle: cycleAt >= 0,
    });

    if (slow === fast) break;
  }

  if (fast === null) {
    steps.push({
      nodes: [...nodes],
      slow: null,
      fast: null,
      note: `fast reached null — no cycle. List terminates normally.`,
      phase: "nocycle",
      hasCycle: false,
    });
  }

  return steps;
};

// ── LINKED LIST VISUALIZER ────────────────────────────────────────────────────
const NodeBox = ({
  node,
  isHighlight,
  isNew,
  isSlow,
  isFast,
  isPrev,
  isCur,
  isHead,
  color,
}) => {
  const border = isHighlight
    ? color
    : isNew
      ? T.green
      : isHead
        ? T.blue
        : T.border2;
  const bg = isHighlight
    ? `color-mix(in srgb, ${color} 8%, transparent)`
    : isNew
      ? `color-mix(in srgb, ${T.green} 6%, transparent)`
      : isHead
        ? `color-mix(in srgb, ${T.blue} 3%, transparent)`
        : T.dim;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 3,
      }}
    >
      {/* Pointer label above */}
      <div
        style={{
          height: 16,
          display: "flex",
          gap: 4,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {isHead && (
          <span
            style={{
              fontSize: 8,
              color: T.blue,
              fontFamily: T.mono,
              fontWeight: 700,
            }}
          >
            HEAD
          </span>
        )}
        {isSlow && (
          <span
            style={{
              fontSize: 8,
              color: T.amber,
              fontFamily: T.mono,
              fontWeight: 700,
            }}
          >
            slow
          </span>
        )}
        {isFast && (
          <span
            style={{
              fontSize: 8,
              color: T.red,
              fontFamily: T.mono,
              fontWeight: 700,
            }}
          >
            fast
          </span>
        )}
        {isPrev && (
          <span style={{ fontSize: 8, color: T.purple, fontFamily: T.mono }}>
            prev
          </span>
        )}
        {isCur && (
          <span style={{ fontSize: 8, color: T.green, fontFamily: T.mono }}>
            cur
          </span>
        )}
      </div>

      {/* Node box */}
      <div
        style={{
          display: "flex",
          borderRadius: 5,
          border: `1.5px solid ${border}`,
          background: bg,
          overflow: "hidden",
          boxShadow: isHighlight
            ? `0 0 10px color-mix(in srgb, ${color} 27%, transparent)`
            : isNew
              ? `0 0 8px color-mix(in srgb, ${T.green} 20%, transparent)`
              : "none",
          transition: "all .25s",
        }}
      >
        {/* Value cell */}
        <div
          style={{
            width: 46,
            height: 40,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: T.mono,
            fontSize: 14,
            fontWeight: 700,
            color: isHighlight ? color : isNew ? T.green : T.textBright,
            borderRight: `1px solid ${border}`,
          }}
        >
          {node.value}
        </div>
        {/* Next pointer cell */}
        <div
          style={{
            width: 26,
            height: 40,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: T.mono,
            fontSize: 9,
            color: T.muted,
          }}
        >
          {node.next !== null ? "→" : "∅"}
        </div>
      </div>

      {/* Node id hint */}
      <div style={{ fontSize: 7, color: T.muted, fontFamily: T.mono }}>
        id:{node.id}
      </div>
    </div>
  );
};

const LinkedListViz = ({ steps, stepIdx, color }) => {
  if (!steps || !steps.length) return null;
  const step = steps[Math.min(stepIdx, steps.length - 1)];
  const {
    nodes,
    highlight,
    newNode,
    pointers,
    slow,
    fast,
    prev: prevPtr,
    cur: curPtr,
    phase,
    note,
    hasCycle,
  } = step;

  const headId = pointers?.head ?? nodes?.[0]?.id;

  return (
    <div>
      {/* Node chain */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          gap: 0,
          overflowX: "auto",
          paddingBottom: 6,
          paddingTop: 4,
        }}
      >
        {(nodes || []).map((node, i) => (
          <div key={node.id} style={{ display: "flex", alignItems: "center" }}>
            <NodeBox
              node={node}
              isHighlight={node.id === highlight}
              isNew={node.id === newNode}
              isSlow={node.id === slow}
              isFast={node.id === fast}
              isPrev={node.id === prevPtr}
              isCur={node.id === curPtr}
              isHead={node.id === headId && i === 0}
              color={color}
            />
            {/* Arrow to next */}
            {i < nodes.length - 1 && (
              <div
                style={{
                  width: 28,
                  height: 2,
                  margin: "0 -1px",
                  marginBottom: 22,
                  background: `linear-gradient(90deg, ${T.border2}, ${T.muted})`,
                  position: "relative",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    right: -3,
                    top: -4,
                    color: T.muted,
                    fontSize: 10,
                    fontFamily: T.mono,
                  }}
                >
                  ›
                </div>
              </div>
            )}
            {/* Cycle back-arrow indicator */}
            {hasCycle &&
              node.next !== null &&
              nodes.findIndex((n) => n.id === node.next) < i && (
                <div
                  style={{
                    fontSize: 9,
                    color: T.red,
                    fontFamily: T.mono,
                    marginBottom: 22,
                    marginLeft: 2,
                  }}
                >
                  ↩
                </div>
              )}
          </div>
        ))}
        {/* null terminator */}
        <div
          style={{
            marginLeft: 4,
            marginBottom: 22,
            fontSize: 11,
            color: T.muted,
            fontFamily: T.mono,
            whiteSpace: "nowrap",
          }}
        >
          {phase === "nocycle" || (!hasCycle && nodes?.length) ? "→ null" : ""}
        </div>
      </div>

      {/* Note */}
      <div
        style={{
          marginTop: 8,
          padding: "8px 12px",
          background: T.dim,
          borderRadius: 4,
          borderLeft: `2px solid ${
            phase === "done"
              ? T.green
              : phase === "found"
                ? T.green
                : phase === "notfound" || phase === "nocycle"
                  ? T.amber
                  : phase === "flip" || phase === "alloc"
                    ? color
                    : T.border2
          }`,
          fontFamily: T.mono,
          fontSize: 11,
          color: T.textDim,
          lineHeight: 1.5,
        }}
      >
        {note}
      </div>

      {/* Phase badge */}
      <div style={{ marginTop: 6, display: "flex", gap: 6 }}>
        <span
          style={{
            fontSize: 9,
            fontFamily: T.mono,
            letterSpacing: "0.08em",
            color: color,
            background: `color-mix(in srgb, ${color} 8%, transparent)`,
            border: `1px solid color-mix(in srgb, ${color} 19%, transparent)`,
            borderRadius: 3,
            padding: "2px 7px",
          }}
        >
          {phase}
        </span>
      </div>
    </div>
  );
};

// ── OS CALLOUT ────────────────────────────────────────────────────────────────
const OSCallout = ({ lessonIdx }) => {
  const items = [
    {
      title: "/proc/[pid] — every process is a list node",
      body: "Open a terminal and run: ls /proc/ | head -20\nEach number is a PID. Each PID is a task_struct node\nin the kernel's linked list of processes.",
      cmd: "cat /proc/1/status | head -10",
    },
    {
      title: "kernel/fork.c — a new process joins a list",
      body: "When fork() creates a process, the kernel links\nit into the list of tasks beside a fixed starting\nnode. No walk is needed, so it takes the same time\nwith 10 processes or 10,000, like your prepend().",
      cmd: "ls -d /proc/[0-9]* | wc -l",
    },
    {
      title: "kernel/exit.c — list_del() removes on exit",
      body: "When exit() is called, do_exit() takes the process\nout of that list: two links change. O(1). Even with millions\nof other processes running.",
      cmd: "cat /proc/self/status | grep Pid",
    },
    {
      title: "/proc/self/maps — a list that became a tree",
      body: "Each line is one area of a program's memory.\nThe kernel used to link these in a list. Finding\nthe area for an address was a walk, so since\nLinux 6.1 they are kept in a tree instead.",
      cmd: "cat /proc/self/maps",
    },
    {
      title: "Deadlock detection via cycle finding",
      body: "Debug builds of Linux record which locks are\ntaken while others are held, and look for a cycle:\nthat is a possible deadlock. A graph can branch,\nso it needs a graph search, not two pointers.",
      cmd: "dmesg | grep -i deadlock | head -5",
    },
  ];
  const item = items[lessonIdx] || items[0];
  return (
    <div style={{ padding: "12px 14px" }}>
      <div
        style={{
          fontSize: 9,
          fontWeight: 700,
          color: T.muted,
          letterSpacing: "0.1em",
          textTransform: "uppercase",
          marginBottom: 8,
          fontFamily: T.mono,
        }}
      >
        OS Connection
      </div>
      <div
        style={{
          fontSize: 11,
          fontWeight: 700,
          color: T.green,
          fontFamily: T.mono,
          marginBottom: 6,
          lineHeight: 1.4,
        }}
      >
        {item.title}
      </div>
      <pre
        style={{
          fontSize: 10.5,
          color: T.textDim,
          lineHeight: 1.7,
          whiteSpace: "pre-wrap",
          margin: "0 0 10px",
          fontFamily: T.mono,
        }}
      >
        {reflow(item.body)}
      </pre>
      <div
        style={{
          padding: "5px 10px",
          background: "var(--app-sunk)",
          border: `1px solid color-mix(in srgb, ${T.green} 19%, transparent)`,
          borderRadius: 4,
          fontFamily: T.mono,
          fontSize: 10,
          color: T.green2,
        }}
      >
        $ {item.cmd}
      </div>
    </div>
  );
};

// ── COMPLEXITY TABLE ──────────────────────────────────────────────────────────
const ComplexityTable = ({ activeLesson }) => {
  const rows = [
    { op: "get(i)", arr: "O(1)", ll: "O(n)", note: "Array wins" },
    { op: "prepend", arr: "O(n)", ll: "O(1)", note: "List wins" },
    { op: "append", arr: "O(1)*", ll: "O(n)", note: "Array wins*" },
    { op: "insert(i)", arr: "O(n)", ll: "O(1)**", note: "List wins**" },
    { op: "delete(i)", arr: "O(n)", ll: "O(1)**", note: "List wins**" },
    { op: "search", arr: "O(n)", ll: "O(n)", note: "Equal" },
    { op: "cache perf", arr: "✓✓✓", ll: "✗", note: "Array wins" },
  ];
  return (
    <div style={{ padding: "10px 14px" }}>
      <div
        style={{
          fontSize: 9,
          fontWeight: 700,
          color: T.muted,
          letterSpacing: "0.1em",
          textTransform: "uppercase",
          marginBottom: 8,
          fontFamily: T.mono,
        }}
      >
        Array vs Linked List
      </div>
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontFamily: T.mono,
          fontSize: 10,
        }}
      >
        <thead>
          <tr>
            {["Operation", "Array", "List", ""].map((h, i) => (
              <th
                key={i}
                style={{
                  textAlign: "left",
                  padding: "3px 6px",
                  color: T.muted,
                  fontSize: 9,
                  borderBottom: `1px solid ${T.border}`,
                }}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr
              key={i}
              style={{ background: i % 2 === 0 ? "transparent" : `color-mix(in srgb, ${T.dim} 27%, transparent)` }}
            >
              <td style={{ padding: "4px 6px", color: T.textDim }}>{r.op}</td>
              <td
                style={{
                  padding: "4px 6px",
                  color: r.arr.startsWith("O(1)")
                    ? T.green
                    : r.arr === "✓✓✓"
                      ? T.green
                      : T.amber,
                }}
              >
                {r.arr}
              </td>
              <td
                style={{
                  padding: "4px 6px",
                  color: r.ll.startsWith("O(1)")
                    ? T.green
                    : r.ll === "O(n)"
                      ? T.amber
                      : T.red,
                }}
              >
                {r.ll}
              </td>
              <td style={{ padding: "4px 6px", color: T.muted, fontSize: 9 }}>
                {r.note}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div
        style={{
          marginTop: 6,
          fontSize: 9,
          color: T.muted,
          fontFamily: T.mono,
          lineHeight: 1.7,
        }}
      >
        * amortized &nbsp; ** requires pointer to prev node
      </div>
    </div>
  );
};

// ── MAIN ──────────────────────────────────────────────────────────────────────
export default function DSA02LinkedLists({ onBack }) {
  const isDark = useIsDark();
  const [lessonIdx, setLessonIdx] = useState(0);
  const [tab, setTab] = useState("concept");
  const [lang, setLang] = useState("js");
  // The learner's code for this lesson, kept when they switch lessons or close the lab.
  const [jsCode, setJsCode, resetJs] = useLabDraft("dsa-linked-lists", `${LESSONS[lessonIdx].title}:js`, LESSONS[lessonIdx].starterCode);
  const [pyCode, setPyCode, resetPy] = useLabDraft("dsa-linked-lists", `${LESSONS[lessonIdx].title}:py`, PY_STARTERS[lessonIdx]);
  const attempt = `${lessonIdx}:${lang}`;
  const { result: runResult, running, tried, run, clear } = useExerciseRun(attempt);
  const [traceSteps, setTraceSteps] = useState([]);
  const [traceIdx, setTraceIdx] = useState(0);
  // Solved lessons are saved to the account, so the ✓ marks come back on every device.
  const solved = useLabSolved("dsa-linked-lists");
  const completed = { has: i => solved.isSolved(LESSONS[i].title), size: LESSONS.filter(l => solved.isSolved(l.title)).length };
  const [demoVal, setDemoVal] = useState(99);
  const [demoTarget, setDemoTarget] = useState(3);
  const [demoArr] = useState([10, 20, 30, 40, 50]);

  const lesson = LESSONS[lessonIdx];
  const lc = lesson.color;
  const isComplete = completed.has(lessonIdx);

  const currentCode = lang === "js" ? jsCode : pyCode;
  const setCurrentCode = lang === "js" ? setJsCode : setPyCode;
  const currentBlanks =
    lang === "js" ? lesson.blanks : PY_BLANKS[lessonIdx] || [];
  const currentSols =
    lang === "js" ? lesson.solutions : PY_SOLUTIONS[lessonIdx] || [];
  const currentStarter =
    lang === "js" ? lesson.starterCode : PY_STARTERS[lessonIdx];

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
    if (l.traceType === "prepend") steps = tracePrepend(demoArr, demoVal);
    if (l.traceType === "append") steps = traceAppend(demoArr, demoVal);
    if (l.traceType === "delete") steps = traceDelete(demoArr, demoTarget);
    if (l.traceType === "reverse") steps = traceReverse(demoArr);
    if (l.traceType === "cycle") steps = traceCycle([1, 2, 3, 4, 5], 1);
    setTraceSteps(steps);
    setTraceIdx(0);
  }, [lessonIdx, demoArr, demoVal, demoTarget]);

  const handleRun = async () => {
    const res = await run(() => (lang === "js"
      ? runJs({ code: jsCode, starter: lesson.starterCode, blanks: currentBlanks, test: tests[lessonIdx] })
      : runPython({ code: pyCode, blanks: currentBlanks, checks: pythonChecks[lessonIdx], prelude: lessonIdx > 0 ? nodeClass : "" })));
    if (res?.testResult?.ok) {
      solved.markSolved(lesson.title);
      buildTrace();
    }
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

  const cur = traceSteps[traceIdx];

  return (
    <div className="h-full flex flex-col bg-app-bg text-app-text font-sans overflow-hidden relative">
      {/* ═══ HEADER ═══ */}
      <div className="h-12 bg-app-sunk border-b border-app-line flex items-center px-5 gap-4 shrink-0 shadow-sm relative z-10">
        {onBack && (
          <button
            onClick={onBack}
            className="h-7 px-3 rounded-md bg-app-panel hover:bg-app-accent-soft border border-transparent hover:border-app-line-strong text-app-muted hover:text-app-text text-[11px] cursor-pointer font-mono flex items-center gap-2 shrink-0 transition-colors"
          >
            ‹ Back
          </button>
        )}
        <div className="flex items-center gap-2 px-3 py-1 rounded-md bg-app-sunk border border-app-ok shadow-inner">
          <div className="w-1.5 h-1.5 rounded-full bg-app-ok animate-pulse" />
          <span className="text-[10px] font-mono text-app-ok tracking-widest font-bold uppercase">
            DSA SERIES
          </span>
        </div>
        <div className="text-sm font-bold text-app-text tracking-tight">
          02 — Linked Lists
        </div>
        <div className="text-[11px] text-app-muted font-mono flex items-center gap-2">
          <span>node → node → node → null</span>
          <span className="text-app-muted">|</span>
          <span className="text-app-ok">O(1) insert</span>
          <span className="text-app-muted">|</span>
          <span className="text-app-warn">O(n) access</span>
        </div>
        <div className="ml-auto flex gap-1.5 items-center bg-app-sunk p-1.5 rounded-full border border-app-line shadow-inner">
          {LESSONS.map((_, i) => (
            <div
              key={i}
              onClick={() => switchLesson(i)}
              className="w-2 h-2 rounded-full cursor-pointer transition-all duration-300"
              style={{
                background: completed.has(i)
                  ? LESSONS[i].color
                  : i === lessonIdx
                    ? `color-mix(in srgb, ${LESSONS[i].color} 53%, transparent)`
                    : T.border2,
                boxShadow: completed.has(i)
                  ? `0 0 8px ${LESSONS[i].color}`
                  : "none",
                transform: i === lessonIdx ? "scale(1.2)" : "scale(1)",
              }}
            />
          ))}
          <span className="text-[10px] text-app-muted font-mono ml-2 mr-1 font-semibold">
            {completed.size}/{LESSONS.length}
          </span>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden relative z-0">
        {/* ═══ SIDEBAR ═══ */}
        <div className="w-[21%] max-w-60 bg-app-sunk border-r border-app-line flex flex-col shrink-0 z-10">
          <div className="px-4 pt-4 pb-2 text-[10px] font-bold text-app-muted tracking-widest uppercase font-mono">
            Lessons
          </div>
          <div className="overflow-y-auto flex-1 px-2 pb-4 space-y-1">
            {LESSONS.map((l, i) => {
              const active = i === lessonIdx,
                done = completed.has(i);
              return (
                <div
                  key={i}
                  onClick={() => switchLesson(i)}
                  className={`px-3 py-2.5 rounded-xl cursor-pointer flex items-start gap-3 transition-all duration-200 border group ${
                    active 
                      ? 'bg-app-accent-soft border-app-line' 
                      : 'bg-transparent border-transparent hover:bg-app-accent-soft'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-md shrink-0 flex items-center justify-center text-[10px] font-bold font-mono transition-colors shadow-sm ${
                      done 
                        ? 'text-app-on-accent' 
                        : active 
                          ? 'text-app-on-accent' 
                          : 'text-app-muted bg-app-panel border border-app-line group-hover:bg-app-accent-soft'
                    }`}
                    style={{
                      background: done ? l.color : active ? l.color : undefined,
                      border: done ? `1px solid ${l.color}` : active ? `1px solid ${l.color}` : undefined,
                      boxShadow: (done || active) ? `0 2px 8px color-mix(in srgb, ${l.color} 25%, transparent)` : undefined,
                    }}
                  >
                    {done ? "✓" : i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className={`text-xs leading-snug truncate transition-colors ${active ? 'font-bold text-app-text' : 'font-medium text-app-muted group-hover:text-app-text'}`}>
                      {l.shortTitle}
                    </div>
                    <div className="text-[9px] text-app-muted mt-0.5 font-mono truncate uppercase tracking-wide">
                      {l.osHook}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <ComplexityTable activeLesson={lessonIdx} />
        </div>

        {/* ═══ MAIN ═══ */}
        <div className="flex-1 flex overflow-hidden">
          {/* ── LEFT: Lesson ── */}
          <div className="w-[32%] max-w-[380px] bg-app-sunk border-r border-app-line flex flex-col overflow-hidden shrink-0 shadow-lg relative z-0">
            <div className="px-5 pt-5 pb-4 border-b border-app-line shrink-0">
              <div
                className="text-[9px] font-bold tracking-widest px-2.5 py-1 rounded-md inline-block mb-3 font-mono shadow-sm"
                style={{
                  color: lc,
                  background: `color-mix(in srgb, ${lc} 8%, transparent)`,
                  border: `1px solid color-mix(in srgb, ${lc} 19%, transparent)`,
                }}
              >
                {lesson.osHook.toUpperCase()}
              </div>
              <div className="text-xl font-bold text-app-text tracking-tight leading-tight">
                {lesson.title}
              </div>
            </div>

            <div className="flex px-4 py-2 bg-app-sunk border-b border-app-line shrink-0 gap-1 overflow-x-auto no-scrollbar">
              {[
                ["concept", "Concept"],
                ["pseudo", "Pseudocode"],
                ["inputs", "Inputs"],
              ].map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  className={`flex-1 py-1.5 px-3 rounded-full text-[11px] font-mono transition-all duration-200 ${
                    tab === id 
                      ? 'font-bold bg-app-panel shadow-sm' 
                      : 'font-medium text-app-muted hover:text-app-text hover:bg-app-accent-soft'
                  }`}
                  style={{
                    color: tab === id ? lc : undefined,
                    border: `1px solid ${tab === id ? `color-mix(in srgb, ${lc} 25%, transparent)` : 'transparent'}`,
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
              {tab === "concept" &&
                lesson.concept.map((b, i) => (
                  <div key={i} className="group">
                    <div
                      className="text-[10px] font-bold tracking-widest mb-2 uppercase font-mono transition-colors"
                      style={{ color: lc }}
                    >
                      {b.head}
                    </div>
                    <pre className="text-[11.5px] text-app-muted leading-[1.85] whitespace-pre-wrap m-0 font-mono group-hover:text-app-text transition-colors">
                      {reflow(b.body)}
                    </pre>
                  </div>
                ))}

              {tab === "pseudo" && (
                <div>
                  <div className="text-[9px] font-bold text-app-muted tracking-widest mb-3 uppercase font-mono">
                    Algorithm
                  </div>
                  <div className="p-4 bg-app-sunk border border-app-ok rounded-xl shadow-inner relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    <pre className="text-[11.5px] text-app-text leading-loose whitespace-pre-wrap m-0 font-mono relative z-10">
                      {lesson.pseudo}
                    </pre>
                  </div>
                  <div
                    className="mt-4 p-3 rounded-lg text-[10.5px] text-app-muted leading-relaxed font-mono shadow-sm"
                    style={{
                      background: `color-mix(in srgb, ${lc} 4%, transparent)`,
                      border: `1px solid color-mix(in srgb, ${lc} 13%, transparent)`,
                    }}
                  >
                    Each <span style={{ color: lc }}>___</span> blank maps to
                    one step in the pseudocode above.
                  </div>
                </div>
              )}

              {tab === "inputs" && (
                <div>
                  <div className="text-[9px] text-app-muted tracking-widest mb-3 font-mono uppercase font-bold">
                    Demo List
                  </div>
                  <div className="flex gap-1.5 flex-wrap mb-5 bg-app-sunk p-3 rounded-xl border border-app-line shadow-inner">
                    {demoArr.map((v, i) => (
                      <div key={i} className="flex items-center">
                        <div className="w-10 h-9 bg-app-panel border border-app-line rounded-md flex flex-col items-center justify-center font-mono shadow-sm hover:bg-app-accent-soft transition-colors cursor-default">
                          <span className="text-xs text-app-text font-bold">{v}</span>
                          <span className="text-[7px] text-app-muted uppercase tracking-wider">node</span>
                        </div>
                        {i < demoArr.length - 1 && (
                          <div className="w-3 h-[1px] bg-app-line-strong" />
                        )}
                      </div>
                    ))}
                    <div className="ml-2 text-[11px] text-app-muted font-mono self-center">
                      → null
                    </div>
                  </div>

                  {/* Trace controls */}
                  {(lessonIdx === 1 || lessonIdx === 2) && (
                    <div className="flex flex-col gap-3">
                      {lessonIdx === 1 && (
                        <div className="flex gap-2 items-center bg-app-sunk p-2 rounded-lg border border-app-line shadow-inner">
                          <span className="text-[10px] text-app-muted font-mono w-10 uppercase tracking-wider">value</span>
                          <input
                            type="number"
                            value={demoVal}
                            onChange={(e) => setDemoVal(+e.target.value)}
                            className="w-14 px-2 py-1 bg-app-panel border border-app-line rounded-md text-app-text font-mono text-[11px] focus:outline-none focus:border-app-accent focus:bg-app-panel transition-all text-center"
                          />
                          <button
                            onClick={() => {
                              setTraceSteps(tracePrepend(demoArr, demoVal));
                              setTraceIdx(0);
                            }}
                            className="px-3 py-1.5 rounded-md text-[10px] cursor-pointer font-mono font-bold transition-all hover:brightness-110 active:scale-95 shadow-sm ml-auto"
                            style={{
                              background: `color-mix(in srgb, ${lc} 9%, transparent)`,
                              border: `1px solid color-mix(in srgb, ${lc} 27%, transparent)`,
                              color: lc,
                            }}
                          >
                            PREPEND
                          </button>
                        </div>
                      )}
                      {lessonIdx === 2 && (
                        <div className="flex gap-2 items-center bg-app-sunk p-2 rounded-lg border border-app-line shadow-inner">
                          <span className="text-[10px] text-app-muted font-mono w-12 uppercase tracking-wider">delete</span>
                          <input
                            type="number"
                            value={demoTarget}
                            onChange={(e) => setDemoTarget(+e.target.value)}
                            className="w-14 px-2 py-1 bg-app-panel border border-app-line rounded-md text-app-text font-mono text-[11px] focus:outline-none focus:border-app-accent focus:bg-app-panel transition-all text-center"
                          />
                          <button
                            onClick={() => {
                              setTraceSteps(traceDelete(demoArr, demoTarget));
                              setTraceIdx(0);
                            }}
                            className="px-3 py-1.5 rounded-md text-[10px] cursor-pointer font-mono font-bold transition-all hover:brightness-110 active:scale-95 shadow-sm ml-auto"
                            style={{
                              background: `color-mix(in srgb, ${lc} 9%, transparent)`,
                              border: `1px solid color-mix(in srgb, ${lc} 27%, transparent)`,
                              color: lc,
                            }}
                          >
                            TRACE
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {lessonIdx === 3 && (
                    <button
                      onClick={() => {
                        setTraceSteps(traceReverse(demoArr));
                        setTraceIdx(0);
                      }}
                      className="px-4 py-2 rounded-lg text-[10px] cursor-pointer font-mono font-bold transition-all hover:brightness-110 active:scale-95 shadow-sm w-full tracking-wider"
                      style={{
                        background: `color-mix(in srgb, ${lc} 9%, transparent)`,
                        border: `1px solid color-mix(in srgb, ${lc} 27%, transparent)`,
                        color: lc,
                      }}
                    >
                      TRACE REVERSE
                    </button>
                  )}
                  {lessonIdx === 4 && (
                    <div className="flex gap-2 bg-app-sunk p-2 rounded-lg border border-app-line shadow-inner">
                      <button
                        onClick={() => {
                          setTraceSteps(traceCycle([1, 2, 3, 4, 5], 1));
                          setTraceIdx(0);
                        }}
                        className="flex-1 px-3 py-2 bg-app-sunk border border-app-error rounded-md text-app-error text-[10px] cursor-pointer font-mono font-bold hover:bg-app-accent-soft active:scale-95 transition-all uppercase tracking-wider"
                      >
                        With Cycle
                      </button>
                      <button
                        onClick={() => {
                          setTraceSteps(traceCycle([1, 2, 3, 4, 5], -1));
                          setTraceIdx(0);
                        }}
                        className="flex-1 px-3 py-2 bg-app-sunk border border-app-ok rounded-md text-app-ok text-[10px] cursor-pointer font-mono font-bold hover:bg-app-accent-soft active:scale-95 transition-all uppercase tracking-wider"
                      >
                        No Cycle
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* ── CENTER: Editor ── */}
          <div className="flex-1 min-w-0 flex flex-col bg-app-panel overflow-hidden shadow-inner relative">
            <div className="min-h-10 py-1.5 flex-wrap whitespace-nowrap bg-app-sunk border-b border-app-line flex items-center px-4 gap-2 shrink-0 z-10 shadow-sm">
              <button
                onClick={handleRun}
                disabled={running}
                className={`h-7 px-4 rounded-md text-[11px] font-bold font-mono tracking-wide flex items-center gap-1.5 transition-all duration-300 shadow-sm ${
                  running 
                    ? 'opacity-60 cursor-default' 
                    : 'cursor-pointer hover:-translate-y-0.5 active:translate-y-0 active:scale-95 hover:shadow-lg'
                }`}
                style={{
                  background: isComplete ? `color-mix(in srgb, ${T.green} 9%, transparent)` : `color-mix(in srgb, ${lc} 8%, transparent)`,
                  border: `1px solid ${isComplete ? T.green2 : `color-mix(in srgb, ${lc} 33%, transparent)`}`,
                  color: isComplete ? T.green : lc,
                  boxShadow: isComplete ? `0 0 12px color-mix(in srgb, ${T.green} 19%, transparent)` : `0 0 12px color-mix(in srgb, ${lc} 13%, transparent)`,
                }}
              >
                <span className="text-[9px]">{running ? "⟳" : "▶"}</span>
                {running ? "Running…" : "Run"}
              </button>
              <button
                onClick={handleStartOver}
                className="whitespace-nowrap h-7 px-3 rounded-md bg-transparent hover:bg-app-accent-soft border border-app-line hover:border-app-line-strong text-[11px] text-app-muted hover:text-app-text cursor-pointer font-mono transition-colors"
              >
                Start over
              </button>
              {lesson.hasTrace && (
                <button
                  onClick={buildTrace}
                  className="h-7 px-3 rounded-md text-[11px] cursor-pointer font-mono font-bold transition-all hover:bg-app-accent-soft active:scale-95 shadow-sm"
                  style={{
                    background: `color-mix(in srgb, ${T.purple} 8%, transparent)`,
                    border: `1px solid color-mix(in srgb, ${T.purple} 27%, transparent)`,
                    color: T.purple,
                  }}
                >
                  Step Through
                </button>
              )}
              {isComplete && (
                <span className="text-[10px] font-mono px-2.5 py-1 rounded-md bg-app-sunk border border-app-ok text-app-ok ml-2 animate-pulse">
                  ✓ passing
                </span>
              )}
              <div className="ml-auto flex gap-1 p-0.5 bg-app-sunk rounded-lg border border-app-line shadow-inner">
                {[
                  ["js", "JS"],
                  ["python", "Python"],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    onClick={() => {
                      setLang(id);
                    }}
                    className={`h-6 px-2.5 rounded-md text-[10px] font-bold cursor-pointer font-mono transition-all duration-200 ${
                      lang === id 
                        ? 'shadow-sm' 
                        : 'text-app-muted hover:text-app-text hover:bg-app-accent-soft border-transparent'
                    }`}
                    style={{
                      background: lang === id ? `color-mix(in srgb, ${id === "js" ? T.amber : T.blue} 9%, transparent)` : undefined,
                      border: lang === id ? `1px solid ${id === "js" ? T.amber : T.blue}` : '1px solid transparent',
                      color: lang === id ? (id === "js" ? T.amber : T.blue) : undefined,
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

            <div className="flex-1 relative">
              <Editor
                height="100%"
                language={lang === "python" ? "python" : "javascript"}
                value={currentCode}
                onChange={(val) => setCurrentCode(val || "")}
                beforeMount={setupOpenCalcMonaco}
                theme={isDark ? "open-calc-dark" : "open-calc-light"}
                options={{
                  fontSize: 13,
                  lineHeight: 22,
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
                }}
              />
            </div>
          </div>

          {/* ── RIGHT: Results + Trace ── */}
          <div
            style={{
              width: "28%",
              maxWidth: 360,
              background: T.panel,
              borderLeft: `1px solid ${T.border}`,
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              flexShrink: 0,
            }}
          >
            {/* Test results */}
            <div
              style={{
                padding: "12px 14px",
                borderBottom: `1px solid ${T.border}`,
                flexShrink: 0,
                maxHeight: "55%",
                overflowY: "auto",
              }}
            >
              <div
                style={{
                  fontSize: 9,
                  fontWeight: 700,
                  color: T.muted,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  marginBottom: 10,
                  fontFamily: T.mono,
                }}
              >
                Test Results
              </div>

              <RunReport
                why={guides[lessonIdx].why}
                result={runResult}
                running={running}
                idle="Read “What you need to know”, fill in the ___ blanks, then press Run."
              />
            </div>

            {/* Trace or OS panel */}
            {traceSteps.length > 0 ? (
              <div
                style={{
                  flex: 1,
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div
                  style={{
                    padding: "8px 14px",
                    borderBottom: `1px solid ${T.border}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexShrink: 0,
                  }}
                >
                  <div
                    style={{
                      fontSize: 9,
                      fontWeight: 700,
                      color: T.muted,
                      letterSpacing: "0.1em",
                      textTransform: "uppercase",
                      fontFamily: T.mono,
                    }}
                  >
                    Execution Trace
                  </div>
                  <span
                    style={{
                      fontSize: 10,
                      color: T.textDim,
                      fontFamily: T.mono,
                    }}
                  >
                    {traceIdx + 1}/{traceSteps.length}
                  </span>
                </div>
                <div
                  style={{
                    padding: "8px 14px",
                    borderBottom: `1px solid ${T.border}`,
                    display: "flex",
                    gap: 5,
                    alignItems: "center",
                    flexShrink: 0,
                  }}
                >
                  {[
                    ["«", () => setTraceIdx(0)],
                    ["‹", () => setTraceIdx((i) => Math.max(0, i - 1))],
                    [
                      "›",
                      () =>
                        setTraceIdx((i) =>
                          Math.min(traceSteps.length - 1, i + 1),
                        ),
                    ],
                    ["»", () => setTraceIdx(traceSteps.length - 1)],
                  ].map(([label, action], i) => (
                    <button
                      key={i}
                      onClick={action}
                      style={{
                        width: 26,
                        height: 24,
                        borderRadius: 3,
                        background: T.dim,
                        border: `1px solid ${T.border2}`,
                        color: T.textDim,
                        fontSize: 12,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontFamily: T.mono,
                      }}
                    >
                      {label}
                    </button>
                  ))}
                  <input
                    type="range"
                    min={0}
                    max={traceSteps.length - 1}
                    value={traceIdx}
                    onChange={(e) => setTraceIdx(+e.target.value)}
                    style={{ flex: 1, accentColor: lc }}
                  />
                </div>
                <div
                  style={{ flex: 1, overflowY: "auto", padding: "12px 14px" }}
                >
                  <LinkedListViz
                    steps={traceSteps}
                    stepIdx={traceIdx}
                    color={lc}
                  />
                </div>
              </div>
            ) : (
              <div
                style={{
                  flex: 1,
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <OSCallout lessonIdx={lessonIdx} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
