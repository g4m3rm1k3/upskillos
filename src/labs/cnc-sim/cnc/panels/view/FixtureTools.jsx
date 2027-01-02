import { C } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";

// Shown while a fixture is selected.
export default function FixtureTools() {
  const { facePickMode, setFacePickMode, setSelectedFixtureId, setTransformMode, transformMode } = useSim();

  return (
    <>
      <div className="ctrl-div" />
      {[
        ["translate", "↔"],
        ["rotate", "↻"],
        ["scale", "⊞"],
      ].map(([m, icon]) => (
        <button
          key={m}
          className={`vp-btn${transformMode === m ? " on" : ""}`}
          onClick={() => setTransformMode(m)}
        >
          {icon} {m[0].toUpperCase() + m.slice(1)}
        </button>
      ))}
      <button
        className={`vp-btn${facePickMode ? " on" : ""}`}
        title="Click a face on the model to align it to an axis"
        onClick={() => setFacePickMode((f) => !f)}
      >
        Face↔Z
      </button>
      <button
        className="vp-btn"
        style={{ color: C.red }}
        onClick={() => {
          setSelectedFixtureId(null);
          setFacePickMode(false);
        }}
      >
        ✕ Deselect
      </button>
    </>
  );
}
