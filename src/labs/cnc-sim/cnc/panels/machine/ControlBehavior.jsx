import { C } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";
import { MiniReadout } from "../readouts.jsx";

// How the chosen control reads a program.
export default function ControlBehavior() {
  const { controlBehavior, machDef } = useSim();

  return (
    <>
    <div className="sec">Control Behavior</div>
    <MiniReadout label="Vendor">{machDef.vendor || "Custom"}</MiniReadout>
    <MiniReadout label="Dialect">{(machDef.dialect || "fanuc").toUpperCase()}</MiniReadout>
    <MiniReadout label="Tool Call">{controlBehavior.toolSyntax}</MiniReadout>
    <MiniReadout label="Feed Mode">{controlBehavior.feedMode}</MiniReadout>
    <MiniReadout label="Default Plane">{controlBehavior.plane}</MiniReadout>
    <MiniReadout label="Abs / Inc">{controlBehavior.absMode}</MiniReadout>
    <MiniReadout label="Units">{controlBehavior.units}</MiniReadout>
    {controlBehavior.waitCodes.length > 0 && (
      <div
        style={{
          background: C.bg,
          border: `1px solid ${C.bd}`,
          borderRadius: 4,
          padding: "6px 8px",
          marginBottom: 8,
          fontSize: 9,
          color: C.txt3,
          lineHeight: 1.7,
        }}
      >
        <b style={{ color: C.txt2 }}>Channel sync codes</b>
        <br />
        <span style={{ fontFamily: "monospace" }}>
          {controlBehavior.waitCodes.join(", ")}
        </span>
      </div>
    )}
    </>
  );
}
