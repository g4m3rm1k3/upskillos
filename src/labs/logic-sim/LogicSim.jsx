import { partNotes } from "./partNotes.js";
import Oscilloscope from "./Oscilloscope.jsx";
import { address, colors, newScope, sampleScope, traces } from "./instrument.js";
import { drawTargets } from "./drawTargets.js";
import { ProjectGuide, ProjectMenu } from "./ProjectGuide.jsx";
import { describe } from "./projects.js";
import { BenchHelp, ValueEditor } from "./BenchHelp.jsx";
import { useState, useEffect, useRef, useCallback } from "react";
import { ChevronDown, ChevronRight, CircleHelp, Trash2 } from "lucide-react";
import { CELL, COMP_DEFS, COMP_LABELS, DRAWERS, PREBUILT, connectBoard, getHoles, snap } from "./Breadboard.js";
import { solveAnalog } from "./AnalogEngine.js";

// ── Constants ─────────────────────────────────────────────────────────────────

const PORT_R = 4;         // hole radius

// ── Colors ───────────────────────────────────────────────────────────────────
function getColors(dark) {
  return {
    bg:        dark ? "#2c1a0a" : "#a0713a",   // wooden bench
    board:     dark ? "#f0ece0" : "#f5f0e8",   // cream breadboard
    boardHole: dark ? "#8a7055" : "#c0b09a",
    trench:    dark ? "#1a1008" : "#7a5228",   // center divider groove
    railRed:   "#ef4444",
    railBlue:  "#3b82f6",
    text: dark ? "rgb(var(--tw-custom-slate-200))" : "rgb(var(--tw-custom-slate-800))",
    wire:      dark ? "#34d399" : "#059669",
    wireHi:    dark ? "#38bdf8" : "#0284c7",
    icBody:    dark ? "#1e293b" : "#334155",
    icPins:    dark ? "#cbd5e1" : "#94a3b8",
    icText:    dark ? "#94a3b8" : "#e2e8f0",
    ledOff:    dark ? "#450a0a" : "#fef2f2",
    ledOn:     "#ef4444",
    sel:       "#38bdf8",
    woodGrain: dark ? "rgba(0,0,0,0.20)" : "rgba(0,0,0,0.11)",
    woodLight: dark ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.18)",
  };
}

function useIsDark() {
  const [isDark, setIsDark] = useState(false);
  useEffect(() => {
    const update = () => setIsDark(document.documentElement.classList.contains('dark'));
    update();
    const ob = new MutationObserver(update);
    ob.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => ob.disconnect();
  }, []);
  return isDark;
}

// Convert CSS pixels into board coordinates at the current zoom.
function pointer(e) {
  const canvas = e.currentTarget;
  const rect = canvas.getBoundingClientRect();
  return [(e.clientX-rect.left)*canvas.width/rect.width,(e.clientY-rect.top)*canvas.height/rect.height];
}

