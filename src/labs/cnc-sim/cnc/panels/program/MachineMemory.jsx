import { buildProjectSources, createProjectFile } from "../../sim/projectFiles.js";
import { useSim } from "../../state/simContext.js";

// Projects kept in this browser.
export default function MachineMemory() {
  const { loadProjectFiles, mach, machDefId, projectFiles, reload, savedProgs, setSavedProgs } = useSim();

  return (
    <>
    <div className="sec">Machine Memory</div>
    <div className="frow" style={{ marginBottom: 6 }}>
      <input type="text" id="svn" placeholder="Program name..." />
      <button
        className="btn btn-gr"
        onClick={() => {
          const n =
            document.getElementById("svn")?.value ||
            `Prog ${Date.now()}`;
          const next = [
            ...savedProgs,
            {
              name: n,
              projectFiles,
              machClass: mach.class,
              machDefId,
              t: Date.now(),
            },
          ];
          setSavedProgs(next);
          try {
            localStorage.setItem("csv4", JSON.stringify(next));
          } catch {}
          document.getElementById("svn").value = "";
        }}
      >
        Save
      </button>
    </div>
    {savedProgs.map((p, i) => (
      <div
        key={i}
        className="tcard"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div>
          <div style={{ fontWeight: 600, fontSize: 10 }}>
            {p.name}
          </div>
          <div className="tcard-meta">
            {p.machClass || ""} {new Date(p.t).toLocaleDateString()}
          </div>
        </div>
        <div style={{ display: "flex", gap: 3 }}>
          <button
            className="btn btn-gr"
            style={{ fontSize: 8, padding: "2px 5px" }}
            onClick={() => {
              const nextFiles =
                Array.isArray(p.projectFiles) &&
                p.projectFiles.length
                  ? p.projectFiles
                  : [
                      createProjectFile({
                        name: "MAIN.nc",
                        content: p.code || "",
                        bucket: "main",
                      }),
                    ];
              loadProjectFiles(nextFiles, {
                activeId: nextFiles[0]?.id,
              });
              setTimeout(
                () => reload(buildProjectSources(nextFiles)),
                0,
              );
            }}
          >
            Load
          </button>
          <button
            className="btn btn-rd"
            style={{ fontSize: 8, padding: "2px 5px" }}
            onClick={() => {
              const next = savedProgs.filter((_, j) => j !== i);
              setSavedProgs(next);
              try {
                localStorage.setItem("csv4", JSON.stringify(next));
              } catch {}
            }}
          >
            ✕
          </button>
        </div>
      </div>
    ))}
    </>
  );
}
