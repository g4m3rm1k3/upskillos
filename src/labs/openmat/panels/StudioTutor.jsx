import { useMemo } from "react";
import TutorPanel from "../../../components/tutor/TutorPanel.jsx";
import { useStudio } from "../state/studioContext.js";

// The assistant, told what is open and what the last run printed.
export default function StudioTutor() {
  const { activeDocument, code, lastRunReport, output, plotKind, setCode, workspaceTab } = useStudio();
  const openMatTutorContext = useMemo(() => {
    const activeName = activeDocument?.name || "untitled.m";
    const docsExcerpt = [
      "OpenMAT is MATLAB-like for matrix and numeric labs, but it is not a full MATLAB runtime.",
      "Best fit: compact numeric scripts, plotting, interactive sliders, and browser-native 3D demos.",
      "Known gaps: toolbox parity, some desktop/file workflows, full figure styling, full colorbar/colormap/shading parity.",
      "When debugging, distinguish parser syntax issues from unsupported MATLAB features.",
    ].join(" ");
    return {
      id: `openmat-${activeDocument?.id || "workspace"}-${workspaceTab}-${lastRunReport?.source || "idle"}`,
      title: `OpenMAT Assistant · ${activeName}`,
      summary: "Help the user translate MATLAB ideas into working OpenMAT scripts using the current editor tab, output, and docs context.",
      docsExcerpt,
      activeCode: (code || "").slice(0, 6000),
      output: (output || "").slice(0, 4000),
      lastRunStatus: lastRunReport?.status || "idle",
      lastRunSource: lastRunReport?.source || "none",
      lastRunFigureKind: lastRunReport?.figureKind || (plotKind === "3d" ? "3d" : "none"),
      lastRunPreview: lastRunReport?.outputPreview || "No recent run preview captured yet.",
    };
  }, [activeDocument?.id, activeDocument?.name, workspaceTab, lastRunReport, code, output, plotKind]);

  return (
    <TutorPanel context={openMatTutorContext} onApplyCode={(nextCode) => setCode(String(nextCode ?? ""))} />
  );
}
