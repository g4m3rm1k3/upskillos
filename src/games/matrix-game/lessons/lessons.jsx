// The lessons: what each says, draws and asks.
import { arrow, canvasLabel, dot, drawGrid, drawTransformedGrid, poly } from '../draw.js'
import { applyMat, CELL, cpt, cx, cy, degToRad, det, fmt, lerp, lerpV, vdot, vmag, vnorm } from '../maths.js'

// ─── Lesson data ───────────────────────────────────────────────────────────
// Each lesson: concept, watch animation, explore, prove (never hides canvas)

export const LESSONS = [
  // ══ WORLD 1: VECTORS ══════════════════════════════════════════════════
  {
    id: 0,
    world: "VECTORS",
    worldColor: "#4ac8ff",
    title: "What is a Vector?",
    concept:
      "A vector is just two numbers — [x, y] — that describe a position or direction in space. That's all.",

    watchCaption:
      "Watch [3, 2] being drawn. x moves right, y moves up. The arrow from the origin IS the vector.",
    watchDuration: 4000,
    watch(ctx, t) {
      drawGrid(ctx);
      const target = [3, 2];
      const p = lerpV([0, 0], target, Math.min(t * 1.6, 1));
      // x leg
      if (t > 0.1) {
        const xa = Math.min((t - 0.1) * 4, 1);
        arrow(ctx, [0, 0], [p[0], 0], "#f0b43c", 2, 7, xa, true);
        if (xa > 0.8)
          canvasLabel(
            ctx,
            `x = ${fmt(p[0], 1)}`,
            [p[0] / 2, 0],
            "#f0b43c",
            -14,
            16,
          );
      }
      // y leg
      if (t > 0.45) {
        const ya = Math.min((t - 0.45) * 4, 1);
        arrow(ctx, [p[0], 0], [p[0], p[1]], "#4aff9a", 2, 7, ya, true);
        if (ya > 0.8)
          canvasLabel(
            ctx,
            `y = ${fmt(p[1], 1)}`,
            [p[0], p[1] / 2],
            "#4aff9a",
            8,
            0,
          );
      }
      // main arrow
      arrow(ctx, [0, 0], p, "#fff", 2.8, 11, Math.min(t * 2, 1));
      dot(ctx, p, "#4ac8ff", 7);
      if (t > 0.85) canvasLabel(ctx, `[3, 2]`, target, "#4ac8ff", 10, -13, 13);
    },

    exploreCaption:
      "Drag x and y. The arrow updates instantly. Notice: negative x goes LEFT, negative y goes DOWN.",
    exploreControls: [
      {
        key: "x",
        label: "x",
        min: -4,
        max: 4,
        step: 0.5,
        init: 2,
        color: "#f0b43c",
      },
      {
        key: "y",
        label: "y",
        min: -4,
        max: 4,
        step: 0.5,
        init: 1.5,
        color: "#4aff9a",
      },
    ],
    explore(ctx, { x = 2, y = 1.5 }) {
      drawGrid(ctx);
      arrow(ctx, [0, 0], [x, 0], "#f0b43c", 1.8, 7, 0.7, true);
      arrow(ctx, [x, 0], [x, y], "#4aff9a", 1.8, 7, 0.7, true);
      arrow(ctx, [0, 0], [x, y], "#fff", 3, 12);
      dot(ctx, [x, y], "#4ac8ff", 8);
      canvasLabel(ctx, `x = ${fmt(x, 1)}`, [x / 2, 0], "#f0b43c", -14, 16);
      canvasLabel(ctx, `y = ${fmt(y, 1)}`, [x, y / 2], "#4aff9a", 8, 0);
      canvasLabel(
        ctx,
        `[${fmt(x, 1)}, ${fmt(y, 1)}]`,
        [x, y],
        "#4ac8ff",
        10,
        -13,
        13,
      );
      canvasLabel(
        ctx,
        `length = ${fmt(vmag([x, y]), 2)}`,
        [0, -4.2],
        "#666",
        5,
        0,
        10,
      );
    },
    exploreEquation({ x = 2, y = 1.5 }) {
      return [
        { text: "v = [" },
        { text: fmt(x, 1), color: "#f0b43c", bold: true },
        { text: ", " },
        { text: fmt(y, 1), color: "#4aff9a", bold: true },
        { text: "]" },
        { text: "   length = √(" },
        { text: fmt(x, 1), color: "#f0b43c" },
        { text: "² + " },
        { text: fmt(y, 1), color: "#4aff9a" },
        { text: "²) = " },
        { text: fmt(vmag([x, y]), 2), color: "#fff", bold: true },
      ];
    },

    proveCaption:
      "Set x = 3 and y = −2. The target ✦ shows you exactly where to aim.",
    proveTarget: [3, -2],
    proveControls: [
      {
        key: "x",
        label: "x",
        min: -4,
        max: 4,
        step: 0.5,
        init: 0,
        color: "#f0b43c",
      },
      {
        key: "y",
        label: "y",
        min: -4,
        max: 4,
        step: 0.5,
        init: 0,
        color: "#4aff9a",
      },
    ],
    prove(ctx, { x = 0, y = 0 }, solved) {
      drawGrid(ctx);
      // Target
      const [tx, ty] = cpt([3, -2]);
      ctx.save();
      ctx.shadowColor = "#4aff9a";
      ctx.shadowBlur = 20;
      ctx.fillStyle = "#4aff9a";
      ctx.font = "20px serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("✦", tx, ty);
      ctx.restore();
      canvasLabel(ctx, "target [3, −2]", [3, -2], "#4aff9a", 10, -14);
      // x/y components always visible
      if (Math.abs(x) > 0.1 || Math.abs(y) > 0.1) {
        arrow(ctx, [0, 0], [x, 0], "#f0b43c", 1.8, 7, 0.7, true);
        canvasLabel(ctx, `x=${fmt(x, 1)}`, [x / 2, 0], "#f0b43c", -8, 16);
        arrow(ctx, [x, 0], [x, y], "#4aff9a", 1.8, 7, 0.7, true);
        canvasLabel(ctx, `y=${fmt(y, 1)}`, [x, y / 2], "#4aff9a", 8, 0);
      }
      arrow(ctx, [0, 0], [x, y], "#fff", 3, 12);
      dot(ctx, [x, y], solved ? "#4aff9a" : "#4ac8ff", 8);
      canvasLabel(
        ctx,
        `[${fmt(x, 1)}, ${fmt(y, 1)}]`,
        [x, y],
        solved ? "#4aff9a" : "#4ac8ff",
        10,
        14,
        12,
      );
      if (solved) {
        canvasLabel(ctx, "✓ correct!", [x, y], "#4aff9a", 10, -16, 12);
      }
    },
    proveEquation({ x = 0, y = 0 }, solved) {
      const dx = Math.abs(x - 3),
        dy = Math.abs(y - -2);
      return [
        { text: "your vector: [" },
        { text: fmt(x, 1), color: "#f0b43c", bold: true },
        { text: ", " },
        { text: fmt(y, 1), color: "#4aff9a", bold: true },
        { text: "]" },
        { text: "   target: [3, −2]" },
        {
          text: solved
            ? "  ✓ match!"
            : `  off by [${fmt(dx, 1)}, ${fmt(dy, 1)}]`,
          color: solved ? "#4aff9a" : "#ff7a4a",
        },
      ];
    },
    proveCheck({ x = 0, y = 0 }) {
      return Math.abs(x - 3) < 0.3 && Math.abs(y + 2) < 0.3;
    },
    solvedExplanation:
      "You set x=3, y=−2. The x number moves the point right/left, y moves it up/down. That's what a vector IS — two numbers describing a location in 2D space.",
  },

  // ══ WORLD 1: VECTOR ADDITION ══════════════════════════════════════════
  {
    id: 1,
    world: "VECTORS",
    worldColor: "#4ac8ff",
    title: "Adding Vectors",
    concept:
      "Adding two vectors [a,b]+[c,d] = [a+c, b+d]. Visually: place them tip-to-tail and the result is where you end up.",

    watchCaption: "A + B tip-to-tail. The dashed arrow is the sum.",
    watchDuration: 4500,
    watch(ctx, t) {
      drawGrid(ctx);
      const A = [3, 1],
        B = [-1, 2],
        S = [2, 3];
      const ta = Math.min(t * 2.2, 1);
      const tb = Math.max(Math.min((t - 0.45) * 2.5, 1), 0);
      const ts = Math.max(Math.min((t - 0.75) * 4, 1), 0);
      arrow(ctx, [0, 0], lerpV([0, 0], A, ta), "#f0b43c", 3, 11, ta);
      if (ta > 0.9) canvasLabel(ctx, "A=[3,1]", A, "#f0b43c", 8, -13);
      if (t > 0.45) {
        arrow(ctx, A, lerpV(A, S, tb), "#4aff9a", 3, 11, tb);
        if (tb > 0.9) canvasLabel(ctx, "B=[−1,2]", S, "#4aff9a", 8, 12);
      }
      if (t > 0.75) {
        arrow(
          ctx,
          [0, 0],
          lerpV([0, 0], S, ts),
          "#fff",
          1.8,
          9,
          ts * 0.7,
          true,
        );
        if (ts > 0.9) {
          dot(ctx, S, "#4ac8ff", 7);
          canvasLabel(ctx, "A+B=[2,3]", S, "#4ac8ff", 10, -14, 12);
        }
      }
    },

    exploreCaption:
      "Change A and B. Watch tip-to-tail addition live. The white dashed arrow is always A+B.",
    exploreControls: [
      {
        key: "ax",
        label: "A.x",
        min: -3,
        max: 3,
        step: 0.5,
        init: 3,
        color: "#f0b43c",
      },
      {
        key: "ay",
        label: "A.y",
        min: -3,
        max: 3,
        step: 0.5,
        init: 1,
        color: "#f0b43c",
      },
      {
        key: "bx",
        label: "B.x",
        min: -3,
        max: 3,
        step: 0.5,
        init: -1,
        color: "#4aff9a",
      },
      {
        key: "by",
        label: "B.y",
        min: -3,
        max: 3,
        step: 0.5,
        init: 2,
        color: "#4aff9a",
      },
    ],
    explore(ctx, { ax = 3, ay = 1, bx = -1, by = 2 }) {
      const S = [ax + bx, ay + by];
      drawGrid(ctx);
      arrow(ctx, [0, 0], [ax, ay], "#f0b43c", 3, 11);
      canvasLabel(
        ctx,
        `A=[${fmt(ax, 1)},${fmt(ay, 1)}]`,
        [ax, ay],
        "#f0b43c",
        8,
        -13,
      );
      arrow(ctx, [ax, ay], S, "#4aff9a", 3, 11);
      canvasLabel(
        ctx,
        `B=[${fmt(bx, 1)},${fmt(by, 1)}]`,
        lerpV([ax, ay], S, 0.5),
        "#4aff9a",
        8,
        12,
      );
      arrow(ctx, [0, 0], S, "#fff", 1.8, 9, 0.7, true);
      dot(ctx, S, "#4ac8ff", 7);
      canvasLabel(
        ctx,
        `A+B=[${fmt(S[0], 1)},${fmt(S[1], 1)}]`,
        S,
        "#4ac8ff",
        10,
        -14,
        12,
      );
    },
    exploreEquation({ ax = 3, ay = 1, bx = -1, by = 2 }) {
      return [
        { text: "[" },
        { text: fmt(ax, 1), color: "#f0b43c" },
        { text: ", " },
        { text: fmt(ay, 1), color: "#f0b43c" },
        { text: "]" },
        { text: "  +  " },
        { text: "[" },
        { text: fmt(bx, 1), color: "#4aff9a" },
        { text: ", " },
        { text: fmt(by, 1), color: "#4aff9a" },
        { text: "]" },
        { text: "  =  " },
        { text: "[" },
        { text: fmt(ax + bx, 1), color: "#4ac8ff", bold: true },
        { text: ", " },
        { text: fmt(ay + by, 1), color: "#4ac8ff", bold: true },
        { text: "]" },
      ];
    },

    proveCaption:
      "A is fixed at [2, 1]. Set B so that A + B = [1, 4]. You can see both vectors and the sum on the canvas.",
    proveTarget: [1, 4],
    proveControls: [
      {
        key: "bx",
        label: "B.x",
        min: -4,
        max: 4,
        step: 0.5,
        init: 0,
        color: "#4aff9a",
      },
      {
        key: "by",
        label: "B.y",
        min: -4,
        max: 4,
        step: 0.5,
        init: 0,
        color: "#4aff9a",
      },
    ],
    prove(ctx, { bx = 0, by = 0 }, solved) {
      const A = [2, 1],
        S = [2 + bx, 1 + by],
        T = [1, 4];
      drawGrid(ctx);
      const [tx, ty] = cpt(T);
      ctx.save();
      ctx.shadowColor = "#4aff9a";
      ctx.shadowBlur = 20;
      ctx.fillStyle = "#4aff9a";
      ctx.font = "20px serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("✦", tx, ty);
      ctx.restore();
      canvasLabel(ctx, "target A+B = [1,4]", T, "#4aff9a", 10, -14);
      arrow(ctx, [0, 0], A, "#f0b43c", 3, 11);
      canvasLabel(ctx, "A=[2,1] (fixed)", A, "#f0b43c", 8, -13);
      arrow(ctx, A, S, "#4aff9a", 3, 11);
      canvasLabel(
        ctx,
        `B=[${fmt(bx, 1)},${fmt(by, 1)}]`,
        lerpV(A, S, 0.5),
        "#4aff9a",
        8,
        12,
      );
      arrow(ctx, [0, 0], S, "#fff", 1.8, 9, 0.7, true);
      dot(ctx, S, solved ? "#4aff9a" : "#4ac8ff", 8);
      canvasLabel(
        ctx,
        `sum=[${fmt(S[0], 1)},${fmt(S[1], 1)}]`,
        S,
        solved ? "#4aff9a" : "#fff",
        10,
        14,
        12,
      );
      if (solved) canvasLabel(ctx, "✓", S, "#4aff9a", -16, -13, 14);
    },
    proveEquation({ bx = 0, by = 0 }, solved) {
      const sx = 2 + bx,
        sy = 1 + by;
      return [
        { text: "[2,1] + [" },
        { text: fmt(bx, 1), color: "#4aff9a", bold: true },
        { text: ", " },
        { text: fmt(by, 1), color: "#4aff9a", bold: true },
        { text: "] = [" },
        { text: fmt(sx, 1), color: solved ? "#4aff9a" : "#ff7a4a", bold: true },
        { text: ", " },
        { text: fmt(sy, 1), color: solved ? "#4aff9a" : "#ff7a4a", bold: true },
        { text: "]" },
        {
          text: solved ? "  ✓" : "  need [1, 4]",
          color: solved ? "#4aff9a" : "#888",
        },
      ];
    },
    proveCheck({ bx = 0, by = 0 }) {
      return Math.abs(2 + bx - 1) < 0.3 && Math.abs(1 + by - 4) < 0.3;
    },
    solvedExplanation:
      "B = [−1, 3]. You subtracted: [1,4]−[2,1]=[−1,3]. Addition is just adding each coordinate. Nothing more.",
  },

  // ══ WORLD 2: SCALING ══════════════════════════════════════════════════
  {
    id: 2,
    world: "SCALING",
    worldColor: "#f0b43c",
    title: "Scaling a Vector",
    concept:
      "Multiplying a vector by a number s scales it: s×[x,y]=[s·x, s·y]. This IS a matrix — the simplest one: [[s,0],[0,s]].",

    watchCaption:
      "Watch [1,1] scaled by different values of s. Direction stays the same, length changes. s<0 flips it.",
    watchDuration: 5000,
    watch(ctx, t) {
      drawGrid(ctx);
      const scalars = [1, 2, 0.5, -1, 3];
      const idx = Math.min(Math.floor(t * scalars.length), scalars.length - 1);
      const s = scalars[idx];
      const sv = [s, s];
      arrow(ctx, [0, 0], [1, 1], "rgba(255,255,255,0.2)", 1.5, 7, 1, true);
      canvasLabel(
        ctx,
        "original [1,1]",
        [1, 1],
        "rgba(255,255,255,0.3)",
        8,
        -10,
        10,
      );
      arrow(ctx, [0, 0], sv, "#f0b43c", 3, 12);
      dot(ctx, sv, "#f0b43c", 7);
      canvasLabel(
        ctx,
        `s=${fmt(s, 1)}  →  [${fmt(sv[0], 1)}, ${fmt(sv[1], 1)}]`,
        sv,
        "#f0b43c",
        10,
        s < 0 ? 14 : -14,
        13,
      );
    },

    exploreCaption:
      "Drag s. See the matrix ⎡s 0⎤ ⎣0 s⎦ update live. This diagonal matrix IS scaling.",
    exploreControls: [
      {
        key: "s",
        label: "scale  s",
        min: -3,
        max: 4,
        step: 0.25,
        init: 2,
        color: "#f0b43c",
      },
    ],
    explore(ctx, { s = 2 }) {
      drawGrid(ctx);
      arrow(ctx, [0, 0], [1, 1], "rgba(255,255,255,0.2)", 1.5, 7, 1, true);
      canvasLabel(ctx, "[1,1]", [1, 1], "rgba(255,255,255,0.3)", 8, -10, 10);
      arrow(ctx, [0, 0], [s, s], "#f0b43c", 3, 12);
      dot(ctx, [s, s], "#f0b43c", 8);
      canvasLabel(
        ctx,
        `s×[1,1] = [${fmt(s, 2)}, ${fmt(s, 2)}]`,
        [s, s],
        "#f0b43c",
        10,
        s < 0 ? 14 : -14,
        12,
      );
    },
    exploreEquation({ s = 2 }) {
      return [
        { text: "M = " },
        { text: `⎡${fmt(s, 2)}  0 ⎤`, color: "#f0b43c" },
        { text: "   M × [1,1] = [" },
        { text: fmt(s, 2), color: "#f0b43c", bold: true },
        { text: ", " },
        { text: fmt(s, 2), color: "#f0b43c", bold: true },
        { text: "]" },
        { text: `⎣0   ${fmt(s, 2)}⎦`, color: "#f0b43c" },
      ];
    },

    proveCaption:
      "Scale the vector [1, 0.5] until its total length equals exactly 3.",
    proveControls: [
      {
        key: "s",
        label: "scale  s",
        min: 0,
        max: 6,
        step: 0.1,
        init: 1,
        color: "#f0b43c",
      },
    ],
    prove(ctx, { s = 1 }, solved) {
      drawGrid(ctx);
      const sv = [s * 1, s * 0.5];
      const len = vmag(sv);
      ctx.save();
      ctx.strokeStyle = "rgba(74,255,154,0.35)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.arc(cx(0), cy(0), 3 * CELL, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      canvasLabel(ctx, "target length = 3", [0, 3], "#4aff9a", -48, -10, 10);
      arrow(ctx, [0, 0], [1, 0.5], "rgba(255,255,255,0.2)", 1.5, 7, 1, true);
      canvasLabel(
        ctx,
        "original [1, 0.5]",
        [1, 0.5],
        "rgba(255,255,255,0.3)",
        8,
        -10,
        9,
      );
      arrow(ctx, [0, 0], sv, "#f0b43c", 3, 12);
      dot(ctx, sv, solved ? "#4aff9a" : "#f0b43c", 8);
      canvasLabel(
        ctx,
        `length = ${fmt(len, 3)}`,
        sv,
        solved ? "#4aff9a" : "#f0b43c",
        10,
        14,
        12,
      );
      if (solved) canvasLabel(ctx, "✓ length = 3", sv, "#4aff9a", 10, -15, 12);
    },
    proveEquation({ s = 1 }, solved) {
      const len = vmag([s, s * 0.5]);
      return [
        { text: `s = ${fmt(s, 2)}` },
        { text: "   " },
        {
          text: `s×[1, 0.5] = [${fmt(s, 2)}, ${fmt(s * 0.5, 2)}]`,
          color: "#f0b43c",
        },
        { text: "   " },
        {
          text: `length = √(${fmt(s, 2)}²+${fmt(s * 0.5, 2)}²) = ${fmt(len, 3)}`,
          color: solved ? "#4aff9a" : "#ff7a4a",
          bold: solved,
        },
        {
          text: solved ? "  ✓" : "  (need 3.000)",
          color: solved ? "#4aff9a" : "#888",
        },
      ];
    },
    proveCheck({ s = 1 }) {
      return Math.abs(vmag([s, s * 0.5]) - 3) < 0.08;
    },
    solvedExplanation:
      "s ≈ 2.683 (= 3/√1.25). You scaled both coordinates equally. That's a matrix [[s,0],[0,s]] — the simplest transform.",
  },

  // ══ WORLD 3: ROTATION ═════════════════════════════════════════════════
  {
    id: 3,
    world: "ROTATION",
    worldColor: "#4aff9a",
    title: "The Rotation Matrix",
    concept:
      "Rotating θ degrees uses the matrix R = [[cos θ, −sin θ],[sin θ, cos θ]]. Those cos/sin values come directly from the angle.",

    watchCaption:
      "The arrow rotates. Watch the matrix entries — they ARE cos and sin of the angle.",
    watchDuration: 5000,
    watch(ctx, t) {
      drawGrid(ctx);
      const ang = t * Math.PI * 1.5;
      const c = Math.cos(ang),
        s = Math.sin(ang);
      const rv = [c * 2, s * 2];
      ctx.save();
      ctx.strokeStyle = "rgba(74,255,154,0.15)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx(0), cy(0), 2 * CELL, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      arrow(ctx, [0, 0], [2, 0], "rgba(255,255,255,0.15)", 1.5, 7, 1, true);
      // Angle arc
      ctx.save();
      ctx.strokeStyle = "#f0b43c99";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx(0), cy(0), 34, 0, -ang, ang < 0);
      ctx.stroke();
      ctx.restore();
      arrow(ctx, [0, 0], rv, "#4aff9a", 3, 11);
      dot(ctx, rv, "#4aff9a", 7);
      canvasLabel(
        ctx,
        `θ=${fmt((ang * 180) / Math.PI, 0)}°`,
        [0.8, 0.5],
        "#f0b43c",
        0,
        0,
        10,
      );
      canvasLabel(
        ctx,
        `cos(θ)=${fmt(c, 2)}`,
        [-4.5, -3.4],
        "#4ac8ff",
        0,
        0,
        10,
      );
      canvasLabel(
        ctx,
        `sin(θ)=${fmt(s, 2)}`,
        [-4.5, -4.2],
        "#b06aff",
        0,
        0,
        10,
      );
    },

    exploreCaption:
      "Drag θ. Watch how cos and sin fill the rotation matrix. Try 90°, 180°, 270° — the numbers are clean.",
    exploreControls: [
      {
        key: "deg",
        label: "angle θ°",
        min: 0,
        max: 360,
        step: 1,
        init: 45,
        color: "#4aff9a",
      },
    ],
    explore(ctx, { deg = 45 }) {
      const r = degToRad(deg);
      const c = Math.cos(r),
        s = Math.sin(r);
      const rv = [c * 2, s * 2];
      drawGrid(ctx);
      ctx.save();
      ctx.strokeStyle = "rgba(74,255,154,0.18)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx(0), cy(0), 2 * CELL, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = "#f0b43c88";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.arc(cx(0), cy(0), 40, 0, -r, r < 0);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      arrow(ctx, [0, 0], [2, 0], "rgba(255,255,255,0.2)", 1.5, 7, 1, true);
      canvasLabel(ctx, "original", [2, 0], "rgba(255,255,255,0.4)", 6, -12, 9);
      arrow(ctx, [0, 0], rv, "#4aff9a", 3, 11);
      dot(ctx, rv, "#4aff9a", 8);
      canvasLabel(ctx, `θ = ${deg}°`, [0.8, 0.5], "#f0b43c", 0, 0, 11);
      canvasLabel(
        ctx,
        `[${fmt(rv[0], 2)}, ${fmt(rv[1], 2)}]`,
        rv,
        "#4aff9a",
        10,
        -13,
        11,
      );
    },
    exploreEquation({ deg = 45 }) {
      const r = degToRad(deg);
      const c = Math.cos(r),
        s = Math.sin(r);
      return [
        { text: "R(" },
        { text: `${deg}°`, color: "#f0b43c" },
        { text: ") = " },
        { text: "⎡", color: "#3a6a9a" },
        { text: fmt(c, 2), color: "#4ac8ff" },
        { text: "  " },
        { text: fmt(-s, 2), color: "#b06aff" },
        { text: "⎤  ", color: "#3a6a9a" },
        { text: "⎣", color: "#3a6a9a" },
        { text: fmt(s, 2), color: "#b06aff" },
        { text: "  " },
        { text: fmt(c, 2), color: "#4ac8ff" },
        { text: "⎦", color: "#3a6a9a" },
        { text: "    cos=" },
        { text: fmt(c, 2), color: "#4ac8ff" },
        { text: "  sin=" },
        { text: fmt(s, 2), color: "#b06aff" },
      ];
    },

    proveCaption:
      "Rotate the arrow to point at [0, 2] — straight up. What angle does that require?",
    proveControls: [
      {
        key: "deg",
        label: "angle θ°",
        min: 0,
        max: 360,
        step: 1,
        init: 0,
        color: "#4aff9a",
      },
    ],
    prove(ctx, { deg = 0 }, solved) {
      const r = degToRad(deg);
      const c = Math.cos(r),
        s = Math.sin(r);
      const rv = [c * 2, s * 2];
      drawGrid(ctx);
      const [tx, ty] = cpt([0, 2]);
      ctx.save();
      ctx.shadowColor = "#4aff9a";
      ctx.shadowBlur = 20;
      ctx.fillStyle = "#4aff9a";
      ctx.font = "20px serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("✦", tx, ty);
      ctx.restore();
      canvasLabel(ctx, "target [0, 2]", [0, 2], "#4aff9a", 10, -13);
      ctx.save();
      ctx.strokeStyle = "rgba(74,255,154,0.18)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx(0), cy(0), 2 * CELL, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      arrow(ctx, [0, 0], [2, 0], "rgba(255,255,255,0.18)", 1.5, 7, 1, true);
      arrow(ctx, [0, 0], rv, "#4aff9a", 3, 11);
      dot(ctx, rv, solved ? "#4aff9a" : "#4ac8ff", 8);
      canvasLabel(
        ctx,
        `θ=${deg}°  →  [${fmt(rv[0], 2)},${fmt(rv[1], 2)}]`,
        rv,
        solved ? "#4aff9a" : "#4ac8ff",
        10,
        14,
        11,
      );
      if (solved)
        canvasLabel(
          ctx,
          "✓ cos(90°)=0, sin(90°)=1",
          [0, 2],
          "#4aff9a",
          10,
          16,
          10,
        );
    },
    proveEquation({ deg = 0 }, solved) {
      const r = degToRad(deg);
      const c = Math.cos(r),
        s = Math.sin(r);
      return [
        { text: `θ = ${deg}°   ` },
        { text: "cos=" },
        { text: fmt(c, 2), color: "#4ac8ff" },
        { text: "  sin=" },
        { text: fmt(s, 2), color: "#b06aff" },
        { text: "  →  [" },
        {
          text: fmt(c * 2, 2),
          color: solved ? "#4aff9a" : "#ff7a4a",
          bold: solved,
        },
        { text: ", " },
        {
          text: fmt(s * 2, 2),
          color: solved ? "#4aff9a" : "#ff7a4a",
          bold: solved,
        },
        { text: "]" },
        {
          text: solved ? "  ✓ 90°!" : "  (need [0, 2])",
          color: solved ? "#4aff9a" : "#888",
        },
      ];
    },
    proveCheck({ deg = 0 }) {
      const r = degToRad(deg);
      return (
        Math.abs(Math.cos(r) * 2) < 0.1 && Math.abs(Math.sin(r) * 2 - 2) < 0.1
      );
    },
    solvedExplanation:
      "90° works. cos(90°)=0, sin(90°)=1. The matrix becomes [[0,−1],[1,0]]. Every 90° rotation uses these exact numbers — it's not magic, it's just what cos and sin do.",
  },

  // ══ WORLD 4: MATRIX × VECTOR ══════════════════════════════════════════
  {
    id: 4,
    world: "MATRIX × VECTOR",
    worldColor: "#b06aff",
    title: "How a Matrix Transforms Space",
    concept:
      "A matrix M transforms EVERY point in space. The two columns tell you where [1,0] and [0,1] land — everything else follows from that.",

    watchCaption:
      "Watch the grid itself bend as the matrix is applied. The red/green arrows are the two columns.",
    watchDuration: 5000,
    watch(ctx, t) {
      const M = [2, 0.8, 0.3, 1.6];
      const tm = Math.min(t * 1.4, 1);
      ctx.strokeStyle = `rgba(120,80,220,${0.22 * tm})`;
      ctx.lineWidth = 0.7;
      for (let i = -5; i <= 5; i++) {
        const [fx, fy] = cpt(lerpV([i, -5], applyMat(M, [i, -5]), tm));
        const [tx, ty] = cpt(lerpV([i, 5], applyMat(M, [i, 5]), tm));
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        const [fx2, fy2] = cpt(lerpV([-5, i], applyMat(M, [-5, i]), tm));
        const [tx2, ty2] = cpt(lerpV([5, i], applyMat(M, [5, i]), tm));
        ctx.beginPath();
        ctx.moveTo(fx2, fy2);
        ctx.lineTo(tx2, ty2);
        ctx.stroke();
      }
      drawGrid(ctx);
      const e1 = lerpV([1, 0], [M[0], M[2]], tm);
      const e2 = lerpV([0, 1], [M[1], M[3]], tm);
      arrow(ctx, [0, 0], e1, "#ff7a7a", 2.5, 10);
      arrow(ctx, [0, 0], e2, "#7aff7a", 2.5, 10);
      if (t > 0.5) {
        canvasLabel(
          ctx,
          `col1=[${fmt(M[0], 1)},${fmt(M[2], 1)}]`,
          e1,
          "#ff7a7a",
          8,
          -12,
        );
        canvasLabel(
          ctx,
          `col2=[${fmt(M[1], 1)},${fmt(M[3], 1)}]`,
          e2,
          "#7aff7a",
          8,
          12,
        );
      }
    },

    exploreCaption:
      "Change the matrix. The grid bends in real time. Col1 = where [1,0] lands. Col2 = where [0,1] lands.",
    exploreControls: [
      {
        key: "a",
        label: "M[0,0]  (col1 x)",
        min: -3,
        max: 3,
        step: 0.25,
        init: 2,
        color: "#ff7a7a",
      },
      {
        key: "c",
        label: "M[1,0]  (col1 y)",
        min: -3,
        max: 3,
        step: 0.25,
        init: 0.5,
        color: "#ff7a7a",
      },
      {
        key: "b",
        label: "M[0,1]  (col2 x)",
        min: -3,
        max: 3,
        step: 0.25,
        init: 0.5,
        color: "#7aff7a",
      },
      {
        key: "d",
        label: "M[1,1]  (col2 y)",
        min: -3,
        max: 3,
        step: 0.25,
        init: 1.5,
        color: "#7aff7a",
      },
    ],
    explore(ctx, { a = 2, b = 0.5, c = 0.5, d = 1.5 }) {
      const M = [a, b, c, d];
      drawTransformedGrid(ctx, M);
      drawGrid(ctx);
      arrow(ctx, [0, 0], [a, c], "#ff7a7a", 3, 11);
      arrow(ctx, [0, 0], [b, d], "#7aff7a", 3, 11);
      canvasLabel(
        ctx,
        `col1=[${fmt(a, 2)},${fmt(c, 2)}]`,
        [a, c],
        "#ff7a7a",
        8,
        -12,
      );
      canvasLabel(
        ctx,
        `col2=[${fmt(b, 2)},${fmt(d, 2)}]`,
        [b, d],
        "#7aff7a",
        8,
        12,
      );
    },
    exploreEquation({ a = 2, b = 0.5, c = 0.5, d = 1.5 }) {
      const M = [a, b, c, d];
      return [
        { text: "M = " },
        { text: "⎡", color: "#3a6a9a" },
        { text: fmt(a, 2), color: "#ff7a7a" },
        { text: "  " },
        { text: fmt(b, 2), color: "#7aff7a" },
        { text: "⎤  ", color: "#3a6a9a" },
        { text: "⎣", color: "#3a6a9a" },
        { text: fmt(c, 2), color: "#ff7a7a" },
        { text: "  " },
        { text: fmt(d, 2), color: "#7aff7a" },
        { text: "⎦  ", color: "#3a6a9a" },
        { text: "det = " },
        {
          text: fmt(det(M), 2),
          color: Math.abs(det(M)) < 0.1 ? "#ff4444" : "#f0b43c",
        },
      ];
    },

    proveCaption:
      "Set the matrix so it sends [1,0] → [2,1] (red target) and [0,1] → [−1,2] (green target).",
    proveControls: [
      {
        key: "a",
        label: "M[0,0]  col1.x",
        min: -3,
        max: 3,
        step: 0.25,
        init: 1,
        color: "#ff7a7a",
      },
      {
        key: "c",
        label: "M[1,0]  col1.y",
        min: -3,
        max: 3,
        step: 0.25,
        init: 0,
        color: "#ff7a7a",
      },
      {
        key: "b",
        label: "M[0,1]  col2.x",
        min: -3,
        max: 3,
        step: 0.25,
        init: 0,
        color: "#7aff7a",
      },
      {
        key: "d",
        label: "M[1,1]  col2.y",
        min: -3,
        max: 3,
        step: 0.25,
        init: 1,
        color: "#7aff7a",
      },
    ],
    prove(ctx, { a = 1, b = 0, c = 0, d = 1 }, solved) {
      const M = [a, b, c, d];
      drawGrid(ctx);
      // Targets
      dot(ctx, [2, 1], "#ff7a7a99", 10, false);
      canvasLabel(ctx, "target col1=[2,1]", [2, 1], "#ff7a7a", 10, -14, 10);
      dot(ctx, [-1, 2], "#7aff7a99", 10, false);
      canvasLabel(ctx, "target col2=[−1,2]", [-1, 2], "#7aff7a", 10, 12, 10);
      // User columns
      arrow(ctx, [0, 0], [a, c], "#ff7a7a", 3, 11);
      dot(ctx, [a, c], "#ff7a7a", 6, false);
      canvasLabel(
        ctx,
        `col1=[${fmt(a, 1)},${fmt(c, 1)}]`,
        [a, c],
        "#ff7a7a",
        8,
        -13,
        10,
      );
      arrow(ctx, [0, 0], [b, d], "#7aff7a", 3, 11);
      dot(ctx, [b, d], "#7aff7a", 6, false);
      canvasLabel(
        ctx,
        `col2=[${fmt(b, 1)},${fmt(d, 1)}]`,
        [b, d],
        "#7aff7a",
        8,
        13,
        10,
      );
      if (solved) {
        drawTransformedGrid(ctx, M, "rgba(74,255,154,0.15)");
        canvasLabel(
          ctx,
          "✓ grid shows the transformation",
          [0, -4.3],
          "#4aff9a",
          -64,
          0,
          10,
        );
      }
    },
    proveEquation({ a = 1, b = 0, c = 0, d = 1 }, solved) {
      const ok1 = Math.abs(a - 2) < 0.3 && Math.abs(c - 1) < 0.3;
      const ok2 = Math.abs(b + 1) < 0.3 && Math.abs(d - 2) < 0.3;
      return [
        { text: "M = " },
        { text: "⎡", color: "#3a6a9a" },
        { text: fmt(a, 2), color: ok1 ? "#4aff9a" : "#ff7a7a" },
        { text: "  " },
        { text: fmt(b, 2), color: ok2 ? "#4aff9a" : "#7aff7a" },
        { text: "⎤  ", color: "#3a6a9a" },
        { text: "⎣", color: "#3a6a9a" },
        { text: fmt(c, 2), color: ok1 ? "#4aff9a" : "#ff7a7a" },
        { text: "  " },
        { text: fmt(d, 2), color: ok2 ? "#4aff9a" : "#7aff7a" },
        { text: "⎦  ", color: "#3a6a9a" },
        {
          text: ok1 ? "col1✓" : "col1 needs [2,1]",
          color: ok1 ? "#4aff9a" : "#888",
        },
        { text: "  " },
        {
          text: ok2 ? "col2✓" : "col2 needs [−1,2]",
          color: ok2 ? "#4aff9a" : "#888",
        },
      ];
    },
    proveCheck({ a = 1, b = 0, c = 0, d = 1 }) {
      return (
        Math.abs(a - 2) < 0.3 &&
        Math.abs(c - 1) < 0.3 &&
        Math.abs(b + 1) < 0.3 &&
        Math.abs(d - 2) < 0.3
      );
    },
    solvedExplanation:
      "M = [[2,−1],[1,2]]. The columns are exactly where the basis vectors land. That's what a matrix IS — a table of 'where do things go'.",
  },

  // ══ WORLD 5: DETERMINANT ══════════════════════════════════════════════
  {
    id: 5,
    world: "DETERMINANT",
    worldColor: "#ff7a4a",
    title: "Area & the Determinant",
    concept:
      "det(M) = ad − bc = how much a matrix scales area. det=2 → area doubles. det=0 → shape collapses to a line (irreversible!).",

    watchCaption:
      "The unit square transforms. Its area changes by exactly det(M).",
    watchDuration: 5000,
    watch(ctx, t) {
      const M = [2, 1, 0.5, 1.5];
      const tm = Math.min(t * 1.4, 1);
      const sq = [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ];
      const tsq = sq.map((p) => lerpV(p, applyMat(M, p), tm));
      drawGrid(ctx);
      poly(ctx, sq, "rgba(255,255,255,0.05)", "rgba(255,255,255,0.25)", 1);
      poly(ctx, tsq, "rgba(255,122,74,0.2)", "#ff7a4a", 2.5);
      const d = det(M);
      const cur = lerp(1, d, tm);
      canvasLabel(
        ctx,
        `area = ${fmt(cur, 2)}  (det = ${fmt(d, 2)})`,
        [0, -4.3],
        "#ff7a4a",
        0,
        0,
        11,
      );
    },

    exploreCaption:
      "Change the matrix. Try making det=0 — watch the square collapse to a line!",
    exploreControls: [
      {
        key: "a",
        label: "M[0,0]  a",
        min: -3,
        max: 3,
        step: 0.25,
        init: 2,
        color: "#ff7a7a",
      },
      {
        key: "b",
        label: "M[0,1]  b",
        min: -3,
        max: 3,
        step: 0.25,
        init: 1,
        color: "#7aff7a",
      },
      {
        key: "c",
        label: "M[1,0]  c",
        min: -3,
        max: 3,
        step: 0.25,
        init: 0,
        color: "#ff7a7a",
      },
      {
        key: "d",
        label: "M[1,1]  d",
        min: -3,
        max: 3,
        step: 0.25,
        init: 2,
        color: "#7aff7a",
      },
    ],
    explore(ctx, { a = 2, b = 1, c = 0, d = 2 }) {
      const M = [a, b, c, d];
      const sq = [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ];
      const tsq = sq.map((p) => applyMat(M, p));
      const dt = det(M);
      drawGrid(ctx);
      poly(ctx, sq, "rgba(255,255,255,0.04)", "rgba(255,255,255,0.2)", 1);
      const col =
        dt < -0.1 ? "#4ac8ff" : Math.abs(dt) < 0.15 ? "#ff4444" : "#ff7a4a";
      poly(ctx, tsq, col + "33", col, 2.5);
      canvasLabel(
        ctx,
        `det = ${fmt(a, 1)}×${fmt(d, 1)} − ${fmt(b, 1)}×${fmt(c, 1)} = ${fmt(dt, 2)}`,
        [0, -4.2],
        col,
        -60,
        0,
        10,
      );
      if (Math.abs(dt) < 0.15)
        canvasLabel(
          ctx,
          "⚠ SINGULAR — collapsed to line!",
          [0, -3.4],
          "#ff4444",
          -68,
          0,
          11,
        );
      if (dt < -0.1)
        canvasLabel(
          ctx,
          "neg det = orientation flipped",
          [0, -3.4],
          "#4ac8ff",
          -72,
          0,
          10,
        );
    },
    exploreEquation({ a = 2, b = 1, c = 0, d = 2 }) {
      const dt = det([a, b, c, d]);
      return [
        { text: "det = a·d − b·c = " },
        { text: fmt(a, 2), color: "#ff7a7a" },
        { text: "·" },
        { text: fmt(d, 2), color: "#7aff7a" },
        { text: " − " },
        { text: fmt(b, 2), color: "#7aff7a" },
        { text: "·" },
        { text: fmt(c, 2), color: "#ff7a7a" },
        { text: " = " },
        {
          text: fmt(dt, 2),
          color:
            Math.abs(dt) < 0.15 ? "#ff4444" : dt < 0 ? "#4ac8ff" : "#f0b43c",
          bold: true,
        },
      ];
    },

    proveCaption:
      "Build a matrix with determinant = 4. Use the formula: det = a·d − b·c = 4.",
    proveControls: [
      {
        key: "a",
        label: "a",
        min: -4,
        max: 4,
        step: 0.5,
        init: 1,
        color: "#ff7a7a",
      },
      {
        key: "b",
        label: "b",
        min: -4,
        max: 4,
        step: 0.5,
        init: 0,
        color: "#7aff7a",
      },
      {
        key: "c",
        label: "c",
        min: -4,
        max: 4,
        step: 0.5,
        init: 0,
        color: "#ff7a7a",
      },
      {
        key: "d",
        label: "d",
        min: -4,
        max: 4,
        step: 0.5,
        init: 1,
        color: "#7aff7a",
      },
    ],
    prove(ctx, { a = 1, b = 0, c = 0, d = 1 }, solved) {
      const M = [a, b, c, d];
      const dt = det(M);
      const sq = [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ];
      const tsq = sq.map((p) => applyMat(M, p));
      drawGrid(ctx);
      // Target area
      ctx.save();
      ctx.strokeStyle = "rgba(74,255,154,0.4)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 5]);
      poly(
        ctx,
        [
          [0, 0],
          [2, 0],
          [2, 2],
          [0, 2],
        ],
        "rgba(74,255,154,0.06)",
        "rgba(74,255,154,0.4)",
        1,
      );
      ctx.setLineDash([]);
      ctx.restore();
      canvasLabel(ctx, "target area = 4", [1, 2], "#4aff9a", 10, -12, 10);
      poly(ctx, sq, "rgba(255,255,255,0.04)", "rgba(255,255,255,0.2)", 1);
      const col = solved
        ? "#4aff9a"
        : Math.abs(dt - 4) < 0.5
          ? "#f0b43c"
          : "#ff7a4a";
      poly(ctx, tsq, col + "33", col, 2.5);
      canvasLabel(ctx, `area=${fmt(dt, 2)}`, tsq[2] || [1, 1], col, 8, -12, 11);
    },
    proveEquation({ a = 1, b = 0, c = 0, d = 1 }, solved) {
      const dt = det([a, b, c, d]);
      return [
        { text: `${fmt(a, 1)}·${fmt(d, 1)} − ${fmt(b, 1)}·${fmt(c, 1)} = ` },
        {
          text: fmt(dt, 2),
          color: solved
            ? "#4aff9a"
            : Math.abs(dt - 4) < 0.5
              ? "#f0b43c"
              : "#ff7a4a",
          bold: true,
        },
        {
          text: solved ? "  = 4 ✓" : "  (need 4)",
          color: solved ? "#4aff9a" : "#888",
        },
      ];
    },
    proveCheck({ a = 1, b = 0, c = 0, d = 1 }) {
      return Math.abs(det([a, b, c, d]) - 4) < 0.3;
    },
    solvedExplanation:
      "Many solutions work — [[2,0],[0,2]] gives det=4, [[4,0],[0,1]] too, even [[1,1],[−1,3]]. The determinant is a single number that captures how much area is scaled. Forever.",
  },

  // ══ WORLD 6: EIGENVECTORS ═════════════════════════════════════════════
  {
    id: 6,
    world: "EIGENVECTORS",
    worldColor: "#ff6aaa",
    title: "Directions That Don't Rotate",
    concept:
      "An eigenvector is a direction a matrix only STRETCHES — never rotates. M×v = λ×v where λ is the eigenvalue (stretch amount).",

    watchCaption:
      "Most arrows rotate AND change length. One special direction only stretches. That's the eigenvector.",
    watchDuration: 6000,
    watch(ctx, t) {
      const M = [3, 1, 0, 2];
      drawGrid(ctx);
      // Show several vectors being transformed
      const testVecs = [
        [1, 0],
        [0, 1],
        [1, 1],
        [1, -1],
      ];
      const cols = ["#4ac8ff", "#b06aff", "#f0b43c", "#ff7a7a"];
      testVecs.forEach((v, i) => {
        const phase = Math.max(0, Math.min(t * 1.3 - i * 0.2, 1));
        const tv = applyMat(M, v);
        const cur = lerpV(v, tv, phase);
        arrow(ctx, [0, 0], v, cols[i] + "44", 1.5, 7, 0.5);
        arrow(ctx, [0, 0], cur, cols[i], 2, 8, phase);
        const isEigen = Math.abs(vdot(vnorm(tv), vnorm(v))) > 0.99;
        if (phase > 0.85 && isEigen) {
          canvasLabel(
            ctx,
            "← only stretches! eigenvector",
            cur,
            "#ff6aaa",
            8,
            -12,
            10,
          );
          ctx.save();
          ctx.strokeStyle = "#ff6aaa55";
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 5]);
          ctx.beginPath();
          ctx.moveTo(
            cpt([-vnorm(v)[0] * 5, -vnorm(v)[1] * 5])[0],
            cpt([-vnorm(v)[0] * 5, -vnorm(v)[1] * 5])[1],
          );
          ctx.lineTo(
            cpt([vnorm(v)[0] * 5, vnorm(v)[1] * 5])[0],
            cpt([vnorm(v)[0] * 5, vnorm(v)[1] * 5])[1],
          );
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        } else if (phase > 0.85) {
          canvasLabel(ctx, "rotated", cur, cols[i] + "99", 8, -10, 9);
        }
      });
      if (t > 0.7)
        canvasLabel(
          ctx,
          "M = [[3,1],[0,2]]",
          [-4.5, -4.3],
          "#b06aff",
          0,
          0,
          10,
        );
    },

    exploreCaption:
      "Gold = your vector v. Orange = M×v (after transform). When both arrows point the SAME direction, that's an eigenvector. Slide until they align.",
    exploreControls: [
      {
        key: "vx",
        label: "v.x",
        min: -3,
        max: 3,
        step: 0.1,
        init: 1,
        color: "#f0b43c",
      },
      {
        key: "vy",
        label: "v.y",
        min: -3,
        max: 3,
        step: 0.1,
        init: 0.5,
        color: "#f0b43c",
      },
    ],
    explore(ctx, { vx = 1, vy = 0.5 }) {
      const M = [3, 1, 0, 2];
      const v = [vx, vy];
      const tv = applyMat(M, v);
      drawGrid(ctx);
      canvasLabel(ctx, "M=[[3,1],[0,2]]", [-4.5, -4.3], "#b06aff", 0, 0, 10);
      const vm = vmag(v);
      if (vm > 0.1) {
        // Angle between v and Mv
        const aligned = Math.abs(vdot(vnorm(tv), vnorm(v))) > 0.97;
        arrow(ctx, [0, 0], v, "#f0b43c", 3, 11);
        canvasLabel(
          ctx,
          `v=[${fmt(vx, 1)},${fmt(vy, 1)}]`,
          v,
          "#f0b43c",
          8,
          -13,
        );
        arrow(ctx, [0, 0], tv, "#ff7a4a", 2.5, 10);
        canvasLabel(
          ctx,
          `Mv=[${fmt(tv[0], 2)},${fmt(tv[1], 2)}]`,
          tv,
          "#ff7a4a",
          8,
          13,
        );
        if (aligned) {
          const lam = vmag(tv) / vm;
          ctx.save();
          ctx.strokeStyle = "#ff6aaa66";
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 5]);
          const nv = vnorm(v);
          const [lx1, ly1] = cpt([-nv[0] * 4.5, -nv[1] * 4.5]),
            [lx2, ly2] = cpt([nv[0] * 4.5, nv[1] * 4.5]);
          ctx.beginPath();
          ctx.moveTo(lx1, ly1);
          ctx.lineTo(lx2, ly2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
          canvasLabel(
            ctx,
            `✓ EIGENVECTOR — Mv = ${fmt(lam, 2)}×v`,
            [0, -3.5],
            "#ff6aaa",
            -60,
            0,
            11,
          );
        }
      }
    },
    exploreEquation({ vx = 1, vy = 0.5 }) {
      const M = [3, 1, 0, 2];
      const v = [vx, vy];
      const tv = applyMat(M, v);
      const vm = vmag(v);
      const aligned = vm > 0.1 && Math.abs(vdot(vnorm(tv), vnorm(v))) > 0.97;
      if (!aligned) {
        const angle =
          vm < 0.1
            ? 0
            : Math.acos(Math.min(1, Math.abs(vdot(vnorm(tv), vnorm(v)))));
        return [
          { text: "Mv = [" },
          { text: fmt(tv[0], 2), color: "#ff7a4a" },
          { text: ", " },
          { text: fmt(tv[1], 2), color: "#ff7a4a" },
          { text: "]" },
          {
            text: `   angle between v and Mv: ${fmt((angle * 180) / Math.PI, 1)}°`,
          },
          { text: "   (need 0° for eigenvector)", color: "#888" },
        ];
      }
      const lam = vmag(tv) / vm;
      return [
        { text: "M × v = " },
        { text: fmt(lam, 2), color: "#ff6aaa", bold: true },
        { text: " × v" },
        { text: "   ← eigenvalue λ = " },
        { text: fmt(lam, 2), color: "#ff6aaa", bold: true },
        { text: "  ✓ EIGENVECTOR FOUND", color: "#ff6aaa" },
      ];
    },

    proveCaption:
      "For M=[[2,0],[0,3]], find the eigenvector along the Y-axis (where M only stretches vertically). Set v.x close to 0.",
    proveControls: [
      {
        key: "vx",
        label: "v.x",
        min: -0.5,
        max: 0.5,
        step: 0.05,
        init: 0.4,
        color: "#f0b43c",
      },
      {
        key: "vy",
        label: "v.y",
        min: -3,
        max: 3,
        step: 0.1,
        init: 1,
        color: "#f0b43c",
      },
    ],
    prove(ctx, { vx = 0.4, vy = 1 }, solved) {
      const M = [2, 0, 0, 3];
      const v = [vx, vy];
      const tv = applyMat(M, v);
      const vm = vmag(v);
      drawGrid(ctx);
      canvasLabel(ctx, "M=[[2,0],[0,3]]", [-4.5, -4.3], "#b06aff", 0, 0, 10);
      // Y axis hint
      ctx.save();
      ctx.strokeStyle = "rgba(255,106,170,0.2)";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(cx(0), cy(-4));
      ctx.lineTo(cx(0), cy(4));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      canvasLabel(
        ctx,
        "eigenvector direction →",
        [0.1, 3],
        "#ff6aaa44",
        0,
        0,
        9,
      );
      if (vm > 0.1) {
        arrow(ctx, [0, 0], v, "#f0b43c", 3, 11);
        canvasLabel(
          ctx,
          `v=[${fmt(vx, 2)},${fmt(vy, 1)}]`,
          v,
          "#f0b43c",
          8,
          -13,
        );
        arrow(ctx, [0, 0], tv, "#ff7a4a", 2.5, 10);
        canvasLabel(
          ctx,
          `Mv=[${fmt(tv[0], 2)},${fmt(tv[1], 2)}]`,
          tv,
          "#ff7a4a",
          8,
          13,
        );
        const aligned = Math.abs(vdot(vnorm(tv), vnorm(v))) > 0.97;
        if (aligned) {
          const lam = vmag(tv) / vm;
          ctx.save();
          ctx.strokeStyle = "#ff6aaa99";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx(0), cy(-4));
          ctx.lineTo(cx(0), cy(4));
          ctx.stroke();
          ctx.restore();
          canvasLabel(
            ctx,
            `✓ λ = ${fmt(lam, 2)} — Y axis stretches by 3`,
            [0, -3.5],
            "#ff6aaa",
            -80,
            0,
            11,
          );
        }
      }
    },
    proveEquation({ vx = 0.4, vy = 1 }, solved) {
      const M = [2, 0, 0, 3];
      const v = [vx, vy];
      const tv = applyMat(M, v);
      const vm = vmag(v);
      const aligned = vm > 0.1 && Math.abs(vdot(vnorm(tv), vnorm(v))) > 0.97;
      const lam = aligned && vm > 0.1 ? vmag(tv) / vm : null;
      return aligned
        ? [
            { text: `M×[0,${fmt(vy, 1)}] = [0,${fmt(tv[1], 2)}] = ` },
            { text: fmt(lam, 2), color: "#ff6aaa", bold: true },
            { text: `×[0,${fmt(vy, 1)}]` },
            { text: "  ✓ eigenvalue=3", color: "#ff6aaa" },
          ]
        : [
            {
              text: `Mv = [${fmt(tv[0], 2)}, ${fmt(tv[1], 2)}]   v = [${fmt(vx, 2)}, ${fmt(vy, 1)}]`,
            },
            { text: "   v.x must be ~0 for this eigenvector", color: "#888" },
          ];
    },
    proveCheck({ vx = 0.4, vy = 1 }) {
      const M = [2, 0, 0, 3];
      const v = [vx, vy];
      const tv = applyMat(M, v);
      const vm = vmag(v);
      return (
        vm > 0.2 &&
        Math.abs(vdot(vnorm(tv), vnorm(v))) > 0.97 &&
        Math.abs(vx) < 0.08
      );
    },
    solvedExplanation:
      "v=[0,1] is an eigenvector of [[2,0],[0,3]]. M×[0,1]=[0,3]=3×[0,1]. The Y-axis only stretches (by 3), never rotates. Eigenvalue=3. This is the core idea: eigenvectors are the 'unchanged directions' of a transformation.",
  },
];
