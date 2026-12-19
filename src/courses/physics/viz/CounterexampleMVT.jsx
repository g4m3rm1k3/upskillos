import { useState, useMemo } from 'react';
import * as d3 from 'd3';
import { DRAWING } from '../../../utils/themeTokens.js';

export default function CounterexampleMVT() {
  // Discontinuous function: step function
  const [a, setA] = useState(0);
  const [b, setB] = useState(2);
  const fn = x => (x < 1 ? 1 : 3); // Discontinuous at x=1
  const domain = [0, 2];

  function numericalIntegral(fn, a, b, steps = 400) {
    if (b <= a) return 0;
    const dx = (b - a) / steps;
    let sum = 0;
    for (let i = 0; i < steps; i++) {
      const x0 = a + i * dx;
      const x1 = x0 + dx;
      sum += (fn(x0) + fn(x1)) * 0.5 * dx;
    }
    return sum;
  }
  const integral = numericalIntegral(fn, a, b);
  const avgValue = (b > a) ? integral / (b - a) : 0;
  // Try to find c where f(c) = avgValue
  function findC() {
    if (b <= a) return a;
    const step = (b - a) / 500;
    for (let x = a; x <= b; x += step) {
      if (Math.abs(fn(x) - avgValue) < 1e-2) return x;
    }
    return null;
  }
  const c = useMemo(() => findC(), [a, b, avgValue]);

  // D3/SVG setup
  const W = 600, H = 340, margin = { top: 28, right: 28, bottom: 48, left: 60 };
  const xSc = d3.scaleLinear().domain([domain[0], domain[1]]).range([margin.left, W - margin.right]);
  const ySc = d3.scaleLinear().domain([0, 4]).range([H - margin.bottom, margin.top]);
  // Step function points
  const stepPts = [
    { x: a, y: fn(a) },
    { x: 1 - 1e-6, y: 1 },
    { x: 1, y: 3 },
    { x: b, y: fn(b) },
  ];
  // Area polygon
  const areaPts = [
    [xSc(a), ySc(0)],
    [xSc(a), ySc(fn(a))],
    [xSc(1), ySc(1)],
    [xSc(1), ySc(3)],
    [xSc(b), ySc(fn(b))],
    [xSc(b), ySc(0)],
  ];
  const polygonPoints = areaPts.map(([x, y]) => `${x},${y}`).join(' ');

  return (
    <div style={{ fontFamily: 'inherit', padding: '4px 0', maxWidth: 800, margin: '0 auto', color: DRAWING.text, background: DRAWING.bg }}>
      <h2 style={{ fontSize: 26, fontWeight: 700, textAlign: 'center', marginBottom: 8, color: DRAWING.text }}>Counterexample: Failure Without Continuity</h2>
      <div style={{ textAlign: 'center', color: DRAWING.muted, fontSize: 16, marginBottom: 12 }}>
        The Mean Value Theorem for Integrals requires <b>continuity</b>. Here, a step function is not continuous, and there may be no c where f(c) equals the average value.
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="viz-clip" style={{ maxWidth: W, background: DRAWING.surface, borderRadius: 8, border: `1px solid ${DRAWING.border}` }}>
        {/* Area under f(x) */}
        <polygon points={polygonPoints} fill={DRAWING.red} opacity={0.18} />
        {/* Step function */}
        <polyline
          fill="none"
          stroke={DRAWING.red}
          strokeWidth={2.5}
          points={stepPts.map(({ x, y }) => `${xSc(x)},${ySc(y)}`).join(' ')}
        />
        {/* Discontinuity marker */}
        <circle cx={xSc(1)} cy={ySc(1)} r={6} fill={DRAWING.red} stroke={DRAWING.bg} strokeWidth={1.5} />
        <circle cx={xSc(1)} cy={ySc(3)} r={6} fill={DRAWING.red} stroke={DRAWING.bg} strokeWidth={1.5} />
        {/* Average value line */}
        <line
          x1={xSc(a)} x2={xSc(b)}
          y1={ySc(avgValue)} y2={ySc(avgValue)}
          stroke={DRAWING.orange} strokeWidth={2} strokeDasharray="4,3"
        />
        <text x={xSc(a) + 10} y={ySc(avgValue) - 8} fontSize={13} fill={DRAWING.orange}>Average value</text>
        {/* c marker (if exists) */}
        {c && (
          <circle cx={xSc(c)} cy={ySc(fn(c))} r={7} fill={DRAWING.green} stroke={DRAWING.bg} strokeWidth={1.5} />
        )}
        <text x={xSc(a)} y={ySc(0) + 18} textAnchor="middle" fontSize={12} fill={DRAWING.orange} fontWeight="bold">a</text>
        <text x={xSc(b)} y={ySc(0) + 18} textAnchor="middle" fontSize={12} fill={DRAWING.orange} fontWeight="bold">b</text>
        <text x={(xSc(a) + xSc(b)) / 2} y={H - 12} textAnchor="middle" fontSize={12} fill={DRAWING.muted}>
          {`∫ₐᵇ f(x) dx ≈ ${integral.toFixed(4)}   |   f(c) ≈ ${c ? fn(c).toFixed(4) : '—'}   |   c ≈ ${c ? c.toFixed(3) : '—'}`}
        </text>
      </svg>
      <div style={{ background: DRAWING.redSoft, borderLeft: `3px solid ${DRAWING.red}`, borderRadius: 8, padding: 18, marginTop: 24, color: DRAWING.text, marginBottom: 16 }}>
        <b style={{ color: DRAWING.red }}>Key point:</b> If a function is not continuous, the theorem can fail. Here, the average value is not actually attained by the function anywhere on [a, b].
      </div>
    </div>
  );
}
