import Editor from "@monaco-editor/react";
import { Download, FolderOpen, Plus } from "lucide-react";
import { setupOpenCalcMonaco } from "../../../../utils/monacoThemes.js";
import { useStudio } from "../../state/studioContext.js";
import DocumentTabs from "./DocumentTabs.jsx";

export default function ScriptEditor() {
  const {
    C, activeDocument, code, createNewDocument, exportActiveDocument, folderImportRef, monacoRef,
    monacoTheme, runCode, setCode,
  } = useStudio();

  return (
    <div className="flex min-h-[420px] min-w-0 flex-1 flex-col lg:min-h-0">
      <div className="flex items-center justify-between gap-3 border-b px-3 py-2" style={{ borderColor: C.border }}>
        <div className="flex min-w-0 items-center gap-2">
          <DocumentTabs />
          <button
            type="button"
            onClick={createNewDocument}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border text-xs font-semibold"
            style={{ borderColor: C.border, background: C.surface2, color: C.text }}
            title="New script tab"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => folderImportRef.current?.click()}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border text-xs font-semibold"
            style={{ borderColor: C.border, background: C.surface2, color: C.text }}
            title="Open a project folder (scripts, function files and data become tabs)"
            aria-label="Open project folder"
          >
            <FolderOpen className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={exportActiveDocument}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border text-xs font-semibold"
            style={{ borderColor: C.border, background: C.surface2, color: C.text }}
            title={`Download ${activeDocument?.name || "this tab"}`}
            aria-label="Download this tab"
          >
            <Download className="h-4 w-4" />
          </button>
        </div>
        <div className="text-[11px]" style={{ color: C.muted }}>
          Cmd/Ctrl + Enter to run
        </div>
      </div>

      <div className="min-h-0 min-w-0 flex-1 p-2 md:p-3">
        <Editor
          height="100%"
          beforeMount={setupOpenCalcMonaco}
          defaultLanguage="openmat"
          language="openmat"
          theme={monacoTheme}
          value={code}
          onChange={(value) => setCode(value || "")}
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            lineHeight: 22,
            scrollBeyondLastLine: false,
            automaticLayout: true,
            wordWrap: "on",
            padding: { top: 16, bottom: 16 },
          }}
          onMount={(editor, monaco) => {
            monacoRef.current = monaco;
            monaco.editor.setTheme(monacoTheme);
            editor.addCommand(1024 | 3, () => {
              runCode();
            });
          }}
        />
      </div>
    </div>
  );
}
