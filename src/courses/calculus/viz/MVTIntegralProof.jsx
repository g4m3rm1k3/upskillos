import { useState } from 'react';
import M from '../../../components/math/M.jsx';
import { DRAWING } from '../../../utils/themeTokens.js';
import { WhyPanel } from '../../../components/viz/panels.jsx';

export default function MVTIntegralProof() {
  const [step, setStep] = useState(0);
  const steps = [
    {
      label: 'Extreme Value Theorem',
      text: 'f attains its maximum (M) and minimum (m) on [a, b] by the Extreme Value Theorem.',
      math: 'm \\leq f(x) \\leq M\\text{ for all }x \\in [a, b]'
    },
    {
      label: 'Integrate Inequality',
      text: 'Integrate both sides over [a, b]:',
      math: 'm(b-a) \\leq \\int_a^b f(x)dx \\leq M(b-a)'
    },
    {
      label: 'Divide by (b-a)',
      text: 'Divide by (b-a) (assuming b > a):',
      math: 'm \\leq \\frac{1}{b-a}\\int_a^b f(x)dx \\leq M'
    },
    {
      label: 'Intermediate Value Theorem',
      text: 'By the Intermediate Value Theorem, since f is continuous, there is some c in [a, b] where f(c) equals the average value.',
      math: '\\exists c \\in [a, b] \\text{ such that } f(c) = \\frac{1}{b-a}\\int_a^b f(x)dx'
    },
    {
      label: 'Conclusion',
      text: 'So, the area under f(x) equals the area of a rectangle at f(c):',
      math: '\\int_a^b f(x)dx = f(c)(b-a)'
    }
  ];

  return (
    <div style={{ fontFamily: 'inherit', padding: '4px 0', maxWidth: 800, margin: '0 auto', color: DRAWING.text, background: DRAWING.bg }}>
      <style>{`@keyframes sd{from{opacity:0;transform:translateY(-5px)}to{opacity:1;transform:translateY(0)}}`}</style>
      <h2 style={{ fontSize: 28, fontWeight: 700, textAlign: 'center', marginBottom: 8, color: DRAWING.text }}>Proof: Mean Value Theorem for Integrals</h2>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginBottom: 18 }}>
        {steps.map((s, i) => (
          <button key={i} onClick={() => setStep(i)} style={{ padding: '6px 14px', borderRadius: 20, fontSize: 13, cursor: 'pointer', fontWeight: step === i ? 600 : 400, border: `0.5px solid ${step === i ? DRAWING.purple : DRAWING.border}`, background: step === i ? DRAWING.purpleSoft : 'transparent', color: step === i ? DRAWING.purple : DRAWING.muted }}>{s.label}</button>
        ))}
      </div>
      <div style={{ background: DRAWING.purpleSoft, borderLeft: `3px solid ${DRAWING.purple}`, borderRadius: 8, padding: 22, marginBottom: 18, animation: 'sd .2s ease-out' }}>
        <div style={{ fontSize: 17, fontWeight: 600, color: DRAWING.purple, marginBottom: 8 }}>{steps[step].label}</div>
        <div style={{ fontSize: 15, color: DRAWING.text, marginBottom: 10 }}>{steps[step].text}</div>
        <div style={{ background: DRAWING.surface, border: `0.5px solid ${DRAWING.border}`, borderRadius: 6, padding: '12px 16px', textAlign: 'center', overflowX: 'auto', marginBottom: 6 }}>
          <M t={steps[step].math} display />
        </div>
        {step === 3 && (
          <WhyPanel why={{
            tag: 'Why does the IVT apply?',
            explanation: 'The Intermediate Value Theorem applies to any continuous function on a closed interval. Since f is continuous, and the average value is between m and M, there must be some c with f(c) = average value.'
          }} />
        )}
      </div>
      <div style={{ background: DRAWING.orangeSoft, borderLeft: `3px solid ${DRAWING.orange}`, borderRadius: 8, padding: 18, marginTop: 12, color: DRAWING.text }}>
        <b style={{ color: DRAWING.orange }}>Summary:</b> The proof uses the Extreme Value Theorem and the Intermediate Value Theorem to show that the area under f(x) on [a, b] is exactly the same as the area of a rectangle at the average value of f.
      </div>
    </div>
  );
}
