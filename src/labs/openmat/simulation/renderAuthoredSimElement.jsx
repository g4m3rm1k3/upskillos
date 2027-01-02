import { buildSpringPolyline } from "./sceneGeometry.js";

export function renderAuthoredSimElement(element, C, isSelected, onSelect, onDoubleSelect) {
  const common = {
    onClick: (event) => {
      event.stopPropagation();
      onSelect?.(element.id);
    },
    onDoubleClick: (event) => {
      event.stopPropagation();
      onDoubleSelect?.(element.id);
    },
    style: { cursor: "pointer" },
  };
  const highlight = isSelected ? { stroke: C.amber, strokeWidth: 3 } : {};

  if (element.type === "line") {
    if (element.role === "spring") {
      return (
        <polyline
          key={element.id}
          points={buildSpringPolyline(Number(element.x1), Number(element.y1), Number(element.x2), Number(element.y2))}
          fill="none"
          stroke={isSelected ? C.amber : C.teal}
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
          {...common}
        />
      );
    }
    return (
      <line
        key={element.id}
        x1={element.x1}
        y1={element.y1}
        x2={element.x2}
        y2={element.y2}
        stroke={isSelected ? C.amber : element.stroke || C.blue}
        strokeWidth={element.role === "rod" ? 6 : 4}
        strokeLinecap="round"
        {...common}
      />
    );
  }

  if (element.type === "rect") {
    return (
      <rect
        key={element.id}
        x={element.x}
        y={element.y}
        width={element.width}
        height={element.height}
        rx={element.role === "mass" ? 14 : 8}
        fill={element.fill || C.blue}
        opacity={0.88}
        {...highlight}
        {...common}
      />
    );
  }

  if (element.type === "circle") {
    return (
      <circle
        key={element.id}
        cx={element.cx}
        cy={element.cy}
        r={element.r}
        fill={element.fill || C.teal}
        opacity={0.9}
        {...highlight}
        {...common}
      />
    );
  }

  if (element.type === "polygon") {
    const points = [];
    for (let index = 0; index < element.points.length; index += 2) {
      points.push(`${element.points[index]},${element.points[index + 1]}`);
    }
    return (
      <polygon
        key={element.id}
        points={points.join(" ")}
        fill={element.fill || C.teal}
        fillOpacity={0.2}
        stroke={isSelected ? C.amber : element.stroke || C.teal}
        strokeWidth={isSelected ? 3 : 2}
        {...common}
      />
    );
  }

  if (element.type === "force") {
    const dx = Number(element.x2) - Number(element.x1);
    const dy = Number(element.y2) - Number(element.y1);
    const length = Math.hypot(dx, dy) || 1;
    const ux = dx / length;
    const uy = dy / length;
    const arrow = 14;
    const px = -uy;
    const py = ux;
    const tipX = Number(element.x2);
    const tipY = Number(element.y2);
    const baseX = tipX - ux * arrow;
    const baseY = tipY - uy * arrow;
    const color = isSelected ? C.amber : element.stroke || C.red;
    return (
      <g key={element.id} {...common}>
        <line x1={element.x1} y1={element.y1} x2={tipX} y2={tipY} stroke={color} strokeWidth={4} strokeLinecap="round" />
        <polygon
          points={`${tipX},${tipY} ${baseX + px * 6},${baseY + py * 6} ${baseX - px * 6},${baseY - py * 6}`}
          fill={color}
        />
        <text x={baseX + px * 10} y={baseY + py * 10} fill={color} fontSize="12" fontWeight="700">
          {element.label || "F"} {Number(element.magnitude || length).toFixed(0)}
        </text>
      </g>
    );
  }

  if (element.type === "support") {
    const size = Number(element.size || 26);
    const x = Number(element.x);
    const y = Number(element.y);
    const color = isSelected ? C.amber : element.fill || C.amber;
    return (
      <g key={element.id} {...common}>
        <polygon points={`${x},${y} ${x - size / 2},${y + size} ${x + size / 2},${y + size}`} fill={color} fillOpacity="0.3" stroke={color} strokeWidth={2} />
        <line x1={x - size / 2 - 8} y1={y + size} x2={x + size / 2 + 8} y2={y + size} stroke={color} strokeWidth={3} />
      </g>
    );
  }

  if (element.type === "moment") {
    const radius = Number(element.radius || 32);
    const x = Number(element.x);
    const y = Number(element.y);
    const color = isSelected ? C.amber : element.stroke || C.purple;
    const d = `M ${x - radius} ${y} A ${radius} ${radius} 0 1 1 ${x + radius * 0.6} ${y - radius * 0.78}`;
    return (
      <g key={element.id} {...common}>
        <path d={d} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" />
        <polygon points={`${x + radius * 0.6},${y - radius * 0.78} ${x + radius * 0.2},${y - radius * 0.72} ${x + radius * 0.42},${y - radius * 0.38}`} fill={color} />
        <text x={x + radius + 4} y={y - radius + 4} fill={color} fontSize="12" fontWeight="700">
          {element.label || "M"} {Number(element.magnitude || 0).toFixed(0)}
        </text>
      </g>
    );
  }

  if (element.type === "dimension") {
    const x1 = Number(element.x1);
    const y1 = Number(element.y1);
    const x2 = Number(element.x2);
    const y2 = Number(element.y2);
    const offset = Number(element.offset || 16);
    const dx = x2 - x1;
    const dy = y2 - y1;
    const length = Math.hypot(dx, dy) || 1;
    const nx = -dy / length;
    const ny = dx / length;
    const sx1 = x1 + nx * offset;
    const sy1 = y1 + ny * offset;
    const sx2 = x2 + nx * offset;
    const sy2 = y2 + ny * offset;
    const color = isSelected ? C.amber : element.stroke || C.muted;
    return (
      <g key={element.id} {...common}>
        <line x1={x1} y1={y1} x2={sx1} y2={sy1} stroke={color} strokeWidth={2} />
        <line x1={x2} y1={y2} x2={sx2} y2={sy2} stroke={color} strokeWidth={2} />
        <line x1={sx1} y1={sy1} x2={sx2} y2={sy2} stroke={color} strokeWidth={2} />
        <text x={(sx1 + sx2) / 2 + nx * 14} y={(sy1 + sy2) / 2 + ny * 14} fill={color} fontSize="12" fontWeight="700" textAnchor="middle" dominantBaseline="middle">
          {element.label ? element.label : `L ${length.toFixed(1)}`}
        </text>
      </g>
    );
  }

  return (
    <circle
      key={element.id}
      cx={element.x}
      cy={element.y}
      r={isSelected ? 9 : 7}
      fill={element.fill || C.amber}
      stroke={isSelected ? C.text : C.surface}
      strokeWidth={2}
      {...common}
    />
  );
}
