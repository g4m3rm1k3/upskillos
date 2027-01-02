import { C } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";
import FileBucket from "./FileBucket.jsx";
import MachineMemory from "./MachineMemory.jsx";
import ProgramLibrary from "./ProgramLibrary.jsx";
import ProjectIssues from "./ProjectIssues.jsx";

export default function ProgramsTab() {
  const { machDef, projectFiles } = useSim();

  return (
    <div className="pscroll">
      <div className="sec">Project Files</div>
      <div
        style={{
          background: C.bg,
          border: `1px solid ${C.bd}`,
          borderRadius: 4,
          padding: 8,
          marginBottom: 8,
          fontSize: 9,
          color: C.txt3,
          lineHeight: 1.7,
        }}
      >
        Upload multiple files or a whole folder, then drag files
        between `MAIN`, `SUB`, `MACRO`, and `CH1/CH2/CH3` buckets. The
        project is compiled into control-aware sources before parsing.
      </div>
      <div style={{ display: "grid", gap: 8 }}>
        {[
          { key: "main", label: "MAIN", channel: null },
          { key: "sub", label: "SUBPROGRAMS", channel: null },
          { key: "macro", label: "MACROS", channel: null },
          ...Array.from(
            { length: machDef.channels?.length || 0 },
            (_, idx) => ({
              key: "channel",
              label: `CH${idx + 1}`,
              channel: idx,
            }),
          ),
        ].map((bucket) => {
          const files = projectFiles.filter(
            (file) =>
              file.bucket === bucket.key &&
              (bucket.key !== "channel" ||
                file.channel === bucket.channel),
          );
          return <FileBucket key={`${bucket.key}-${bucket.channel ?? "x"}`} bucket={bucket} files={files} />;
        })}
      </div>
      <div className="div" />
      <ProjectIssues />
      <div className="div" />
      <ProgramLibrary />
      <div className="div" />
      <MachineMemory />
    </div>
  );
}
