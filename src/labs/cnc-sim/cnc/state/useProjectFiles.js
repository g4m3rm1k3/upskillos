import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MACHINE_DEFINITIONS } from "../../../../engines/cnc/CNCEngine.js";
import { buildProjectSources, createProjectFile, inferProgramId, validateProjectFiles } from "../sim/projectFiles.js";
import { filesFor } from "../sim/savedProjects.js";

// The program's files, the one in the editor, and the programs kept in machine memory.
export function useProjectFiles(layout, machine, { keepsWork, importedGCode }) {
  const { setRightTab } = layout;
  const { machDef, machDefId } = machine;

  const [projectFiles, setProjectFiles] = useState(() => filesFor(keepsWork, machDefId, MACHINE_DEFINITIONS[machDefId]) ?? []);
  const [code, setCode] = useState(() => projectFiles[0]?.content ?? "");
  const [activeFileId, setActiveFileId] = useState(null);
  const [validationIssues, setValidationIssues] = useState([]);

  const [savedProgs, setSavedProgs] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("csv4") || "[]");
    } catch {
      return [];
    }
  });

  const currentProjectFile = useMemo(
    () =>
      projectFiles.find((f) => f.id === activeFileId) ||
      projectFiles[0] ||
      null,
    [projectFiles, activeFileId],
  );

  const projectFilesRef = useRef(projectFiles);

  useEffect(() => {
    projectFilesRef.current = projectFiles;
  }, [projectFiles]);

  useEffect(() => {
    if (!projectFiles.length) return;
    if (!activeFileId || !projectFiles.some((f) => f.id === activeFileId)) {
      setActiveFileId(projectFiles[0].id);
    }
  }, [projectFiles, activeFileId]);

  useEffect(() => {
    if (currentProjectFile && code !== currentProjectFile.content) {
      setCode(currentProjectFile.content);
    }
  }, [currentProjectFile, code]);

  const loadProjectFiles = useCallback(
    (files, { activeId = null, switchTo = null } = {}) => {
      const nextFiles = files.map((file) => ({
        ...file,
        programId: inferProgramId(file.content, file.name),
      }));
      setProjectFiles(nextFiles);
      setValidationIssues(validateProjectFiles(nextFiles, machDef));
      if (nextFiles.length) {
        const nextActive =
          activeId && nextFiles.some((f) => f.id === activeId)
            ? activeId
            : nextFiles[0].id;
        setActiveFileId(nextActive);
        setCode(
          nextFiles.find((f) => f.id === nextActive)?.content ||
            nextFiles[0].content ||
            "",
        );
      } else {
        setActiveFileId(null);
        setCode("");
      }
      if (switchTo) setRightTab(switchTo);
    },
    [machDef],
  );

  const replaceCurrentFileContent = useCallback(
    (nextContent) => {
      setCode(nextContent);
      setProjectFiles((prev) =>
        prev.map((file) =>
          file.id === activeFileId
            ? {
                ...file,
                content: nextContent,
                programId: inferProgramId(nextContent, file.name),
              }
            : file,
        ),
      );
    },
    [activeFileId],
  );

  const compileProjectSources = useCallback((overrideFiles = null) => {
    const files = overrideFiles || projectFilesRef.current;
    return buildProjectSources(files);
  }, []);

  // A program sent over from the CAD page.
  const lastImportedGCodeRef = useRef(null);

  useEffect(() => {
    if (!importedGCode || importedGCode === lastImportedGCodeRef.current) return;
    lastImportedGCodeRef.current = importedGCode;
    loadProjectFiles([
      createProjectFile({ name: "CAD Export.nc", content: importedGCode, bucket: "main", channel: null }),
    ]);
  }, [importedGCode, loadProjectFiles]);

  return {
    projectFiles, setProjectFiles, code, setCode, activeFileId, setActiveFileId, validationIssues,
    setValidationIssues, savedProgs, setSavedProgs, currentProjectFile, projectFilesRef,
    loadProjectFiles, replaceCurrentFileContent, compileProjectSources,
  };
}
