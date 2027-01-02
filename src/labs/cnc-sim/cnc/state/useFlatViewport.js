import { useCallback, useEffect, useRef, useState } from "react";
import { C } from "../sim/palette.js";
import { snapPoint } from "../sim/sketch.js";
import { drawLatheView, latheScale } from "../viewport/latheView.js";
import { drawMillView, millScale } from "../viewport/millView.js";

// The 2D views: the camera, drawing on the canvas, and the mouse.
export function useFlatViewport(styles, machine, toolTable, setup, run, sketch) {
  const { theme } = styles;
  const { mach } = machine;
  const { tools } = toolTable;
  const { fixtures, stock } = setup;
  const { activeChannel, curPt, matRemoval, ms, msRef, pathPts } = run;
  const { addPoint, drawActive, drawPts, drawTool, finishSketch, geoms, selGeom, snapMode } = sketch;

  const [layers, setLayers] = useState({
    stock: true,
    grid: true,
    tool: true,
    removal: true,
  });

  const [vpView, setVpView] = useState("iso");
  const [snapIndicator, setSnapIndicator] = useState(null);
  const vpRef = useRef(null);
  const cvsRef = useRef(null);
  const camRef = useRef({ px: 0, py: 0, zoom: 1, az: -0.65, el: 0.48 });
  const dragRef = useRef({ on: false, btn: 0, lx: 0, ly: 0 });

  const draw = useCallback(() => {
    const cvs = cvsRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext("2d");
    const size = { W: cvs.width, H: cvs.height, cam: camRef.current };
    ctx.fillStyle = C.vpBg;
    ctx.fillRect(0, 0, size.W, size.H);
    const drawView = mach.isLathe ? drawLatheView : drawMillView;
    drawView(ctx, size, {
      layers,
      stock,
      fixtures,
      tools,
      geoms,
      selGeom,
      drawTool,
      drawPts,
      drawActive,
      snapIndicator,
      matRemoval,
      curPt,
      activeChannel,
      path: pathPts,
      machine: msRef.current,
    });
  }, [
    mach,
    layers,
    stock,
    fixtures,
    geoms,
    drawPts,
    drawActive,
    drawTool,
    selGeom,
    snapIndicator,
    matRemoval,
    curPt,
    activeChannel,
    pathPts,
    tools,
    theme,
  ]);

  useEffect(() => {
    if (vpView === "iso") return;
    const cvs = cvsRef.current,
      vp = vpRef.current;
    if (!cvs || !vp) return;
    const ro = new ResizeObserver(() => {
      cvs.width = vp.clientWidth;
      cvs.height = vp.clientHeight;
      draw();
    });
    ro.observe(vp);
    cvs.width = vp.clientWidth;
    cvs.height = vp.clientHeight;
    draw();
    return () => ro.disconnect();
  }, [draw, vpView]);

  useEffect(() => {
    if (vpView === "iso") return;
    draw();
  }, [
    draw,
    ms,
    curPt,
    geoms,
    drawPts,
    drawActive,
    layers,
    stock,
    matRemoval,
    vpView,
  ]);

  const s2w = useCallback(
    (sx, sy) => {
      const cvs = cvsRef.current;
      if (!cvs) return { x: 0, y: 0 };
      const cam = camRef.current,
        W = cvs.width,
        H = cvs.height;
      if (mach.isLathe) {
        const sc = latheScale(cam, W, H);
        const z = (sx - (W / 2 + cam.px)) / sc;
        const xr = -(sy - (H * 0.5 + cam.py)) / sc;
        return { x: z, y: xr }; // x=Z coord, y=X radius
      } else {
        const sc2 = millScale(cam, W, H);
        const az = cam.az;
        const rx = (sx - W / 2) / sc2 - cam.px;
        const ry = -(sy - H / 2) / sc2 - cam.py;
        const wx = rx * Math.cos(az) + ry * Math.sin(az);
        const wy = -rx * Math.sin(az) + ry * Math.cos(az);
        return { x: wx, y: wy };
      }
    },
    [mach.isLathe],
  );

  const snapWorld = useCallback(
    (x, y) => {
      const cvs = cvsRef.current;
      const scaleOf = mach.isLathe ? latheScale : millScale;
      const scale = cvs ? scaleOf(camRef.current, cvs.width, cvs.height) : 0;
      return snapPoint({ x, y }, snapMode, { shapes: geoms, drawn: drawPts, scale });
    },
    [snapMode, geoms, drawPts, mach.isLathe],
  );

  const onMouseMove = useCallback(
    (e) => {
      const d = dragRef.current;
      if (d.on) {
        const dx = e.clientX - d.lx,
          dy = e.clientY - d.ly;
        if (d.btn === 1) {
          if (mach.isLathe) {
            camRef.current.px += dx;
            camRef.current.py += dy;
          } else {
            camRef.current.az -= dx * 0.007;
            camRef.current.el = Math.max(
              -1.5,
              Math.min(1.5, camRef.current.el + dy * 0.007),
            );
          }
        } else if (d.btn === 2 || d.btn === 4) {
          const W = cvsRef.current?.width || 800,
            H = cvsRef.current?.height || 600;
          const sc = (mach.isLathe ? latheScale : millScale)(camRef.current, W, H);
          camRef.current.px += dx / sc;
          camRef.current.py -= dy / sc;
        }
        dragRef.current.lx = e.clientX;
        dragRef.current.ly = e.clientY;
        draw();
      }
      if (drawTool !== "select") {
        const rect = cvsRef.current?.getBoundingClientRect();
        if (!rect) return;
        const raw = s2w(e.clientX - rect.left, e.clientY - rect.top);
        const snapped = snapWorld(raw.x, raw.y);
        setSnapIndicator({
          wx: snapped.x,
          wy: snapped.y,
          sx: e.clientX - rect.left,
          sy: e.clientY - rect.top,
        });
      }
    },
    [mach.isLathe, drawTool, s2w, snapWorld, draw],
  );

  const onMouseDown = useCallback(
    (e) => {
      if (drawTool === "select") {
        dragRef.current = {
          on: true,
          btn: e.buttons,
          lx: e.clientX,
          ly: e.clientY,
        };
        return;
      }
      e.preventDefault();
      const rect = cvsRef.current?.getBoundingClientRect();
      if (!rect) return;
      const raw = s2w(e.clientX - rect.left, e.clientY - rect.top);
      addPoint(snapWorld(raw.x, raw.y));
    },
    [drawTool, s2w, snapWorld, addPoint],
  );

  const onMouseUp = useCallback(() => {
    dragRef.current.on = false;
  }, []);

  const onContextMenu = useCallback(
    (e) => {
      e.preventDefault();
      finishSketch();
    },
    [finishSketch],
  );

  const setVPView = useCallback(
    (v) => {
      setVpView(v);
      camRef.current.px = 0;
      camRef.current.py = 0;
      camRef.current.zoom = 1;
      if (v === "top") {
        camRef.current.az = 0;
        camRef.current.el = Math.PI / 2 - 0.01;
      } else if (v === "front") {
        camRef.current.az = 0;
        camRef.current.el = 0;
      } else if (v === "side") {
        camRef.current.az = Math.PI / 2;
        camRef.current.el = 0;
      } else if (v === "lathe") {
        camRef.current.az = 0;
        camRef.current.el = 0;
      } else {
        camRef.current.az = -0.65;
        camRef.current.el = 0.48;
      }
      draw();
    },
    [draw],
  );

  // Wheel: must be non-passive to call preventDefault
  useEffect(() => {
    const cvs = cvsRef.current;
    if (!cvs) return;
    const h = (e) => {
      e.preventDefault();
      camRef.current.zoom = Math.max(
        0.05,
        Math.min(20, camRef.current.zoom * (e.deltaY > 0 ? 0.88 : 1.14)),
      );
      draw();
    };
    cvs.addEventListener("wheel", h, { passive: false });
    return () => cvs.removeEventListener("wheel", h);
  }, [draw]);

  return {
    layers, setLayers, vpView, vpRef, cvsRef, draw, onMouseMove, onMouseDown, onMouseUp, onContextMenu,
    setVPView,
  };
}
