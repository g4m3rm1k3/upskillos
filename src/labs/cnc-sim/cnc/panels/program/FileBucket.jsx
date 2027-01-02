import { C } from "../../sim/palette.js";
import { bucketLabel } from "../../sim/projectFiles.js";
import { useSim } from "../../state/simContext.js";

// The files of one kind; files are dragged between buckets.
export default function FileBucket({ bucket, files }) {
  const {
    activeFileId, addUploadedFiles, moveProjectFile, removeProjectFile, setActiveFileId, setCode,
    setRightTab,
  } = useSim();

  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const fileId = e.dataTransfer.getData(
          "text/project-file-id",
        );
        if (fileId)
          moveProjectFile(fileId, bucket.key, bucket.channel);
      }}
      style={{
        background: C.bg,
        border: `1px solid ${C.bd}`,
        borderRadius: 4,
        padding: 8,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 6,
        }}
      >
        <span
          style={{
            fontSize: 10,
            fontWeight: 700,
            color: C.blue2,
          }}
        >
          {bucket.label}
        </span>
        <button
          className="btn"
          style={{ fontSize: 8, padding: "2px 5px" }}
          onClick={() =>
            document
              .getElementById(
                `upload-${bucket.key}-${bucket.channel ?? "x"}`,
              )
              ?.click()
          }
        >
          Upload
        </button>
        <input
          id={`upload-${bucket.key}-${bucket.channel ?? "x"}`}
          type="file"
          accept=".nc,.txt,.cnc,.mpf,.min,.tap"
          multiple
          style={{ display: "none" }}
          onChange={(e) => {
            addUploadedFiles(
              e.target.files,
              bucket.key,
              bucket.channel,
            );
            e.target.value = "";
          }}
        />
      </div>
      {files.length === 0 && (
        <div style={{ fontSize: 9, color: C.txt3 }}>
          Drop files here
        </div>
      )}
      {files.map((file) => (
        <div
          key={file.id}
          draggable
          onDragStart={(e) =>
            e.dataTransfer.setData(
              "text/project-file-id",
              file.id,
            )
          }
          className={`tcard${activeFileId === file.id ? " on" : ""}`}
          onClick={() => {
            setActiveFileId(file.id);
            setCode(file.content);
            setRightTab("code");
          }}
          style={{ marginBottom: 4 }}
        >
          <div className="tcard-h">
            <span className="tcard-name">{file.name}</span>
            <span style={{ fontSize: 7, color: C.txt3 }}>
              {file.programId || bucketLabel(file)}
            </span>
            <button
              style={{
                background: "none",
                border: "none",
                color: C.txt3,
                cursor: "pointer",
                marginLeft: "auto",
              }}
              onClick={(e) => {
                e.stopPropagation();
                removeProjectFile(file.id);
              }}
            >
              &times;
            </button>
          </div>
          <div className="tcard-meta">
            {bucketLabel(file)}{" "}
            {file.programId ? `• ${file.programId}` : ""}
          </div>
        </div>
      ))}
    </div>
  );
}
