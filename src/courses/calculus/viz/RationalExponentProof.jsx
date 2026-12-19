import { useState } from 'react'
import { AhaBox, Callout, CodeBox, Columns, NumberedSteps, PagedViz, Para, Stat, Tag } from '../../../components/viz/PagedViz.jsx'

// ── colour tokens ────────────────────────────────────────────────────────────

function FlowBoxes({ boxes, C }) {
  return <div style={{ display:'flex', alignItems:'center', gap:6, flexWrap:'wrap', marginBottom:10 }}>
    {boxes.map((b, i) => (
      <div key={i} style={{ display:'flex', alignItems:'center', gap:6 }}>
        <div style={{ padding:'7px 12px', borderRadius:8, fontSize:12, fontFamily:'monospace',
          border:`0.5px solid ${b.color==='amber' ? C.amberBd : b.color==='green' ? C.greenBd : C.blueBd}`,
          background:b.color==='amber' ? C.amberBg : b.color==='green' ? C.greenBg : C.blueBg,
          color:b.color==='amber' ? C.amber : b.color==='green' ? C.green : C.blue }}>
          {b.label}
        </div>
        {i < boxes.length-1 && <span style={{ color:C.hint, fontSize:16 }}>×</span>}
      </div>
    ))}
  </div>
}

// ── Part 1 example cards ─────────────────────────────────────────────────────
const PART1_CASES = [
  { n:2, result:'(1/2)·x^(−1/2)', exp:'(2−1)/2 = 1/2', denom:'2·x^(1/2)' },
  { n:3, result:'(1/3)·x^(−2/3)', exp:'(3−1)/3 = 2/3', denom:'3·x^(2/3)' },
  { n:4, result:'(1/4)·x^(−3/4)', exp:'(4−1)/4 = 3/4', denom:'4·x^(3/4)' },
]

// ── PAGES ────────────────────────────────────────────────────────────────────
function Page0({ C }) {
  return <>
    <Tag label="The goal" color="blue" />
    <h3 style={{ fontSize:16, fontWeight:500, color:C.text, marginBottom:8 }}>What are we proving?</h3>
    <Para>We want to differentiate x^(m/n) — numbers like x^(2/3) or x^(3/4). The integer power rule says d/dx[xᵏ] = k·xᵏ⁻¹. The claim is that the exact same formula works for fractions too.</Para>
    <AhaBox title="The result we're building toward">
      {'d/dx[x^(m/n)] = (m/n) · x^(m/n − 1)'}
    </AhaBox>
    <Para>But we can't just assume the power rule works for fractions — we have to prove it from things we already know. The proof uses two tools you've already seen:</Para>
    <Columns>
      <Callout color="blue" title="Part 1: the setup">Differentiate x^(1/n) with the inverse function formula, because x^(1/n) is the inverse of xⁿ.</Callout>
      <Callout color="amber" title="Part 2: the extension">Extend to x^(m/n): rewrite it as (x^(1/n))^m and use the chain rule.</Callout>
    </Columns>
    <Callout color="blue">Why do we need the inverse function approach? Because we don't yet have a rule for fractional exponents — we have to build one from the integer power rule plus the inverse derivative formula.</Callout>
  </>
}

function Page1({ C }) {
  return <>
    <Tag label="Part 1 — step 1" color="blue" />
    <h3 style={{ fontSize:16, fontWeight:500, color:C.text, marginBottom:8 }}>g(x) = x^(1/n) is the inverse of f(x) = xⁿ</h3>
    <Para>To use the inverse derivative formula, we first identify which function x^(1/n) is the inverse of. Answer: it's the inverse of xⁿ.</Para>
    <CodeBox>
      {'f(x) = xⁿ  (restrict to x ≥ 0 so it is one-to-one)\ng(x) = x^(1/n) = f⁻¹(x)\n\nCheck: f(g(x)) = (x^(1/n))ⁿ = x^(n/n) = x  ✓'}
    </CodeBox>
    <Para>Now recall the inverse derivative formula: g′(x) = 1 / f′(g(x)). We need f′(x) first, then we evaluate it at g(x) = x^(1/n).</Para>
    <FlowBoxes boxes={[
      { label:'f(x) = xⁿ', color:'blue' },
      { label:"f′(x) = nxⁿ⁻¹", color:'amber' },
    ]} C={C} />
    <Para>Now evaluate f′ at g(x) = x^(1/n) — this is the f′(g(x)) part of the formula:</Para>
    <NumberedSteps steps={[
      { eq:"f′(x) = nxⁿ⁻¹", why:'Differentiate f using the integer power rule — which we already know works for whole numbers.' },
      { eq:"f′( g(x) ) = f′( x^(1/n) ) = n · (x^(1/n))^(n−1)", why:"Substitute g(x) = x^(1/n) into f′. We're asking: how steep is f at the point x^(1/n)?" },
      { eq:"= n · x^((n−1)/n)", why:"Use the exponent rule (xᵃ)ᵇ = x^(ab): multiply (1/n)(n−1) = (n−1)/n." },
    ]} />
    <Callout color="amber">The key move: substitute g(x) = x^(1/n) into f′. We're asking "what is the derivative of xⁿ, evaluated at the point x^(1/n)?" — not at x itself.</Callout>
  </>
}

