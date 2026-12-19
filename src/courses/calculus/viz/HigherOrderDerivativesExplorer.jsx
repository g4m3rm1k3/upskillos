import { useState } from 'react';
import * as d3 from 'd3';
import M from '../../../components/math/M.jsx';
import { DRAWING } from '../../../utils/themeTokens.js';
import { WhyPanel } from '../../../components/viz/panels.jsx';

export default function HigherOrderDerivativesExplorer() {
  const [fnIdx, setFnIdx] = useState(0);
  const PRESETS = [
    { label: 's(t) = t³ − 3t', fn: t => t ** 3 - 3 * t, fn1: t => 3 * t ** 2 - 3, fn2: t => 6 * t, domain: [-2.5, 2.5], color: DRAWING.purple },
    { label: 's(t) = sin(t)', fn: t => Math.sin(t), fn1: t => Math.cos(t), fn2: t => -Math.sin(t), domain: [-Math.PI * 1.2, Math.PI * 1.2], color: DRAWING.green },
    { label: 's(t) = e^t', fn: t => Math.exp(t), fn1: t => Math.exp(t), fn2: t => Math.exp(t), domain: [-1.5, 1.5], color: DRAWING.teal },
  ];
  const fn = PRESETS[fnIdx].fn;
  const fn1 = PRESETS[fnIdx].fn1;
  const fn2 = PRESETS[fnIdx].fn2;
  const domain = PRESETS[fnIdx].domain;
  const [t, setT] = useState(0);
  const [panel, setPanel] = useState('explorer');

  // D3/SVG setup
  const W = 600, H = 340, margin = { top: 28, right: 28, bottom: 48, left: 60 };
  const tMin = domain[0], tMax = domain[1];
  const tStep = (tMax - tMin) / 300;
  const tVals = d3.range(tMin, tMax + tStep, tStep);
  const yVals = tVals.map(fn);
  const y1Vals = tVals.map(fn1);
  const y2Vals = tVals.map(fn2);
  const yMin = Math.min(...yVals, ...y1Vals, ...y2Vals);
  const yMax = Math.max(...yVals, ...y1Vals, ...y2Vals);
  const yPad = (yMax - yMin) * 0.18 || 0.5;
  const ySc = d3.scaleLinear().domain([yMin - yPad, yMax + yPad]).range([H - margin.bottom, margin.top]);
  const xSc = d3.scaleLinear().domain([tMin, tMax]).range([margin.left, W - margin.right]);

  return (
    <div style={{ fontFamily: 'inherit', padding: '4px 0', maxWidth: 800, margin: '0 auto', color: DRAWING.text, background: DRAWING.bg }}>
      <style>{`@keyframes sd{from{opacity:0;transform:translateY(-5px)}to{opacity:1;transform:translateY(0)}}`}</style>
      <h2 style={{ fontSize: 28, fontWeight: 700, textAlign: 'center', marginBottom: 8, color: DRAWING.text }}>Higher-Order Derivatives Explorer</h2>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14, justifyContent: 'center' }}>
        <button onClick={() => setPanel('explorer')} style={{ padding: '6px 14px', borderRadius: 20, fontSize: 13, cursor: 'pointer', fontWeight: panel === 'explorer' ? 500 : 400, border: `0.5px solid ${panel === 'explorer' ? DRAWING.purple : DRAWING.border}`, background: panel === 'explorer' ? DRAWING.purpleSoft : 'transparent', color: panel === 'explorer' ? DRAWING.purple : DRAWING.muted, marginRight: 6 }}>Explorer</button>
        <button onClick={() => setPanel('notation')} style={{ padding: '6px 14px', borderRadius: 20, fontSize: 13, cursor: 'pointer', fontWeight: panel === 'notation' ? 500 : 400, border: `0.5px solid ${panel === 'notation' ? DRAWING.teal : DRAWING.border}`, background: panel === 'notation' ? DRAWING.tealSoft : 'transparent', color: panel === 'notation' ? DRAWING.teal : DRAWING.muted, marginRight: 6 }}>Notation</button>
        <button onClick={() => setPanel('concavity')} style={{ padding: '6px 14px', borderRadius: 20, fontSize: 13, cursor: 'pointer', fontWeight: panel === 'concavity' ? 500 : 400, border: `0.5px solid ${panel === 'concavity' ? DRAWING.green : DRAWING.border}`, background: panel === 'concavity' ? DRAWING.greenSoft : 'transparent', color: panel === 'concavity' ? DRAWING.green : DRAWING.muted, marginRight: 6 }}>Concavity</button>
        <button onClick={() => setPanel('examples')} style={{ padding: '6px 14px', borderRadius: 20, fontSize: 13, cursor: 'pointer', fontWeight: panel === 'examples' ? 500 : 400, border: `0.5px solid ${panel === 'examples' ? DRAWING.blue : DRAWING.border}`, background: panel === 'examples' ? DRAWING.blueSoft : 'transparent', color: panel === 'examples' ? DRAWING.blue : DRAWING.muted }}>Examples</button>
      </div>
      <div style={{ display: 'flex', gap: 6, marginBottom: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
        {PRESETS.map((pr, i) => (
          <button key={i} onClick={() => { setFnIdx(i); setT(0); }} style={{ padding: '4px 12px', borderRadius: 14, fontSize: 12, cursor: 'pointer', fontWeight: i === fnIdx ? 600 : 400, border: `0.5px solid ${i === fnIdx ? pr.color : DRAWING.border}`, background: i === fnIdx ? DRAWING.purpleSoft : 'transparent', color: i === fnIdx ? pr.color : DRAWING.muted }}>{pr.label}</button>
        ))}
      </div>
      {panel === 'explorer' && (
        <div style={{ animation: 'sd .2s ease-out' }}>
          <div style={{ marginBottom: 10, textAlign: 'center', color: DRAWING.muted, fontSize: 16 }}>
            Explore how position, velocity, and acceleration relate. Move t to see all three curves update in sync.
          </div>
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="viz-clip" style={{ maxWidth: W, background: DRAWING.surface, borderRadius: 8, border: `1px solid ${DRAWING.border}` }}>
            {/* Position curve */}
            <polyline fill="none" stroke={DRAWING.purple} strokeWidth={2.5} points={tVals.map((x, i) => `${xSc(x)},${ySc(yVals[i])}`).join(' ')} />
            {/* Velocity curve */}
            <polyline fill="none" stroke={DRAWING.green} strokeWidth={2.2} strokeDasharray="5,3" points={tVals.map((x, i) => `${xSc(x)},${ySc(y1Vals[i])}`).join(' ')} />
            {/* Acceleration curve */}
            <polyline fill="none" stroke={DRAWING.teal} strokeWidth={2.2} strokeDasharray="2,2" points={tVals.map((x, i) => `${xSc(x)},${ySc(y2Vals[i])}`).join(' ')} />
            {/* Moving point on position */}
            <circle cx={xSc(t)} cy={ySc(fn(t))} r={7} fill={DRAWING.purple} stroke={DRAWING.bg} strokeWidth={1.5} />
            {/* Tangent at t (velocity) */}
            {(() => {
              const slope = fn1(t);
              const x0 = t - 0.7, x1 = t + 0.7;
              const y0 = fn(t) + slope * (x0 - t);
              const y1 = fn(t) + slope * (x1 - t);
              return <line x1={xSc(x0)} y1={ySc(y0)} x2={xSc(x1)} y2={ySc(y1)} stroke={DRAWING.green} strokeWidth={2.5} />;
            })()}
            {/* Acceleration marker */}
            <circle cx={xSc(t)} cy={ySc(fn1(t))} r={6} fill={DRAWING.green} stroke={DRAWING.bg} strokeWidth={1.2} />
            <circle cx={xSc(t)} cy={ySc(fn2(t))} r={6} fill={DRAWING.teal} stroke={DRAWING.bg} strokeWidth={1.2} />
            {/* Labels */}
            <text x={xSc(t)} y={ySc(fn(t)) - 16} textAnchor="middle" fontSize={12} fill={DRAWING.purple}>s(t)</text>
            <text x={xSc(t)} y={ySc(fn1(t)) - 12} textAnchor="middle" fontSize={12} fill={DRAWING.green}>v(t)</text>
            <text x={xSc(t)} y={ySc(fn2(t)) - 12} textAnchor="middle" fontSize={12} fill={DRAWING.teal}>a(t)</text>
          </svg>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 16, alignItems: 'center' }}>
            <label style={{ fontWeight: 500 }}>t:
              <input type="range" min={tMin} max={tMax} step={(tMax - tMin) / 200} value={t} onChange={e => setT(Number(e.target.value))} style={{ margin: '0 12px', width: 260, verticalAlign: 'middle' }} />
              <span style={{ marginLeft: 8 }}>{t.toFixed(3)}</span>
            </label>
          </div>
        </div>
      )}
      {panel === 'notation' && (
        <div style={{ animation: 'sd .2s ease-out', background: DRAWING.tealSoft, borderLeft: `3px solid ${DRAWING.teal}`, borderRadius: 8, padding: 22, marginBottom: 18 }}>
          <div style={{ fontSize: 17, fontWeight: 600, color: DRAWING.teal, marginBottom: 8 }}>Higher-Order Derivative Notation</div>
          <div style={{ fontSize: 15, color: DRAWING.text, marginBottom: 10 }}>
            <M t={'f\' = \\frac{df}{dx}'} /> &nbsp; <M t={'f\'\' = \\frac{d^2f}{dx^2}'} /> &nbsp; <M t={'f\'\'\' = \\frac{d^3f}{dx^3}'} /> &nbsp; <M t={'f^{(n)} = \\frac{d^nf}{dx^n}'} />
          </div>
          <WhyPanel why={{
            tag: 'Why d²f/dx²?',
            explanation: 'It means apply d/dx twice. The numerator counts applications; the denominator tracks units. (d/dx)²f = d²f/dx².'
          }} />
        </div>
      )}
      {panel === 'concavity' && (
        <div style={{ animation: 'sd .2s ease-out', background: DRAWING.greenSoft, borderLeft: `3px solid ${DRAWING.green}`, borderRadius: 8, padding: 22, marginBottom: 18 }}>
          <div style={{ fontSize: 17, fontWeight: 600, color: DRAWING.green, marginBottom: 8 }}>Second Derivative and Concavity</div>
          <div style={{ fontSize: 15, color: DRAWING.text, marginBottom: 10 }}>
            <M t={'f\'\'(x) > 0 \\implies f \\text{ is concave up}'} /> &nbsp; <M t={'f\'\'(x) < 0 \\implies f \\text{ is concave down}'} />
          </div>
          <WhyPanel why={{
            tag: 'Why does f\'\' > 0 mean concave up?',
            explanation: 'Concave up means the slope is increasing. f\'\' = (f\')\' measures how quickly f\' changes. If f\'\' > 0, then f\' is increasing → the function is concave up.'
          }} />
        </div>
      )}
      {panel === 'examples' && (
        <div style={{ animation: 'sd .2s ease-out', background: DRAWING.blueSoft, borderLeft: `3px solid ${DRAWING.blue}`, borderRadius: 8, padding: 22, marginBottom: 18 }}>
          <div style={{ fontSize: 17, fontWeight: 600, color: DRAWING.blue, marginBottom: 8 }}>Examples</div>
          <div style={{ fontSize: 15, color: DRAWING.text, marginBottom: 10 }}>
            <b>Polynomial:</b> <M t={'f(x) = x^4 - 3x^3 + 2x - 7'} />
            <br />
            <M t={'f\'(x) = 4x^3 - 9x^2 + 2'} />
            <br />
            <M t={'f\'\'(x) = 12x^2 - 18x'} />
            <br />
            <M t={'f\'\'\'(x) = 24x - 18'} />
            <br />
            <M t={'f^{(4)}(x) = 24'} />
            <br />
            <M t={'f^{(5)}(x) = 0'} />
          </div>
          <div style={{ fontSize: 15, color: DRAWING.text, marginBottom: 10 }}>
            <b>Trig:</b> <M t={'f(x) = \\sin(x)'} />
            <br />
            <M t={'f\'(x) = \\cos(x)'} />
            <br />
            <M t={'f\'\'(x) = -\\sin(x)'} />
            <br />
            <M t={'f\'\'\'(x) = -\\cos(x)'} />
            <br />
            <M t={'f^{(4)}(x) = \\sin(x)'} />
          </div>
        </div>
      )}
      <div style={{ background: DRAWING.orangeSoft, borderLeft: `3px solid ${DRAWING.orange}`, borderRadius: 8, padding: 18, marginTop: 24, color: DRAWING.text }}>
        <b style={{ color: DRAWING.orange }}>Summary:</b> Higher-order derivatives describe how motion, slope, and curvature change. The second derivative is acceleration and concavity; the third is jerk. Each level adds a new layer of understanding.
      </div>
    </div>
  );
}
