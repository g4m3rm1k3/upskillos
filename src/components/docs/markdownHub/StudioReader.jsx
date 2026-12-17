// The Studio's main pane: the open tutorial (rendered, with next-lesson
// links) or the Markdown editor with its preview.

import Editor from "@monaco-editor/react";
import { setupOpenCalcMonaco } from "../../../utils/monacoThemes.js";
import MarkdownToolbar from "../../markdown-toolbar/MarkdownToolbar.jsx";
import { ChevronRight, FilePenLine, FilePlus } from "lucide-react";
import { displayName } from "./docTree";
import { saveEditorViewState, loadEditorViewState } from "./hubStorage.js";
import { SectionedMarkdown } from "./SectionedMarkdown.jsx";

export default function StudioReader({
  tab, activeFile, content, loading, activeDocType,
  editorName, setEditorName, editorContent, setEditorContent, editorInstanceRef,
  insertIntoEditor, previewMode, isSaving, tutorialOverrideActive, isDark,
  handleContentScroll, contentScrollRef, themeStyles, typography, ui,
  accentColor, editorDocKey, nextTutorial, selectTutorial, createUserDoc,
}) {
  return (
    <div
      className={`flex-1 min-w-0 flex flex-col overflow-hidden ${ui.bg0} relative`}
    >
      {/* Subtle ambient theme gradient in the corners */}
      <div 
        className="absolute inset-0 pointer-events-none z-0"
        style={{
          background: `radial-gradient(circle at 100% 0%, ${accentColor}1A 0%, transparent 40%), radial-gradient(circle at 0% 100%, ${accentColor}1A 0%, transparent 40%)`
        }}
      />
      {tab === "tutorials" && (
        <div
          ref={contentScrollRef}
          onScroll={handleContentScroll}
          className={`flex-1 overflow-y-auto py-8 custom-scrollbar relative z-10 ${
            typography.width === "wide" ? "px-2 sm:px-3" : "px-6 sm:px-10 lg:px-16"
          }`}
        >
          {loading ? (
            <div className="text-slate-500 text-sm animate-pulse">
              Loading document...
            </div>
          ) : (
            <div className="w-full">
              {activeFile && (
                <div className="mb-6 flex items-center gap-2 flex-wrap px-4">
                  <span className="text-[10px] uppercase tracking-widest text-slate-400 dark:text-slate-500">
                    {activeFile.replace("/src/docs/", "")}
                  </span>
                  {tutorialOverrideActive && (
                    <span className="text-[10px] uppercase tracking-widest text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800/50 px-2 py-1 rounded">
                      Local override active
                    </span>
                  )}
                </div>
              )}
              <SectionedMarkdown
                content={content}
                ui={themeStyles.ui}
                accentColor={accentColor}
                isDark={themeStyles.isDark}
                font={typography.font}
                width={typography.width}
                lineHeight={typography.lineHeight}
                fontSize={typography.fontSize}
                textAlign={typography.textAlign}
                basicWebpage={typography.basicWebpage}
              />
              {nextTutorial && (
                <div className="mt-10 px-4 flex justify-end">
                  <button
                    onClick={() =>
                      selectTutorial(nextTutorial.path, { resetScroll: true })
                    }
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white shadow-sm hover:shadow transition-all hover:brightness-110"
                    style={{ background: accentColor }}
                  >
                    <span className="opacity-80 font-normal">Next:</span>
                    {displayName(nextTutorial.name)}
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === "editor" && !activeDocType && (
        <div className="flex-1 flex flex-col items-center justify-center gap-4 text-slate-400 dark:text-slate-500 relative z-10">
          <FilePenLine className="w-16 h-16 opacity-30" />
          <p className="text-sm">
            Select a document, create one, or open a tutorial to
            override it.
          </p>
          <button
            onClick={createUserDoc}
            className="mt-2 flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl transition-colors shadow-sm shadow-indigo-500/20"
          >
            <FilePlus className="w-4 h-4" /> Create New Document
          </button>
        </div>
      )}

      {tab === "editor" && activeDocType && previewMode && (
        <div
          className="flex-1 overflow-y-auto px-2 sm:px-4 lg:px-6 py-8 custom-scrollbar relative z-10"
          style={{
            background: isDark
              ? themeStyles.md.preBg + "80"
              : "rgba(248,250,252,0.5)",
          }}
        >
          <SectionedMarkdown
            content={editorContent}
            ui={themeStyles.ui}
            accentColor={accentColor}
            isDark={themeStyles.isDark}
            font={typography.font}
            width={typography.width}
            lineHeight={typography.lineHeight}
            fontSize={typography.fontSize}
            textAlign={typography.textAlign}
            basicWebpage={typography.basicWebpage}
          />
        </div>
      )}

      {tab === "editor" && activeDocType && !previewMode && (
        <div
          className={`flex-1 flex flex-col overflow-hidden ${ui.bg0} relative z-10`}
        >
          <div
            className={`flex items-center gap-3 px-6 py-2 border-b ${ui.border}`}
            style={{ background: themeStyles.md.codeHeaderBg }}
          >
            <span
              className={`text-[10px] font-bold tracking-widest ${ui.txt2} uppercase`}
            >
              {activeDocType === "override" ? "Override" : "Document"}
            </span>
            <input
              value={editorName}
              onChange={(event) => setEditorName(event.target.value)}
              placeholder="Document name..."
              className={`flex-1 bg-transparent border-none text-sm font-semibold ${ui.txt1} outline-none focus:ring-0`}
              style={{ color: themeStyles.md.h1 }}
            />
            <span
              className={`text-[10px] ${ui.txt2} px-2 py-0.5 rounded flex items-center gap-1.5`}
              style={{ background: themeStyles.md.thBg }}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${isSaving ? "bg-amber-500" : "bg-emerald-500"}`}
              ></span>
              {isSaving ? "Saving" : "Saved"}
            </span>
          </div>
          <MarkdownToolbar onInsert={insertIntoEditor} />
          <div className="flex-1 min-h-0">
            <Editor
              key={editorDocKey}
              defaultValue={editorContent}
              language="markdown"
              theme={
                themeStyles.monaco ||
                (themeStyles.isDark
                  ? "open-calc-dark"
                  : "open-calc-light")
              }
              beforeMount={setupOpenCalcMonaco}
              onChange={(value) => setEditorContent(value ?? "")}
              onMount={(editor) => {
                editorInstanceRef.current = editor;
                // Restore cursor + scroll position from before the
                // last reload, if we have one saved for this doc.
                const savedViewState = loadEditorViewState(editorDocKey);
                if (savedViewState) editor.restoreViewState(savedViewState);

                let saveTimer = null;
                const persistViewState = () => {
                  clearTimeout(saveTimer);
                  saveTimer = setTimeout(() => {
                    saveEditorViewState(editorDocKey, editor.saveViewState());
                  }, 400);
                };
                // Cursor moves and pure scrolling (no edits) both
                // need their own listeners — onChange only fires on
                // edits.
                editor.onDidChangeCursorPosition(persistViewState);
                editor.onDidScrollChange(persistViewState);
              }}
              options={{
                fontSize: 13,
                fontFamily:
                  "'JetBrains Mono', Consolas, 'Courier New', monospace",
                lineHeight: 22,
                minimap: { enabled: false },
                wordWrap: "on",
                scrollBeyondLastLine: false,
                automaticLayout: true,
                padding: { top: 20, bottom: 20 },
                lineNumbers: "on",
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