function Page2({ C }) {
  const [ni, setNi] = useState(0)
  const c = PART1_CASES[ni]
  return <>
    <Tag label="Part 1 — step 2" color="blue" />
    <h3 style={{ fontSize:16, fontWeight:500, color:C.text, marginBottom:8 }}>Simplify to get d/dx[x^(1/n)]</h3>
    <Para>Plug f′(g(x)) into the inverse formula and simplify the exponent.</Para>
    <NumberedSteps steps={[
      { eq:"g′(x) = 1 / f′(g(x))", why:'The inverse derivative formula.' },
      { eq:"= 1 / ( n · x^((n−1)/n) )", why:'Substitute what we found for f′(g(x)) on the previous page.' },
      { eq:"= (1/n) · x^(−(n−1)/n)", why:'Split the fraction: 1/(n · xᵃ) = (1/n) · x^(−a).' },
      { eq:"= (1/n) · x^((1/n) − 1)", why:'Simplify the exponent: −(n−1)/n = (1−n)/n = 1/n − n/n = 1/n − 1. This matches the power rule pattern.' },
    ]} />
    <AhaBox title="Result of Part 1">{'d/dx[ x^(1/n) ] = (1/n) · x^((1/n)−1)'}</AhaBox>
    <Para>The exponent simplification is the step that trips people up. Here it is slowly: −(n−1)/n means flip the sign of (n−1)/n. That gives (1−n)/n. Then split: 1/n − n/n = 1/n − 1.</Para>
    <Para>Pick a value of n to see this spelled out:</Para>
    <div style={{ display:'flex', gap:6, marginBottom:10 }}>
      {PART1_CASES.map((c, i) => (
        <button key={i} onClick={() => setNi(i)}
          style={{ fontSize:12, padding:'5px 12px', borderRadius:8, cursor:'pointer',
            border:`0.5px solid ${ni===i ? C.blueBd : C.border}`,
            background:ni===i ? C.blueBg : 'transparent',
            color:ni===i ? C.blue : C.muted, fontWeight:ni===i?500:400 }}>
          n = {c.n}
        </button>
      ))}
    </div>
    <NumberedSteps steps={[
      { eq:`f(x) = x^${c.n},  f′(x) = ${c.n}x^(${c.n}−1)`, why:'Integer power rule.' },
      { eq:`f′(g(x)) = ${c.n}·x^(${c.n-1})/${c.n} = ${c.n}·x^(${c.exp.split('=')[0].trim()})`, why:'Evaluate at g(x) = x^(1/'+c.n+').' },
      { eq:`g′(x) = 1/(${c.denom}) = ${c.result}`, why:'Apply the formula and simplify.' },
    ]} />
  </>
}

function Page3({ C }) {
  return <>
    <Tag label="Part 2 — chain rule" color="amber" />
    <h3 style={{ fontSize:16, fontWeight:500, color:C.text, marginBottom:8 }}>Extending to x^(m/n) using the chain rule</h3>
    <Para>Now the general case. The trick is to rewrite x^(m/n) as a composition — something inside something — so we can use the chain rule.</Para>
    <CodeBox>{'x^(m/n) = (x^(1/n))^m\n\nThis is: outer function uᵐ applied to inner function u = x^(1/n)'}</CodeBox>
    <Para>Chain rule says: derivative of a composition = (derivative of outer) × (derivative of inner).</Para>
    <FlowBoxes boxes={[
      { label:'outer: uᵐ → m·uᵐ⁻¹', color:'amber' },
      { label:'inner: x^(1/n) → (1/n)·x^((1/n)−1)', color:'blue' },
    ]} C={C} />
    <NumberedSteps steps={[
      { eq:"d/dx[(x^(1/n))^m] = m·(x^(1/n))^(m−1) · (1/n)·x^((1/n)−1)", why:'Chain rule: derivative of outer × derivative of inner. We substitute our Part 1 result for the inner derivative.' },
      { eq:"= (m/n) · x^((1/n)(m−1)) · x^((1/n)−1)", why:"Group the constants (m/n) and rewrite the first exponent: (1/n)·(m−1) = (m−1)/n." },
      { eq:"= (m/n) · x^((m−1)/n + (1/n)−1)", why:"Combine x^a · x^b = x^(a+b). The two exponents add together." },
      { eq:"exponent = (m−1)/n + 1/n − 1 = m/n − 1", why:"Add the fractions: (m−1)/n + 1/n = m/n. Then subtract 1. Clean." },
      { eq:"d/dx[x^(m/n)] = (m/n) · x^(m/n − 1)", why:"Final result. Same form as the power rule — bring the exponent down, subtract 1." },
    ]} />
    <Callout color="amber">The exponent combination is just adding fractions: (m−1)/n + 1/n = m/n. Then the −1 from the inner derivative stays as −1. Result: m/n − 1 — exactly what the power rule would predict.</Callout>
  </>
}

