import { useState, useMemo } from 'react';
import * as d3 from 'd3';
import M from '../../../components/math/M.jsx';
import { DRAWING } from '../../../utils/themeTokens.js';

export default function GeometricIntuitionMVT() {
  const [fnIdx, setFnIdx] = useState(0);
  const PRESETS = [
    { label: 'f(x) = x^2', fn: x => x * x, domain: [0, 3], fnTex: 'x^2' },
    { label: 'f(x) = sin(x)', fn: x => Math.sin(x), domain: [0, Math.PI], fnTex: '\\sin(x)' },
    { label: 'f(x) = 2x + 1', fn: x => 2 * x + 1, domain: [0, 4], fnTex: '2x + 1' },
  ];
  const fn = PRESETS[fnIdx].fn;
  const domain = PRESETS[fnIdx].domain;
  const [a, setA] = useState(domain[0]);
  const [b, setB] = useState(domain[1]);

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
  function findC() {
    if (b <= a) return a;
    const step = (b - a) / 500;
    let minDiff = Infinity, bestC = a;
    for (let x = a; x <= b; x += step) {
      const diff = Math.abs(fn(x) - avgValue);
      if (diff < minDiff) { minDiff = diff; bestC = x; }
    }
    return bestC;
  }
  const c = useMemo(() => findC(), [a, b, fn, avgValue]);

  // D3/SVG setup
  const W = 600, H = 340, margin = { top: 28, right: 28, bottom: 48, left: 60 };
  const xSc = d3.scaleLinear().domain([domain[0], domain[1]]).range([margin.left, W - margin.right]);
  const yStep = (domain[1] - domain[0]) / 200;
  const yVals = d3.range(domain[0], domain[1] + yStep, yStep).map(fn);
  const yMin = Math.min(...yVals, 0, avgValue);
  const yMax = Math.max(...yVals, 0, avgValue);
  const yPad = (yMax - yMin) * 0.18 || 0.5;
  const ySc = d3.scaleLinear().domain([yMin - yPad, yMax + yPad]).range([H - margin.bottom, margin.top]);
  const areaPts = [];
  for (let i = 0; i <= 600; i++) {
    const x = a + (b - a) * (i / 600);
    areaPts.push([x, fn(x)]);
  }
  const curveStep = (domain[1] - domain[0]) / 300;
  const curvePts = d3.range(domain[0], domain[1] + curveStep, curveStep).map((x) => ({ x, y: fn(x) }));
  const polygonPoints = [
    [xSc(a), ySc(0)],
    ...areaPts.map(([x, y]) => [xSc(x), ySc(y)]),
    [xSc(b), ySc(0)]
  ].map(([x, y]) => `${x},${y}`).join(' ');

  return (
    <div style={{ fontFamily: 'inherit', padding: '4px 0', maxWidth: 800, margin: '0 auto', color: DRAWING.text, background: DRAWING.bg }}>
      <h2 style={{ fontSize: 26, fontWeight: 700, textAlign: 'center', marginBottom: 8, color: DRAWING.text }}>Geometric Intuition: Mean Value Theorem for Integrals</h2>
      <div style={{ textAlign: 'center', color: DRAWING.muted, fontSize: 16, marginBottom: 12 }}>
        The area under <M t={'f'} /> on <M t={'[a, b]'} /> is equal to the area of a rectangle with height equal to the average value of <M t={'f'} />.
      </div>
      <div style={{ display: 'flex', gap: 6, marginBottom: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
        {PRESETS.map((pr, i) => (
          <button key={i} onClick={() => { setFnIdx(i); setA(pr.domain[0]); setB(pr.domain[1]); }} style={{ padding: '4px 12px', borderRadius: 14, fontSize: 12, cursor: 'pointer', fontWeight: i === fnIdx ? 600 : 400, border: `0.5px solid ${i === fnIdx ? DRAWING.purple : DRAWING.border}`, background: i === fnIdx ? DRAWING.purpleSoft : 'transparent', color: i === fnIdx ? DRAWING.purple : DRAWING.muted }}>{pr.label}</button>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="viz-clip" style={{ maxWidth: W, background: DRAWING.surface, borderRadius: 8, border: `1px solid ${DRAWING.border}` }}>
        {/* Area under f(x) */}
        <polygon points={polygonPoints} fill={DRAWING.blue} opacity={0.22} />
        {/* Rectangle for mean value */}
        {(() => {
          const rectY = Math.min(ySc(0), ySc(avgValue));
          const rectHeight = Math.abs(ySc(0) - ySc(avgValue));
          return (
            <rect
              x={xSc(a)}
              y={rectY}
              width={xSc(b) - xSc(a)}
              height={rectHeight}
              fill={DRAWING.orange} opacity={0.18}
              stroke={DRAWING.orange} strokeWidth={1.2}
            />
          );
        })()}
        {/* Curve */}
        <polyline
          fill="none"
          stroke={DRAWING.purple}
          strokeWidth={2.5}
          points={curvePts.map(({ x, y }) => `${xSc(x)},${ySc(y)}`).join(' ')}
        />
        {/* c marker */}
        <line
          x1={xSc(c)} x2={xSc(c)}
          y1={ySc(0)} y2={ySc(fn(c))}
          stroke={DRAWING.green} strokeWidth={2.2} strokeDasharray="5,3"
        />
        <circle
          cx={xSc(c)} cy={ySc(fn(c))} r={7}
          fill={DRAWING.green} stroke={DRAWING.bg} strokeWidth={1.5}
        />
        <text x={xSc(c)} y={ySc(fn(c)) - 12} textAnchor="middle" fontSize={12} fill={DRAWING.green}>c</text>
        <text x={W - margin.right - 4} y={margin.top + 2} textAnchor="end" fontSize={13} fill={DRAWING.purple} fontWeight="bold">{PRESETS[fnIdx].fnTex}</text>
        <text x={xSc(a)} y={ySc(0) + 18} textAnchor="middle" fontSize={12} fill={DRAWING.orange} fontWeight="bold">a</text>
        <text x={xSc(b)} y={ySc(0) + 18} textAnchor="middle" fontSize={12} fill={DRAWING.orange} fontWeight="bold">b</text>
        <text x={(xSc(a) + xSc(b)) / 2} y={ySc(avgValue) - 8} textAnchor="middle" fontSize={13} fill={DRAWING.orange}>Area = f(c)·(b-a)</text>
        <text x={(xSc(a) + xSc(b)) / 2} y={H - 12} textAnchor="middle" fontSize={12} fill={DRAWING.muted}>
          {`∫ₐᵇ f(x) dx ≈ ${integral.toFixed(4)}   |   f(c) ≈ ${fn(c).toFixed(4)}   |   c ≈ ${c.toFixed(3)}`}
        </text>
      </svg>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 16, alignItems: 'center' }}>
        <label style={{ fontWeight: 500 }}>a (left endpoint):
          <input type="range" min={domain[0]} max={b - 0.05 * (domain[1] - domain[0])} step={(domain[1] - domain[0]) / 200} value={a} onChange={e => setA(Number(e.target.value))} style={{ margin: '0 12px', width: 180, verticalAlign: 'middle' }} />
          <span style={{ marginLeft: 8 }}>{a.toFixed(3)}</span>
        </label>
        <label style={{ fontWeight: 500 }}>b (right endpoint):
          <input type="range" min={a + 0.05 * (domain[1] - domain[0])} max={domain[1]} step={(domain[1] - domain[0]) / 200} value={b} onChange={e => setB(Number(e.target.value))} style={{ margin: '0 12px', width: 180, verticalAlign: 'middle' }} />
          <span style={{ marginLeft: 8 }}>{b.toFixed(3)}</span>
        </label>
      </div>
      <div style={{ background: DRAWING.greenSoft, borderLeft: `3px solid ${DRAWING.green}`, borderRadius: 8, padding: 18, marginTop: 24, color: DRAWING.text, marginBottom: 16 }}>
        <b style={{ color: DRAWING.green }}>Geometric meaning:</b> The theorem guarantees that the area under the curve is exactly equal to the area of a rectangle with height equal to the average value of the function. No matter how the function wiggles, there is always some c where f(c) equals this average height.
      </div>
    </div>
  );
}
