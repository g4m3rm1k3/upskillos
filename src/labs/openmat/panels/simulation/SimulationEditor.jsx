import Editor from "@monaco-editor/react";
import { Pencil, Plus } from "lucide-react";
import { setupOpenCalcMonaco } from "../../../../utils/monacoThemes.js";
import { compactDocumentLabel } from "../../session/documents.js";
import { useStudio } from "../../state/studioContext.js";

export default function SimulationEditor() {
  const {
    C, activeDocument, code, createNewDocument, crowdedTabs, documents, monacoRef, monacoTheme,
    renameActiveDocument, runCode, setCode, simEditorWidth, switchDocument,
  } = useStudio();

  return (
    <div className="flex min-w-0 flex-1 flex-col" style={{ width: `${simEditorWidth}%` }}>
      <div className="border-b px-4 py-3" style={{ borderColor: C.border, background: C.surface2 }}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
              Script Editor
            </div>
            <div className="mt-1 text-sm font-semibold">{activeDocument?.name || "untitled.m"}</div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={createNewDocument}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border"
              style={{ borderColor: C.border, background: C.surface, color: C.text }}
              title="New script tab"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={renameActiveDocument}
              className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold"
              style={{ borderColor: C.border, background: C.surface, color: C.text }}
            >
              <Pencil className="h-3 w-3" />
              Rename
            </button>
          </div>
        </div>
        <div className="mt-3 flex min-w-0 items-end gap-1 overflow-x-auto pb-1">
          {documents.map((document) => {
            const active = document.id === activeDocument?.id;
            return (
              <button
                key={document.id}
                type="button"
                onClick={() => switchDocument(document.id)}
                className="inline-flex items-center gap-2 rounded-t-lg border border-b-0 px-3 py-1.5 pr-2 text-xs font-semibold"
                style={{ background: active ? C.surface : C.surface2, borderColor: C.border, color: active ? C.text : C.muted }}
                title={document.name}
              >
                <span className={crowdedTabs ? "max-w-[74px] truncate" : "max-w-[116px] truncate"} title={document.name}>
                  {compactDocumentLabel(document.name, crowdedTabs)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="min-h-0 flex-1 p-2 md:p-3">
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
            fontSize: 13,
            lineHeight: 21,
            scrollBeyondLastLine: false,
            automaticLayout: true,
            wordWrap: "on",
            padding: { top: 14, bottom: 14 },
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
