import { useCallback } from "react";
import { buildProjectSources, createProjectFile, exampleToProject, validateProjectFiles } from "../sim/projectFiles.js";

// Changing the program's files and running it again: moving, removing, uploading, and loading an example.
export function useProjectActions(machine, project, run) {
  const { machDef } = machine;
  const {
    activeFileId, loadProjectFiles, projectFiles, setActiveFileId, setCode, setProjectFiles,
    setValidationIssues,
  } = project;
  const { reload, setAlarms } = run;

  const moveProjectFile = useCallback(
    (fileId, bucket, channel = null) => {
      setProjectFiles((prev) => {
        const next = prev.map((file) =>
          file.id === fileId ? { ...file, bucket, channel } : file,
        );
        setValidationIssues(validateProjectFiles(next, machDef));
        setTimeout(() => reload(buildProjectSources(next)), 0);
        return next;
      });
    },
    [machDef, reload],
  );

  const removeProjectFile = useCallback(
    (fileId) => {
      setProjectFiles((prev) => {
        const next = prev.filter((file) => file.id !== fileId);
        setValidationIssues(validateProjectFiles(next, machDef));
        if (activeFileId === fileId) {
          setActiveFileId(next[0]?.id || null);
          setCode(next[0]?.content || "");
        }
        setTimeout(() => reload(buildProjectSources(next)), 0);
        return next;
      });
    },
    [machDef, reload, activeFileId],
  );

  const addUploadedFiles = useCallback(
    (fileList, bucket = "main", channel = null) => {
      const files = Array.from(fileList || []);
      if (!files.length) return;
      Promise.all(
        files.map(
          (file) =>
            new Promise((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = (ev) =>
                resolve(
                  createProjectFile({
                    name: file.webkitRelativePath || file.name,
                    content: String(ev.target?.result || ""),
                    bucket,
                    channel,
                  }),
                );
              reader.onerror = reject;
              reader.readAsText(file);
            }),
        ),
      )
        .then((loaded) => {
          const nextFiles = [...projectFiles, ...loaded];
          loadProjectFiles(nextFiles, {
            activeId: loaded[0]?.id || activeFileId,
          });
          setTimeout(() => reload(buildProjectSources(nextFiles)), 0);
        })
        .catch((err) => {
          setAlarms((prev) => [...prev, `Upload error: ${err.message}`]);
        });
    },
    [projectFiles, loadProjectFiles, activeFileId, reload],
  );

  const loadExampleProject = useCallback(
    (example, bucket = "main", channel = null) => {
      const nextFiles = exampleToProject(example, bucket, channel, machDef);
      loadProjectFiles(nextFiles, {
        activeId: nextFiles[0]?.id,
        switchTo: "code",
      });
      setTimeout(() => reload(buildProjectSources(nextFiles)), 0);
    },
    [loadProjectFiles, reload, machDef],
  );

  return { moveProjectFile, removeProjectFile, addUploadedFiles, loadExampleProject };
}
