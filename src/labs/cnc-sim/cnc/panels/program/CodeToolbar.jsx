import { downloadText } from "../../../../../utils/download.js";
import { C } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";

export default function CodeToolbar() {
  const { addUploadedFiles, code, currentProjectFile, reload } = useSim();

  return (
    <div
      style={{
        padding: "5px 8px",
        borderBottom: `1px solid ${C.bd}`,
        display: "flex",
        gap: 4,
        alignItems: "center",
        flexShrink: 0,
      }}
    >
      <button
        className="btn btn-bl"
        style={{ fontSize: 9 }}
        onClick={() => reload()}
      >
        ⟳ Parse Project
      </button>
      <button
        className="btn"
        style={{ fontSize: 9 }}
        onClick={() => document.getElementById("ncup").click()}
      >
        ↑ Upload
      </button>
      <button
        className="btn"
        style={{ fontSize: 9 }}
        onClick={() => document.getElementById("ncfolder").click()}
      >
        ↑ Folder
      </button>
      <button
        className="btn"
        style={{ fontSize: 9 }}
        onClick={() => {
          downloadText(currentProjectFile?.name || "program.nc", code);
        }}
      >
        ↓ DL
      </button>
      <input
        type="file"
        id="ncup"
        accept=".nc,.txt,.cnc,.mpf,.min,.tap"
        multiple
        style={{ display: "none" }}
        onChange={(e) => {
          addUploadedFiles(e.target.files, "main", null);
          e.target.value = "";
        }}
      />
      <input
        type="file"
        id="ncfolder"
        accept=".nc,.txt,.cnc,.mpf,.min,.tap"
        multiple
        webkitdirectory=""
        directory=""
        style={{ display: "none" }}
        onChange={(e) => {
          addUploadedFiles(e.target.files, "main", null);
          e.target.value = "";
        }}
      />
      <div style={{ flex: 1 }} />
      <span style={{ fontSize: 9, color: C.txt3 }}>
        {currentProjectFile?.name || "No file selected"}
      </span>
    </div>
  );
}
