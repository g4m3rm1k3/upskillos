import { C } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";

// Buttons that insert a typical block at the cursor.
export default function CodeSnippets() {
  const { mach, replaceCurrentFileContent } = useSim();

  return (
    <div
      style={{
        padding: "4px 8px",
        borderBottom: `1px solid ${C.bd}`,
        display: "flex",
        flexWrap: "wrap",
        gap: 3,
        flexShrink: 0,
      }}
    >
      {(mach.isLathe
        ? [
            ["G00", "G00 X85. Z2."],
            ["G01", "G01 Z-80. F0.2"],
            ["G96", "G96 S200 M03"],
            ["G97", "G97 S800 M03"],
            ["G76", "G76 P010060 Q0.1 R0.05"],
            ["T+M", "T0303"],
            ["M08", "M08"],
          ]
        : [
            ["G00", "G00 X0 Y0"],
            ["G01", "G01 X0 F150"],
            ["G02", "G02 X0 Y0 R10"],
            ["G03", "G03 X0 Y0 R10"],
            ["G81", "G81 Z-10. R3. F80"],
            ["T+M", "T1 M06\nG43 H1"],
            ["M03", "M03 S1500"],
            ["M98", "M98 P9001"],
          ]
      ).map(([l, s]) => (
        <button
          key={l}
          style={{
            background: C.p3,
            border: `1px solid ${C.bd}`,
            color: C.txt3,
            borderRadius: 3,
            padding: "2px 5px",
            fontSize: 8,
            cursor: "pointer",
          }}
          onClick={() => {
            const ta = document.getElementById("ced");
            if (!ta) return;
            const p = ta.selectionStart;
            const nv =
              ta.value.slice(0, p) + "\n" + s + ta.value.slice(p);
            replaceCurrentFileContent(nv);
            ta.selectionStart = ta.selectionEnd = p + s.length + 1;
            ta.focus();
          }}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
