import { C } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";

export default function ProgramLibrary() {
  const { loadExampleProject, mach, progLib } = useSim();

  return (
    <>
    <div className="sec">
      Library —{" "}
      {mach.isLathe
        ? mach.liveTools
          ? "Lathe + Live"
          : "Lathe"
        : "Mill"}
    </div>
    {progLib.map((p) => (
      <div
        key={p.id}
        className="tcard"
        onClick={() => loadExampleProject(p)}
      >
        <div className="tcard-h">
          <span
            style={{
              color: C.blue2,
              fontWeight: 700,
              fontSize: 10,
            }}
          >
            {p.id}
          </span>
          <span style={{ fontSize: 8, color: C.green2 }}>
            Load ▸
          </span>
        </div>
        <div
          style={{ fontSize: 10, fontWeight: 600, marginBottom: 2 }}
        >
          {p.name}
        </div>
        <div className="tcard-meta">{p.desc}</div>
      </div>
    ))}
    </>
  );
}