function Page4({ C }) {
  const [m, setM] = useState(2)
  const [n, setN] = useState(3)
  const [xRaw, setXRaw] = useState(100)
  const x = xRaw / 100
  const exp = m / n
  const formulaVal = exp * Math.pow(x, exp - 1)
  const dx = 0.0001
  const numericVal = (Math.pow(x + dx, exp) - Math.pow(x, exp)) / dx
  const match = Math.abs(formulaVal - numericVal) < 0.002

  return <>
    <Tag label="The result" color="green" />
    <h3 style={{ fontSize:16, fontWeight:500, color:C.text, marginBottom:8 }}>The rational power rule — live verification</h3>
    <AhaBox title="The rational power rule">{'d/dx[x^(m/n)] = (m/n) · x^(m/n − 1)'}</AhaBox>
    <Para>Try any m and n — the formula updates live and is verified numerically using the limit definition.</Para>
    <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:8 }}>
      <span style={{ fontSize:12, color:C.muted, minWidth:16 }}>m</span>
      <input type="range" min={1} max={7} step={1} value={m}
        onChange={e => setM(+e.target.value)} style={{ flex:1 }} />
      <span style={{ fontFamily:'monospace', fontSize:13, color:C.text, minWidth:24 }}>{m}</span>
    </div>
    <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:8 }}>
      <span style={{ fontSize:12, color:C.muted, minWidth:16 }}>n</span>
      <input type="range" min={2} max={7} step={1} value={n}
        onChange={e => setN(+e.target.value)} style={{ flex:1 }} />
      <span style={{ fontFamily:'monospace', fontSize:13, color:C.text, minWidth:24 }}>{n}</span>
    </div>
    <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:12 }}>
      <span style={{ fontSize:12, color:C.muted, minWidth:16 }}>x</span>
      <input type="range" min={10} max={300} step={1} value={xRaw}
        onChange={e => setXRaw(+e.target.value)} style={{ flex:1 }} />
      <span style={{ fontFamily:'monospace', fontSize:13, color:C.text, minWidth:40 }}>{x.toFixed(2)}</span>
    </div>
    <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginBottom:10 }}>
      <Stat label={`Formula: (${m}/${n})·x^(${m}/${n}−1)`} value={`at x=${x.toFixed(2)}:\n${formulaVal.toFixed(5)}`} color="blue" />
      <div style={{ background:C.surface2, borderRadius:8, padding:'10px 12px',
        border:`0.5px solid ${match ? C.greenBd : C.border}` }}>
        <div style={{ fontSize:11, color:C.hint, marginBottom:3 }}>Numeric check (limit definition)</div>
        <div style={{ fontFamily:'monospace', fontSize:13, color:match ? C.green : C.text }}>
          {numericVal.toFixed(5)} {match ? '✓ matches' : ''}
        </div>
      </div>
    </div>
    <Callout color="green">Notice that m/n − 1 is just the original exponent minus 1, regardless of whether m/n is a whole number. The power rule d/dx[xᵏ] = k·xᵏ⁻¹ works for all rational k.</Callout>
    <Callout color="purple">The numeric check uses [f(x+Δx)−f(x)]/Δx with Δx = 0.0001 — the limit definition of the derivative. It's not circular: it independently verifies the formula is correct at any specific point you choose.</Callout>
  </>
}

const PAGES = [Page0, Page1, Page2, Page3, Page4]
// ── main component ───────────────────────────────────────────────────────────
export default function RationalExponentProof({ params }) {
  return <PagedViz pages={PAGES} step={params?.currentStep} />
}
