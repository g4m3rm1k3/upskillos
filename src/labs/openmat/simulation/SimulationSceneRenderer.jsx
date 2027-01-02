import { useCallback, useEffect, useRef, useState } from "react";
import { getSimElementAttachmentPoints } from "./attachments.js";
import { renderAuthoredSimElement } from "./renderAuthoredSimElement.jsx";
import { wrapSceneText } from "./sceneGeometry.js";

export function SimulationSceneRenderer({
  scene,
  C,
  showFigureNote = false,
  authoredElements = [],
  selectedElementId = "",
  selectedAttachmentId = "",
  mateSource = null,
  onSelectElement,
  onDoubleSelectElement,
  onSelectAttachment,
  onCompleteMate,
  onClearSelection,
  onDragAttachment,
}) {
  if (!scene) return null;
  const svgRef = useRef(null);
  const dragRef = useRef(null);
  const [camera, setCamera] = useState({ x: 0, y: 0, scale: 1 });
  const panRef = useRef(null);

  const screenToWorld = useCallback((clientX, clientY) => {
    if (!svgRef.current) return null;
    const svg = svgRef.current;
    const point = svg.createSVGPoint();
    point.x = clientX;
    point.y = clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const local = point.matrixTransform(ctm.inverse());
    return {
      x: (local.x - camera.x) / camera.scale,
      y: (local.y - camera.y) / camera.scale,
    };
  }, [camera]);

  useEffect(() => {
    const handleMove = (event) => {
      if (dragRef.current && typeof onDragAttachment === "function") {
        const world = screenToWorld(event.clientX, event.clientY);
        if (!world) return;
        onDragAttachment(dragRef.current, world.x, world.y);
        return;
      }
      if (panRef.current) {
        const dx = event.clientX - panRef.current.x;
        const dy = event.clientY - panRef.current.y;
        panRef.current = { x: event.clientX, y: event.clientY };
        setCamera((current) => ({ ...current, x: current.x + dx, y: current.y + dy }));
      }
    };

    const handleUp = () => {
      dragRef.current = null;
      panRef.current = null;
    };

    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
    };
  }, [onDragAttachment, screenToWorld]);

  const renderShape = (shape, index) => {
    const { type, text, ...rest } = shape;
    if (type === "text") {
      const fontSize = Number(rest.fontSize) || 12;
      const x = Number(rest.x) || 0;
      const lines = wrapSceneText(text, scene.width - x - 12, fontSize);
      return (
        <text key={`${type}-${index}`} {...rest}>
          {lines.length <= 1 ? text : lines.map((line, lineIndex) => (
            <tspan key={lineIndex} x={x} dy={lineIndex === 0 ? 0 : fontSize * 1.25}>{line}</tspan>
          ))}
        </text>
      );
    }
    if (type === "line") return <line key={`${type}-${index}`} {...rest} />;
    if (type === "circle") return <circle key={`${type}-${index}`} {...rest} />;
    if (type === "rect") return <rect key={`${type}-${index}`} {...rest} />;
    if (type === "path") return <path key={`${type}-${index}`} {...rest} />;
    if (type === "polyline") return <polyline key={`${type}-${index}`} {...rest} />;
    if (type === "polygon") return <polygon key={`${type}-${index}`} {...rest} />;
    return null;
  };

  return (
    <div className="flex h-full min-h-[420px] flex-col rounded-2xl border p-4" style={{ borderColor: C.border, background: C.surface }}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
            Model viewport
          </div>
          <div className="mt-1 text-sm font-semibold">{scene.title}</div>
        </div>
        {showFigureNote && scene.note && (
          <div className="text-[11px]" style={{ color: C.muted }}>
            {scene.note}
          </div>
        )}
      </div>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${scene.width} ${scene.height}`}
        className="min-h-0 flex-1 rounded-2xl"
        style={{ background: C.surface3 }}
        onClick={() => onClearSelection?.()}
        onWheel={(event) => {
          event.preventDefault();
          const factor = event.deltaY < 0 ? 1.08 : 0.92;
          setCamera((current) => ({
            ...current,
            scale: Math.min(4, Math.max(0.35, current.scale * factor)),
          }));
        }}
        onMouseDown={(event) => {
          if (event.target === svgRef.current) {
            panRef.current = { x: event.clientX, y: event.clientY };
          }
        }}
      >
        {Array.isArray(scene.defs) && scene.defs.length > 0 && (
          <defs>
            {scene.defs.map((def, index) => {
              if (def.type === "linearGradient") {
                return (
                  <linearGradient key={`def-${index}`} id={def.id} x1={def.x1} x2={def.x2} y1={def.y1} y2={def.y2}>
                    {def.stops?.map((stop, stopIndex) => (
                      <stop
                        key={`stop-${stopIndex}`}
                        offset={stop.offset}
                        stopColor={stop.color}
                        stopOpacity={stop.opacity}
                      />
                    ))}
                  </linearGradient>
                );
              }
              return null;
            })}
          </defs>
        )}
        <g transform={`translate(${camera.x} ${camera.y}) scale(${camera.scale})`}>
          {scene.shapes.map(renderShape)}
          {authoredElements.map((element) =>
            renderAuthoredSimElement(element, C, element.id === selectedElementId, onSelectElement, onDoubleSelectElement),
          )}
          {authoredElements.flatMap((element) => {
            const isSelectedElement = element.id === selectedElementId;
            const isMateTargetElement = Boolean(mateSource) && element.id !== mateSource.elementId;
            if (!isSelectedElement && !isMateTargetElement) return [];
            return getSimElementAttachmentPoints(element).map((point) => {
              const active = point.id === selectedAttachmentId;
              const isMateSourcePoint = mateSource?.elementId === element.id && mateSource?.attachmentId === point.id;
              const isMateTargetPoint = Boolean(mateSource) && element.id !== mateSource.elementId;
              return (
                <g
                  key={point.id}
                  onClick={(event) => {
                    event.stopPropagation();
                    if (isMateTargetPoint) {
                      onCompleteMate?.(element.id, point.id);
                      return;
                    }
                    onSelectAttachment?.(point.id);
                  }}
                  onMouseDown={(event) => {
                    if (isMateTargetPoint) return;
                    event.stopPropagation();
                    dragRef.current = point.id;
                    onSelectAttachment?.(point.id);
                  }}
                  style={{ cursor: isMateTargetPoint ? "copy" : "pointer" }}
                >
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={isMateSourcePoint ? 8 : active ? 7 : 5}
                    fill={isMateSourcePoint ? C.teal : active ? C.amber : isMateTargetPoint ? C.surface2 : C.surface}
                    stroke={isMateSourcePoint ? C.text : active ? C.text : isMateTargetPoint ? C.teal : C.blue}
                    strokeWidth={2}
                  />
                </g>
              );
            });
          })}
        </g>
      </svg>
      <div className="mt-3 flex items-center justify-between gap-3 text-[11px]" style={{ color: C.muted }}>
        <span>Drag empty space to pan. Mouse wheel to zoom.</span>
        <button
          type="button"
          onClick={() => setCamera({ x: 0, y: 0, scale: 1 })}
          className="rounded-lg border px-2.5 py-1 font-semibold"
          style={{ borderColor: C.border, background: C.surface2, color: C.text }}
        >
          Reset View
        </button>
      </div>
    </div>
  );
}