export default function LogicSim() {
  const canvasRef = useRef(null);
  const wrapRef   = useRef(null);
  const stateRef  = useRef({
    scope: newScope(),
    nodes: [],
    wires: [],
    draggingWire: null,
    _draggingWireEnd: null,
    selectedNode: null,
    selectedWire: null,
    mouseX: 0, mouseY: 0,
    panX: 0, panY: 0,
    simState: { voltages: null },
    netlist: null,
    _clickStart: null,
  });

  const [boardSize, setBoardSize] = useState(30);
  const [selLabel, setSelLabel] = useState('');
  const bb_holes = useRef([]);
  const [openDrawer, setOpenDrawer] = useState("Power & Inputs");
  const [, forceRender] = useState(0);
  const dark = useIsDark();
  const C = getColors(dark);

  const [query,setQuery] = useState("");
  const [pending,setPending] = useState(null);
  const [notice,setNotice] = useState("");
  const [warning,setWarning] = useState("");
  const [paused,setPaused] = useState(false);
  const [project,setProject] = useState(null);
  const [guideOpen,setGuideOpen] = useState(false);
  const [showScope,setShowScope] = useState(false);
  const menu = useRef(null);
  const info = useRef(null);
  const help = useRef(null);
  const st = stateRef.current;
  const selected = st.nodes.find(n => n.id === st.selectedNode);

  const fit = useCallback((zoom) => {
    const canvas = canvasRef.current;
    if (!canvas || !canvas.clientWidth || !canvas.clientHeight) return;
    const s = stateRef.current;
    const scale = zoom ?? Math.min(1.25,canvas.clientWidth/((s.boardSize+3)*CELL),canvas.clientHeight/(21*CELL));
    canvas.width = Math.round(canvas.clientWidth/scale);
    canvas.height = Math.round(canvas.clientHeight/scale);
    s.scale = scale;
    s.panX = (canvas.width-s.boardSize*CELL)/2;
    s.panY = (canvas.height-17*CELL)/2;
  },[]);

  useEffect(() => {
    bb_holes.current = getHoles(boardSize);
    st.boardSize = boardSize;
    if (st.scope.pins.some(id=>id && !bb_holes.current.some(h=>h.id===id))) Object.assign(st.scope,newScope());
    st.netlist = null;
    fit();
    const ro = new ResizeObserver(()=>fit());
    ro.observe(wrapRef.current);
    return () => ro.disconnect();
  }, [boardSize,fit,st]);

  // ── Draw ──
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    const st = stateRef.current;
    const { nodes, wires, draggingWire, _draggingWireEnd, panX, panY, selectedNode, selectedWire, simState } = st;
    const currentBoardSize = st.boardSize || 60;
    const BB_WIDTH = currentBoardSize * CELL;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);

    // Wood grain texture
    for (let i = 0; i < H + 40; i += 9) {
      const wx = Math.sin(i * 0.031) * 5 + Math.sin(i * 0.009) * 12;
      const wx2 = Math.sin(i * 0.031 + W * 0.005) * 5 + Math.sin(i * 0.009 + W * 0.003) * 12;
      ctx.strokeStyle = (i % 27 === 0) ? C.woodLight : C.woodGrain;
      ctx.lineWidth = (i % 27 === 0) ? 0.4 : 0.7;
      ctx.beginPath(); ctx.moveTo(0, i + wx); ctx.lineTo(W, i + wx2); ctx.stroke();
    }

    const tx = x => x * CELL + panX;
    const ty = y => y * CELL + panY;

    // Breadboard Body
    ctx.fillStyle = C.board;
    ctx.shadowColor = "rgba(0,0,0,0.1)"; ctx.shadowBlur = 20;
    ctx.fillRect(tx(-1), ty(-1), BB_WIDTH + 2*CELL, 17 * CELL + 2*CELL);
    ctx.shadowBlur = 0;

    // Power rail lines
    ctx.lineWidth = 3;
    ctx.strokeStyle = C.railRed;
    ctx.beginPath(); ctx.moveTo(tx(0), ty(-0.5)); ctx.lineTo(tx(currentBoardSize-1), ty(-0.5)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tx(0), ty(14.85)); ctx.lineTo(tx(currentBoardSize-1), ty(14.85)); ctx.stroke();
    ctx.strokeStyle = C.railBlue;
    ctx.beginPath(); ctx.moveTo(tx(0), ty(1.5)); ctx.lineTo(tx(currentBoardSize-1), ty(1.5)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tx(0), ty(17.2)); ctx.lineTo(tx(currentBoardSize-1), ty(17.2)); ctx.stroke();

    // Trench
    ctx.fillStyle = C.trench;
    ctx.fillRect(tx(0), ty(8.2), BB_WIDTH, 0.6*CELL);

    // Holes
    bb_holes.current.forEach(h => {
      const px = tx(h.x) + CELL/2;
      const py = ty(h.y) + CELL/2;
      ctx.fillStyle = C.boardHole;
      ctx.beginPath(); ctx.arc(px, py, PORT_R, 0, Math.PI*2); ctx.fill();
    });

    // Rail labels
    ctx.font = `bold 8px monospace`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const lx = tx(-0.5);
    ctx.fillStyle = C.railRed;
    ctx.fillText("+", lx, ty(0) + CELL/2);
    ctx.fillText("+", lx, ty(15) + CELL/2);
    ctx.fillStyle = C.railBlue;
    ctx.fillText("GND", lx, ty(1) + CELL/2);
    ctx.fillText("GND", lx, ty(16) + CELL/2);

    ctx.font="bold 11px monospace";
    ctx.fillStyle="#574637";
    for (let col=0;col<currentBoardSize;col++) {
      ctx.fillText(col+1,tx(col+.5),ty(2.5));
      ctx.fillText(col+1,tx(col+.5),ty(14.5));
    }
    for (const h of bb_holes.current) {
      if (h.x===0 && h.id.startsWith("strip")) ctx.fillText(address(h.id)[0],lx,ty(h.y+.5));
    }

    // Wires
    wires.forEach(w => {
      const h1 = bb_holes.current.find(h => h.id === w.h1);
      const h2 = bb_holes.current.find(h => h.id === w.h2);
      if (!h1 || !h2) return;
      const px1 = tx(h1.x) + CELL/2, py1 = ty(h1.y) + CELL/2;
      const px2 = tx(h2.x) + CELL/2, py2 = ty(h2.y) + CELL/2;
      const isSel = selectedWire === w.id;

      ctx.strokeStyle = isSel ? C.sel : (w.color || C.wire);
      ctx.lineWidth = isSel ? 5 : 3;
      ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(px1, py1);
      const dist = Math.hypot(px2-px1, py2-py1);
      ctx.quadraticCurveTo((px1+px2)/2, (py1+py2)/2 - dist/3, px2, py2);
      ctx.stroke();

      ctx.fillStyle = ctx.strokeStyle;
      ctx.beginPath(); ctx.arc(px1, py1, 6, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(px2, py2, 6, 0, Math.PI*2); ctx.fill();
    });

    // Dragging Wire
    if (draggingWire) {
      const h1 = bb_holes.current.find(h => h.id === draggingWire.h1);
      if (h1) {
        const px1 = tx(h1.x) + CELL/2, py1 = ty(h1.y) + CELL/2;
        ctx.strokeStyle = C.wireHi; ctx.lineWidth = 3; ctx.setLineDash([5,5]);
        ctx.beginPath(); ctx.moveTo(px1, py1);
        const dist = Math.hypot(draggingWire.mx-px1, draggingWire.my-py1);
        ctx.quadraticCurveTo((px1+draggingWire.mx)/2, (py1+draggingWire.my)/2 - dist/3, draggingWire.mx, draggingWire.my);
        ctx.stroke(); ctx.setLineDash([]);
      }
    }

    // Dragging wire endpoint
    if (_draggingWireEnd) {
      const anchorId = _draggingWireEnd.endpoint === 'h1' ? _draggingWireEnd.wire.h2 : _draggingWireEnd.wire.h1;
      const anchor = bb_holes.current.find(h => h.id === anchorId);
      if (anchor) {
        const ax = tx(anchor.x) + CELL/2, ay = ty(anchor.y) + CELL/2;
        ctx.strokeStyle = C.sel; ctx.lineWidth = 3; ctx.setLineDash([5, 5]);
        ctx.beginPath(); ctx.moveTo(ax, ay);
        const dist = Math.hypot(_draggingWireEnd.mx - ax, _draggingWireEnd.my - ay);
        ctx.quadraticCurveTo((ax + _draggingWireEnd.mx)/2, (ay + _draggingWireEnd.my)/2 - dist/3, _draggingWireEnd.mx, _draggingWireEnd.my);
        ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = C.sel;
        ctx.beginPath(); ctx.arc(_draggingWireEnd.mx, _draggingWireEnd.my, 5, 0, Math.PI*2); ctx.fill();
      }
    }

    // Nodes (Components)
    nodes.forEach(n => {
      const def = COMP_DEFS[n.type];
      const px = tx(n.x);
      const py = ty(n.y);
      const pw = def.w * CELL;
      const ph = def.h * CELL;

      ctx.save();
      if (selectedNode === n.id) {
        ctx.shadowColor = C.sel; ctx.shadowBlur = 15;
      }

      // Prepare pin inputs map if needed (like for 7-seg)
      const inputs = {};
      if (def.pins) {
         def.pins.forEach(p => {
             const net = n.pinNets ? n.pinNets[def.pins.indexOf(p)] : undefined;
             inputs[p.id] = net !== undefined ? simState.voltages[net] : 0;
         });
      }

      if (n.type === "LED") n.state.voltageDiff = inputs.anode-inputs.cathode;
      def.render(ctx, px, py, pw, ph, C, n.state || {}, inputs, simState);
      for (const pin of def.pins) {
        ctx.fillStyle = "#0f172a";
        ctx.strokeStyle = "#f1f5f9";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px+(pin.x+.5)*CELL,py+(pin.y+.5)*CELL,4,0,2*Math.PI);
        ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    });

    drawTargets(ctx,st,bb_holes.current,tx,ty);
    if (st.scope.visible) st.scope.pins.forEach((id,i)=>{
      const h=bb_holes.current.find(h=>h.id===id);
      if (!h) return;
      ctx.fillStyle=colors[i];ctx.strokeStyle="#0f172a";ctx.lineWidth=1;
      ctx.beginPath();ctx.arc(tx(h.x+.5),ty(h.y+.5),10,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.fillStyle="#0f172a";ctx.font="bold 10px monospace";ctx.fillText(traces[i],tx(h.x+.5),ty(h.y+.5));
    });
    const hover = bb_holes.current.find(h => Math.hypot(tx(h.x+.5)-st.mouseX,ty(h.y+.5)-st.mouseY)<10);
    if (hover && st.netlist && !st._dragNode) {
      const net = st.netlist.holeToNetIdx[hover.id];
      ctx.strokeStyle = "#0891b2";
      ctx.lineWidth = 2;
      for (const h of bb_holes.current) {
        if (st.netlist.holeToNetIdx[h.id] !== net) continue;
        ctx.beginPath(); ctx.arc(tx(h.x+.5),ty(h.y+.5),7,0,2*Math.PI); ctx.stroke();
      }
      const part = nodes.find(n => COMP_DEFS[n.type].pins.some(p => n.x+p.x===hover.x && n.y+p.y===hover.y));
      const pin = part && COMP_DEFS[part.type].pins.find(p=>part.x+p.x===hover.x && part.y+p.y===hover.y);
      const label = address(hover.id)+(pin?" "+pin.id:"")+" · "+simState.voltages[net].toFixed(2)+" V";
      ctx.font = "bold 14px monospace";
      const width = ctx.measureText(label).width+20;
      const left = Math.max(0,Math.min(W-width,st.mouseX-width/2));
      const top = st.mouseY<42 ? st.mouseY+16 : st.mouseY-42;
      ctx.fillStyle = "#0f172a"; ctx.fillRect(left,top,width,26);
      ctx.fillStyle = "#fff"; ctx.fillText(label,left+width/2,top+13);
    }
  }, [C,boardSize]);



  useEffect(() => {
    let animId, last = performance.now(), elapsed = 0;
    const loop = now => {
      elapsed += Math.min(.1,(now-last)/1000);
      last = now;
      if (!st.netlist) {
        st.scope.samples=[];
        st.netlist = connectBoard(st.nodes, st.wires, bb_holes.current);
        st.simState = { voltages: new Float32Array(st.netlist.numNets) };
      }
      if (paused) elapsed = 0;
      while (elapsed >= 1/60) {
        solveAnalog(st.netlist,st.nodes,st.simState);
        if (st.scope.visible) sampleScope(st.scope,st.netlist,st.simState.voltages);
        for (const n of st.nodes) {
          if (n.type !== "DC_MOTOR") continue;
          const [p,m] = n.pinNets.map(i=>st.simState.voltages[i]);
          if (Math.abs(p-m)>.5) n.state.angle = (n.state.angle || 0)+(p-m)*.1;
        }
        elapsed -= 1/60;
      }
      if (st.lastWarning !== st.simState.warning) {
        st.lastWarning = st.simState.warning;
        setWarning(st.lastWarning || "");
      }
      draw();
      animId = requestAnimationFrame(loop);
    };
    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [dark,paused,st]);

  // ── Interaction ──
  const getHoleAt = useCallback((mx, my) => {
    const st = stateRef.current;
    for (const h of bb_holes.current) {
      const px = h.x * CELL + st.panX + CELL/2;
      const py = h.y * CELL + st.panY + CELL/2;
      if (Math.hypot(mx - px, my - py) < 10) return h;
    }
    return null;
  }, []);

  const getNodeAt = useCallback((mx, my) => {
    const st = stateRef.current;
    for (const n of [...st.nodes].reverse()) {
      const def = COMP_DEFS[n.type];
      const nx = n.x * CELL + st.panX;
      const ny = n.y * CELL + st.panY;
      const nw = def.w * CELL;
      const nh = def.h * CELL;
      if (mx >= nx && mx <= nx+nw && my >= ny && my <= ny+nh) {
         for (const pin of def.pins) {
            const px = (n.x + pin.x) * CELL + st.panX + CELL/2;
            const py = (n.y + pin.y) * CELL + st.panY + CELL/2;
            if (Math.hypot(mx - px, my - py) < 6) return { node: n, pin: pin };
         }
         return { node: n, pin: null };
      }
    }
    return null;
  }, []);

  const onMouseDown = useCallback((e) => {
    const [mx,my] = pointer(e);
    const st = stateRef.current;
    setNotice("");
    if (st.scope.picking!==null && e.button===0) {
      const h=getHoleAt(mx,my);
      if (h) {
        st.scope.pins[st.scope.picking]=h.id;
        st.scope.samples=[];
        st.scope.hold=false;
        st.scope.picking=null;
      }
      return;
    }
    if (pending && e.button === 0) {
      place(pending,mx,my);
      return;
    }
    st._clickStart = { x: mx, y: my };

    const getWireAt = (mx, my) => {
      let closest = null;
      let minDist = 8;
      for (const w of st.wires) {
        const hole1 = bb_holes.current.find(h => h.id === w.h1);
        const hole2 = bb_holes.current.find(h => h.id === w.h2);
        if (!hole1 || !hole2) continue;
        const x1 = hole1.x * CELL + st.panX + CELL/2;
        const y1 = hole1.y * CELL + st.panY + CELL/2;
        const x2 = hole2.x * CELL + st.panX + CELL/2;
        const y2 = hole2.y * CELL + st.panY + CELL/2;

        const cx = (x1+x2)/2;
        const distSeg = Math.hypot(x2-x1, y2-y1);
        const cy = (y1+y2)/2 - distSeg/3;

        const pts = [
          {x: x1, y: y1},
          {x: 0.5625*x1 + 0.375*cx + 0.0625*x2, y: 0.5625*y1 + 0.375*cy + 0.0625*y2},
          {x: 0.25*x1 + 0.5*cx + 0.25*x2, y: 0.25*y1 + 0.5*cy + 0.25*y2},
          {x: 0.0625*x1 + 0.375*cx + 0.5625*x2, y: 0.0625*y1 + 0.375*cy + 0.5625*y2},
          {x: x2, y: y2}
        ];

        for (let i=0; i<4; i++) {
          const p1 = pts[i], p2 = pts[i+1];
          const A = mx - p1.x, B = my - p1.y, C = p2.x - p1.x, D = p2.y - p1.y;
          const dot = A*C + B*D, len_sq = C*C + D*D;
          let param = -1;
          if (len_sq != 0) param = dot / len_sq;
          let xx, yy;
          if (param < 0) { xx = p1.x; yy = p1.y; }
          else if (param > 1) { xx = p2.x; yy = p2.y; }
          else { xx = p1.x + param * C; yy = p1.y + param * D; }
          const d = Math.hypot(mx - xx, my - yy);
          if (d < minDist) { minDist = d; closest = w; }
        }
      }
      return closest;
    };

    if (e.button === 2) {
      e.preventDefault();
      const wireHit = getWireAt(mx, my);
      if (wireHit) {
        st.wires = st.wires.filter(w => w.id !== wireHit.id);
        st.netlist = null; setSelLabel('');
        st.selectedWire = null;
        return;
      }
      const nodeHit = getNodeAt(mx, my);
      if (nodeHit) {
        st.nodes = st.nodes.filter(n => n.id !== nodeHit.node.id);
        st.netlist = null; setSelLabel('');
        st.selectedNode = null;
        return;
      }
      return;
    }

    if (e.button === 1 || e.button === 4) {
      st._panning = true; st._panStartX = mx - st.panX; st._panStartY = my - st.panY; return;
    }

    // Wire endpoint drag — grab an endpoint and reroute the wire
    const epThresh = PORT_R * 2;
    for (const w of st.wires) {
      const h1 = bb_holes.current.find(h => h.id === w.h1);
      const h2 = bb_holes.current.find(h => h.id === w.h2);
      if (!h1 || !h2) continue;
      const px1 = h1.x * CELL + st.panX + CELL/2;
      const py1 = h1.y * CELL + st.panY + CELL/2;
      const px2 = h2.x * CELL + st.panX + CELL/2;
      const py2 = h2.y * CELL + st.panY + CELL/2;
      if (Math.hypot(mx - px1, my - py1) < epThresh) {
        st._draggingWireEnd = { wire: w, endpoint: 'h1', mx, my };
        st.selectedNode = null; st.selectedWire = w.id;
        setSelLabel('Wire');
        return;
      }
      if (Math.hypot(mx - px2, my - py2) < epThresh) {
        st._draggingWireEnd = { wire: w, endpoint: 'h2', mx, my };
        st.selectedNode = null; st.selectedWire = w.id;
        setSelLabel('Wire');
        return;
      }
    }

    const nodeHit = getNodeAt(mx, my);
    if (nodeHit) {
      if (nodeHit.pin) {
        const hole = getHoleAt(mx, my);
        if (hole) { st.draggingWire = { h1: hole.id, mx, my }; return; }
      } else {
        st.selectedNode = nodeHit.node.id;
        st.selectedWire = null;
        setSelLabel(COMP_LABELS[nodeHit.node.type] || nodeHit.node.label || DRAWERS.flatMap(d=>d.items).find(i=>i.type===nodeHit.node.type)?.label || nodeHit.node.type);
        st._dragNode = nodeHit.node;
        if (st._dragNode.state.momentary) {
          st._dragNode.state.on=true;
          st.netlist=null;
        }
        st._dragOffX = mx - (nodeHit.node.x * CELL + st.panX);
        st._dragOffY = my - (nodeHit.node.y * CELL + st.panY);
        return;
      }
    }

    const hole = getHoleAt(mx, my);
    if (hole) {
      st.draggingWire = { h1: hole.id, mx, my };
      return;
    }

    const wireHit = getWireAt(mx, my);
    if (wireHit) {
      st.selectedWire = wireHit.id;
      st.selectedNode = null;
      setSelLabel('Wire');
      return;
    }

    st.selectedNode = null;
    st.selectedWire = null;
    setSelLabel('');
    st._panning = true; st._panStartX = mx - st.panX; st._panStartY = my - st.panY;
  }, [getHoleAt, getNodeAt, pending]);

  const onMouseMove = useCallback((e) => {
    const [mx,my] = pointer(e);
    const st = stateRef.current;

    st.mouseX = mx; st.mouseY = my;
    if (st._panning) { st.panX = mx - st._panStartX; st.panY = my - st._panStartY; return; }
    if (st._draggingWireEnd) { st._draggingWireEnd.mx = mx; st._draggingWireEnd.my = my; return; }
    if (st.draggingWire) { st.draggingWire.mx = mx; st.draggingWire.my = my; return; }
    if (st._dragNode) {
      const gx = Math.round((mx - st._dragOffX - st.panX) / CELL);
      const gy = Math.round((my - st._dragOffY - st.panY) / CELL);
      snap(st,st._dragNode,gx,gy);
    }
  }, []);

  const onMouseUp = useCallback((e) => {
    const [mx,my] = pointer(e);
    const st = stateRef.current;

    const isClick = Math.hypot(mx - (st._clickStart?.x || mx), my - (st._clickStart?.y || my)) < 5;

    if (st._dragNode?.state.momentary) {
      st._dragNode.state.on=false;
      st.netlist=null;
    }
    if (st._draggingWireEnd) {
      const hole = getHoleAt(mx, my);
      if (hole) {
        const other = st._draggingWireEnd.endpoint === 'h1' ? st._draggingWireEnd.wire.h2 : st._draggingWireEnd.wire.h1;
        if (hole.id !== other) {
          if (st._draggingWireEnd.wire[st._draggingWireEnd.endpoint] !== hole.id) {
            st._draggingWireEnd.wire[st._draggingWireEnd.endpoint] = hole.id;
            st.netlist = null;
          }
        }
      }
      st._draggingWireEnd = null;
      return;
    }

    if (st.draggingWire) {
      const hole = getHoleAt(mx, my);
      if (hole && hole.id !== st.draggingWire.h1) {
        const colors = ["#ef4444", "#3b82f6", "#22c55e", "#f59e0b", "#a855f7", "#e2e8f0"];
        st.netlist = null;
        st.wires.push({ id: "w"+Date.now(), h1: st.draggingWire.h1, h2: hole.id, color: colors[Math.floor(Math.random()*colors.length)] });
      }
      st.draggingWire = null;
    } else if (st._dragNode && isClick) {
      const n = st._dragNode;
      if (!n.state.momentary && ["SWITCH","SPDT","DPDT","REED"].includes(n.type)) {
        st.netlist = null;
        n.state = { on: !n.state?.on };
      } else if (n.type === "DIP_SWITCH") {
        const localX = mx - (n.x * CELL + st.panX);
        const col = Math.floor(localX / CELL);
        if (col >= 0 && col < 4) {
          const sw = n.state?.switches ? [...n.state.switches] : [false,false,false,false];
          st.netlist = null;
          sw[col] = !sw[col];
          n.state = { ...n.state, switches: sw };
        }
      } else if (n.type === "POTENTIOMETER") {
        let val = n.state?.value ?? 0.5;
        val = (val + 0.25) > 1.0 ? 0.0 : val + 0.25;
        n.state = { ...n.state, value: val };
      } else if (n.type === "PHOTORESISTOR") {
        let light = n.state?.light ?? 0.5;
        light = light === 0.5 ? 1.0 : (light === 1.0 ? 0.0 : 0.5);
        n.state = { ...n.state, light: light };
      }
    }

    forceRender(v=>v+1);
    st._dragNode = null;
    st._draggingWireEnd = null;
    st._panning = false;
  }, [getHoleAt]);

  function place(item,mx,my) {
    const def = COMP_DEFS[item.type];
    const n = {id: "n"+Date.now(),type:item.type,label:item.label,state:structuredClone(item.state || {})};
    const x=(mx-st.panX)/CELL, y=(my-st.panY)/CELL;
    const target=item.target;
    const inside=target && x>=target.x && x<=target.x+def.w && y>=target.y && y<=target.y+def.h;
    if (!snap(st,n,inside?target.x:Math.round(x-def.w/2),inside?target.y:Math.round(y-def.h/2))) {
      setNotice("That space is occupied. Try a free column.");
      return;
    }
    st.nodes.push(n);
    st.selectedNode = n.id;
    st.selectedWire = null;
    setSelLabel(COMP_LABELS[item.type] || item.label);
    setPending(null);
    setNotice("");
    forceRender(v=>v+1);
  }

  function removeSelected() {
    st.nodes = st.nodes.filter(n => n.id !== st.selectedNode);
    st.wires = st.wires.filter(w => w.id !== st.selectedWire);
    st.selectedNode = st.selectedWire = st.netlist = null;
    setSelLabel("");
  }

  function onKeyDown(e) {
    if (e.key === "Escape") { st.scope.picking=null; setPending(null); setNotice(""); }
    if (e.target.matches("input,select") || help.current.open || menu.current.open || info.current.open) return;
    if (e.key === "Backspace" || e.key === "Delete") {
      e.preventDefault();
      removeSelected();
    }
  }

  function openMenu() {
    forceRender(v=>v+1);
    menu.current.showModal();
  }
  function toggleScope() {
    st.scope.picking=null;
    st.scope.samples=[];
    st.scope.visible=!showScope;
    st.scope.hold=false;
    setShowScope(!showScope);
  }
  function startProject(p,explore=false) {
    loadPrebuilt("blank",explore?p.board:PREBUILT.blank);
    setBoardSize(30);
    setProject({data:p,attempt:Date.now()});
    setGuideOpen(true);
  }
  function assist({part,wire}) {
    st.scope.picking=null;
    setNotice("");
    setPending(null);
    if (part) {
      const def=COMP_DEFS[part.type];
      place({...part,label:describe(part)},st.panX+(part.x+def.w/2)*CELL,st.panY+(part.y+def.h/2)*CELL);
    } else {
      st.wires.push({...wire,id:"w"+Date.now()});
      st.netlist=null;
    }
    forceRender(v=>v+1);
  }
  const loadPrebuilt = (key,p=PREBUILT[key]) => {
    if (p) {
      setProject(null);
      setGuideOpen(false);
      Object.assign(st.scope,newScope());
      st.netlist = null;
      setNotice("");
      setPending(null);
      setPaused(false);
      if (key !== "blank") setBoardSize(key === "led_basic" || key === "555_astable" ? 30 : 60);
      fit();
      stateRef.current.nodes = JSON.parse(JSON.stringify(p.nodes));
      stateRef.current.wires = JSON.parse(JSON.stringify(p.wires));
      stateRef.current.simState = { voltages: null };
      stateRef.current.selectedNode = null;
      stateRef.current.selectedWire = null;
      setSelLabel('');
    }
  };

  const visible = DRAWERS.map(group=>({...group,items:group.items.filter(item=>
    item.label.toLowerCase().includes(query.trim().toLowerCase()))})).filter(g=>g.items.length);
  const button = "rounded px-2 py-1.5 bg-slate-100 dark:bg-slate-800 hover:ring-1 ring-sky-500";
  return (
    <div onKeyDown={onKeyDown} className="text-slate-800 dark:text-slate-100 flex flex-col w-full h-full bg-slate-50 dark:bg-slate-950 font-sans relative">
      {/* ── Top Toolbar ── */}
      <div className="py-2 text-sm flex-wrap border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex items-center px-3 shrink-0 gap-2">
        <button className="rounded bg-teal-700 text-white px-3 py-1.5 font-semibold" onClick={openMenu}>Lessons</button>
        <ProjectMenu dialog={menu} start={startProject}/>
        <button aria-pressed={showScope} className={showScope?"rounded bg-cyan-700 text-white px-3 py-1.5":button} onClick={toggleScope}>Scope</button>
        <select className="bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded text-sm px-3 py-1.5 outline-none text-slate-800 dark:text-slate-200"
                aria-label="Load example" value="" onChange={e => loadPrebuilt(e.target.value)}>
          <option value="" disabled>Examples &amp; reset</option>
          <option value="blank">Empty Board</option>
          <option value="led_basic">Basic LED Circuit</option>
          <option value="half_adder">Half Adder (XOR + AND)</option>
          <option value="adder_7seg">Adder → 7-Segment Display</option>
          <option value="555_astable">555 Astable Oscillator</option>
        </select>

        <button className={button} onClick={()=>setPaused(!paused)}>{paused ? "Resume" : "Pause"}</button>
        <button aria-label="Zoom out" className={button} onClick={()=>fit(Math.max(.25,st.scale/1.25))}>−</button>
        <button className={button} onClick={()=>fit()}>Fit</button>
        <button aria-label="Zoom in" className={button} onClick={()=>fit(Math.min(3,st.scale*1.25))}>+</button>
        <select aria-label="Board size" className={button+" ml-auto"} value={boardSize} onChange={e=>{
          const size = Number(e.target.value);
          if (st.nodes.some(n=>n.x+COMP_DEFS[n.type].w>size) ||
            st.wires.some(w=>[w.h1,w.h2].some(h=>Number(h.split("_").at(-1))>=size))) {
            setNotice("Move parts and wires into the first "+size+" columns before shrinking.");
            return;
          }
          setNotice("");
          setBoardSize(size);
        }}>
          <option value={30}>30 columns</option>
          <option value={60}>60 columns</option>
          <option value={63}>63 columns</option>
        </select>
        <button className="flex items-center gap-1 bg-sky-700 text-white rounded px-3 py-1.5" onClick={()=>help.current.showModal()}>
          <CircleHelp size={16}/> Help
        </button>
        <BenchHelp dialog={help}/>
        <dialog ref={info} className="m-auto w-96 max-w-[90vw] rounded-xl p-5 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 backdrop:bg-black/50">
          {selected && <>
            <h2 className="font-bold text-lg">{selected.label || selLabel}</h2>
            <p className="my-3">{partNotes[selected.type]}</p>
            <p className="mb-3 text-xs">Pins · {COMP_DEFS[selected.type].pins.map(p=>p.id).join(" · ")}</p>
          </>}
          <button className={button} onClick={()=>info.current.close()}>Close</button>
        </dialog>
      </div>
      <div className="flex-1 flex overflow-hidden">
        {/* ── Accordion Drawers ── */}
        <div className="w-60 lg:w-72 flex flex-col border-r border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 z-10 flex-shrink-0">
          {project && <>
            <div className="flex gap-2 p-2 text-sm">
              <button className={button+" flex-1"} aria-pressed={guideOpen} onClick={()=>setGuideOpen(true)}>Guide</button>
              <button className={button+" flex-1"} aria-pressed={!guideOpen} onClick={()=>setGuideOpen(false)}>Parts</button>
            </div>
            <div className={guideOpen?"flex flex-col min-h-0 flex-1":"hidden"}>
              <ProjectGuide key={project.attempt} project={project.data} st={st} paused={paused}
                restart={()=>startProject(project.data)} exit={()=>{setProject(null);setGuideOpen(false);setPending(null)}}
                openMenu={openMenu} assist={assist} pick={part=>{st.scope.picking=null;setPending({...part,target:part,label:describe(part)})}}/>
            </div>
          </>}
          {!guideOpen && <>
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
            <h3 className="font-bold mb-2">Components</h3>
            <input type="search" placeholder="Find a component" aria-label="Find a component" value={query}
              onChange={e=>setQuery(e.target.value)} className="w-full text-sm border border-slate-400 rounded px-2 py-1.5 bg-transparent"/>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar">
            {!visible.length && <p className="p-3 text-sm">No matching parts</p>}
            {visible.map((drawer) => (
              <div key={drawer.title} className="border-b border-slate-200 dark:border-slate-800">
                <button className="w-full flex items-center justify-between p-3 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                        onClick={() => setOpenDrawer(openDrawer === drawer.title ? null : drawer.title)}>
                  <span className="font-semibold text-sm text-slate-800 dark:text-slate-200">{drawer.title}</span>
                  {openDrawer === drawer.title ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronRight className="w-4 h-4 text-slate-500" />}
                </button>
                {(query || openDrawer === drawer.title) && (
                  <div className="p-3 bg-slate-50 dark:bg-slate-950 flex flex-col gap-2">
                    {drawer.items.map((item, idx) => (
                      <button key={idx} draggable onClick={()=>{ setPending(item); setNotice(""); }}
                           onDragStart={e=>e.dataTransfer.setData("text/plain",item.label)}
                           className="p-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded cursor-grab hover:border-sky-400 hover:shadow-sm transition-all text-sm font-medium text-slate-700 dark:text-slate-300">
                        {item.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          </>}
        </div>

        {/* ── Canvas Area ── */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          <div className="flex-1 relative min-h-0 cursor-crosshair" ref={wrapRef}>
          <canvas ref={canvasRef} tabIndex={0} aria-label="Interactive breadboard"
            className="absolute inset-0 w-full h-full block touch-none"
            onDrop={e=>{
              e.preventDefault();
              const label = e.dataTransfer.getData("text/plain");
              const item = DRAWERS.flatMap(d=>d.items).find(i=>i.label===label);
              if (item) place(item,...pointer(e));
              e.currentTarget.focus();
            }} onDragOver={e=>e.preventDefault()}
            onContextMenu={e => e.preventDefault()}
            onPointerDown={e=>{
              e.currentTarget.focus();
              e.currentTarget.setPointerCapture(e.pointerId);
              onMouseDown(e);
            }}
            onPointerMove={onMouseMove} onPointerUp={onMouseUp}
            onPointerCancel={()=>{if (st._dragNode?.state.momentary) {st._dragNode.state.on=false; st.netlist=null;} st._panning=false; st._dragNode=st.draggingWire=st._draggingWireEnd=null;}}
            onPointerLeave={()=>{st.mouseX=-100;}}
            onWheel={(e) => {
              const st = stateRef.current;
              st.panX -= e.deltaX; st.panY -= e.deltaY;
            }}
          />
          </div>
          {showScope && <Oscilloscope scope={st.scope} close={toggleScope}/>}
          <div role="status" className="flex flex-wrap items-center gap-3 text-sm min-h-12 px-3 py-2">
            {(warning || notice) && <strong className="text-orange-700 dark:text-orange-300">{warning || notice}</strong>}
            {pending ? <>
              Place {pending.label} on the board
              <button className={button} onClick={()=>setPending(null)}>Cancel</button>
            </> : selLabel ? <>
              <strong>{selLabel}</strong>
              {selected && <button className={button} onClick={()=>info.current.showModal()}>About part</button>}
              {selected && <ValueEditor node={selected} refresh={()=>{
                st.scope.samples=[];
                st.scope.hold=false;
                forceRender(v=>v+1);
              }}/>}
              <button className={button+" flex items-center gap-1"} onClick={removeSelected}><Trash2 size={14}/> Delete</button>
            </> : "Select a part, then tap the board. Drag between holes to wire. Hover to measure."}
          </div>
        </div>
      </div>
    </div>
  );
}
