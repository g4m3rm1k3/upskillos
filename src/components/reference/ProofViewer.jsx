/**
 * ProofViewer.jsx
 * Reusable step-by-step proof renderer.
 * Takes a `proof` data object (same shape as ImplicitDiffProof PROOF constant).
 * Usage: <ProofViewer proof={myProofObject} />
 *
 * ALL visual styling lives in src/styles/proof.css — edit tokens there.
 */

import { useState, useEffect, useRef } from "react";
import katex from "katex";
import { WhyPanel } from "../viz/panels.jsx";

function M({ t, display = false }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current || !t) return;
    try {
      katex.render(t, ref.current, {
        throwOnError: false,
        displayMode: display,
      });
    } catch (_) {
      if (ref.current) ref.current.textContent = t;
    }
  }, [t, display]);
  if (!t) return null;
  return <span ref={ref} style={{ display: display ? "block" : "inline" }} />;
}

// ─── Single proof step ─────────────────────────────────────────────────────────
function ProofStep({ step, idx, total }) {
  return (
    <div className="proof-step-card">
      <div className="proof-ribbon">
        <div className="proof-ribbon-number">{idx + 1}</div>
        <span className="proof-ribbon-tag">{step.tag}</span>
        <span className="proof-ribbon-counter">
          STEP {idx + 1} / {total}
        </span>
      </div>

      <div style={{ padding: "0 4px" }}>
        <p className="proof-instruction">{step.instruction}</p>

        <div className="proof-well">
          <M t={step.math} display />
        </div>

        {step.note && <p className="proof-note">{step.note}</p>}

        <div style={{ paddingBottom: 12 }}>
          <WhyPanel why={step.why} depth={0} />
        </div>
      </div>
    </div>
  );
}

// ─── Main component ────────────────────────────────────────────────────────────
export default function ProofViewer({ proof }) {
  const [step, setStep] = useState(0);
  const steps = proof?.steps ?? [];

  useEffect(() => {
    setStep(0);
  }, [proof]);

  if (!proof)
    return (
      <div
        style={{
          padding: "3rem",
          textAlign: "center",
          color: "var(--proof-meta-color)",
          fontFamily: "inherit",
        }}
      >
        No proof available yet for this formula.
      </div>
    );

  return (
    <div style={{ fontFamily: "inherit", padding: "0 8px 32px" }}>
      {/* Header */}
      <div className="proof-header">
        {proof.category && (
          <div className="proof-category">{proof.category}</div>
        )}
        <div className="proof-title">{proof.title}</div>
        {proof.subtitle && (
          <div className="proof-subtitle">{proof.subtitle}</div>
        )}
        <div className="proof-well proof-well--hero">
          <M t={proof.problem} display />
        </div>
        {proof.preamble && <p className="proof-preamble">{proof.preamble}</p>}
      </div>

      {/* Progress pips */}
      <div className="proof-progress">
        {steps.map((_, i) => (
          <div
            key={i}
            className={
              "proof-pip" +
              (i < step
                ? " proof-pip--done"
                : i === step
                  ? " proof-pip--current"
                  : "")
            }
            onClick={() => setStep(i)}
            title={`Step ${i + 1}: ${steps[i].tag}`}
          />
        ))}
      </div>

      {/* Current step */}
      <ProofStep
        key={`${proof.title}-${step}`}
        step={steps[step]}
        idx={step}
        total={steps.length}
      />

      {/* Navigation */}
      <div className="proof-nav">
        <button
          className="proof-nav-btn proof-nav-btn--prev"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
        >
          ← Previous
        </button>
        <span className="proof-nav-counter">
          {step + 1} / {steps.length}
        </span>
        <button
          className="proof-nav-btn proof-nav-btn--next"
          onClick={() => setStep((s) => Math.min(steps.length - 1, s + 1))}
          disabled={step === steps.length - 1}
        >
          Next →
        </button>
      </div>
    </div>
  );
}
